alter table public.community_messages
  add column if not exists reply_to uuid references public.community_messages(id) on delete set null,
  add column if not exists edited_at timestamptz,
  add column if not exists pinned boolean not null default false;
alter table public.community_chats add column if not exists admins_only boolean not null default false;
create table if not exists public.community_reactions (
  message_id uuid not null references public.community_messages(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  emoji text not null check (char_length(emoji) <= 8),
  primary key (message_id, user_id, emoji));
alter table public.community_reactions enable row level security;

create or replace function public.community_role(p_chat uuid) returns text
language sql stable security definer set search_path = public as $$
  select case when community_is_admin() and exists(select 1 from community_chats where id=p_chat and kind<>'direct') then 'owner'
  else (select role from community_chat_members where chat_id=p_chat and user_id=auth.uid()) end $$;

create or replace function public.community_message_action(p_id uuid, p_action text, p_value text default null) returns void
language plpgsql security definer set search_path = public as $$
declare m community_messages; r text;
begin
  select * into m from community_messages where id=p_id;
  r := community_role(m.chat_id);
  if m.id is null or r is null then raise exception 'Ruxsat yo‘q'; end if;
  if p_action='edit' and m.sender_id=auth.uid() and trim(p_value)<>'' and length(p_value)<=8000 then
    update community_messages set body=trim(p_value), edited_at=now() where id=p_id;
  elsif p_action='delete' and (m.sender_id=auth.uid() or r in ('owner','admin')) then
    delete from community_messages where id=p_id;
  elsif p_action='pin' and (r in ('owner','admin') or (select kind from community_chats where id=m.chat_id)='direct') then
    update community_messages set pinned=not pinned where id=p_id;
  elsif p_action='reply' and m.sender_id=auth.uid() then
    update community_messages set reply_to=(select id from community_messages where id=p_value::uuid and chat_id=m.chat_id) where id=p_id;
  elsif p_action='react' then
    delete from community_reactions where message_id=p_id and user_id=auth.uid() and emoji=p_value;
    if not found then
      if p_value like '#%' then delete from community_reactions where message_id=p_id and user_id=auth.uid() and emoji like '#%'; end if;
      insert into community_reactions values (p_id, auth.uid(), p_value);
    end if;
  else raise exception 'Ruxsat yo‘q';
  end if;
  update community_chats set updated_at=now() where id=m.chat_id;
end $$;

create or replace function public.community_message_meta(p_chat uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(m.id, jsonb_build_object('pinned',m.pinned,'edited',m.edited_at is not null,'reply_to',m.reply_to,'body',left(m.body,200),
    'reactions',(select coalesce(jsonb_agg(jsonb_build_object('e',x.emoji,'n',x.n,'me',x.me)),'[]') from
      (select emoji, count(*) n, bool_or(user_id=auth.uid()) me from community_reactions where message_id=m.id group by emoji) x))),'{}')
  from community_messages m where m.chat_id=p_chat and community_role(p_chat) is not null $$;

create or replace function public.community_chat_manage(p_chat uuid, p_action text, p_data jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = public as $$
declare r text := community_role(p_chat); c community_chats;
begin
  select * into c from community_chats where id=p_chat;
  if r is null or c.kind not in ('group','channel') then raise exception 'Ruxsat yo‘q'; end if;
  if p_action='leave' and r<>'owner' then delete from community_chat_members where chat_id=p_chat and user_id=auth.uid();
  elsif p_action='update' and r in ('owner','admin') then
    update community_chats set title=coalesce(nullif(trim(p_data->>'title'),''),title), description=left(coalesce(p_data->>'description',description),500),
      is_public=coalesce((p_data->>'is_public')::boolean,is_public), admins_only=coalesce((p_data->>'admins_only')::boolean,admins_only), updated_at=now() where id=p_chat;
  elsif p_action='remove' and r in ('owner','admin') then delete from community_chat_members where chat_id=p_chat and user_id=(p_data->>'user_id')::uuid and role='member';
  elsif p_action='delete' and r='owner' then delete from community_chats where id=p_chat;
  elsif p_action<>'get' then raise exception 'Ruxsat yo‘q';
  end if;
  return (select to_jsonb(x) from community_chats x where id=p_chat);
end $$;

create or replace function public.community_guard_post() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select admins_only from community_chats where id=new.chat_id) and coalesce(community_role(new.chat_id),'member')='member'
  then raise exception 'Faqat adminlar yozadi'; end if;
  return new;
end $$;
drop trigger if exists community_guard_post on public.community_messages;
create trigger community_guard_post before insert on public.community_messages for each row execute function public.community_guard_post();
