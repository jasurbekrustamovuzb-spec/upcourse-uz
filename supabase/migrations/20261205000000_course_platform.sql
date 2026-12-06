-- Kurs platformasi: kurs (program) -> modullar -> darslar/testlar/yakuniy imtihon,
-- o'quvchi progressi, imtihondan o'tish bali va tekshiriladigan sertifikat.
-- Mavjud `courses` (mavzular) va `tests` jadvallari o'zgarmaydi: yangi kurs ularni
-- "dars" va "test" sifatida ishlatadi.

create table if not exists public.course_programs (
  id text primary key default substr(md5(random()::text || clock_timestamp()::text), 1, 13),
  title text not null,
  subtitle text not null default '',
  description text not null default '',
  category_id text references public.categories(id) on delete set null,
  level text not null default 'beginner' check (level in ('beginner', 'intermediate', 'advanced')),
  language text not null default 'uz',
  outcomes jsonb not null default '[]'::jsonb,
  requirements jsonb not null default '[]'::jsonb,
  audience text not null default '',
  pass_score int not null default 70 check (pass_score between 1 and 100),
  certificate_enabled boolean not null default true,
  accent text not null default 'green',
  author text not null default '',
  author_id uuid references auth.users(id) on delete set null default auth.uid(),
  status text not null default 'pending' check (status in ('pending', 'approved', 'private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.course_modules (
  id text primary key default substr(md5(random()::text || clock_timestamp()::text), 1, 13),
  program_id text not null references public.course_programs(id) on delete cascade,
  position int not null default 0,
  title text not null,
  description text not null default ''
);
create index if not exists course_modules_program_idx on public.course_modules(program_id, position);

create table if not exists public.course_items (
  id text primary key default substr(md5(random()::text || clock_timestamp()::text), 1, 13),
  program_id text not null references public.course_programs(id) on delete cascade,
  module_id text not null references public.course_modules(id) on delete cascade,
  position int not null default 0,
  kind text not null check (kind in ('lesson', 'quiz', 'exam')),
  course_id text references public.courses(id) on delete set null,
  test_id text references public.tests(id) on delete set null,
  title text not null,
  duration_min int not null default 10 check (duration_min between 1 and 600),
  check ((kind = 'lesson' and course_id is not null) or (kind in ('quiz', 'exam') and test_id is not null))
);
create index if not exists course_items_program_idx on public.course_items(program_id, position);

create table if not exists public.course_enrollments (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  program_id text not null references public.course_programs(id) on delete cascade,
  enrolled_at timestamptz not null default now(),
  last_item_id text,
  last_seen_at timestamptz not null default now(),
  primary key (user_id, program_id)
);

create table if not exists public.course_item_progress (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  item_id text not null references public.course_items(id) on delete cascade,
  program_id text not null references public.course_programs(id) on delete cascade,
  watched_seconds int not null default 0,
  completed boolean not null default false,
  best_score int,
  attempts int not null default 0,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);
create index if not exists course_item_progress_program_idx on public.course_item_progress(user_id, program_id);

create table if not exists public.course_certificates (
  code text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  program_id text not null references public.course_programs(id) on delete cascade,
  full_name text not null,
  program_title text not null,
  score int not null,
  issued_at timestamptz not null default now(),
  unique (user_id, program_id)
);

-- ---------------------------------------------------------------- RLS
alter table public.course_programs enable row level security;
alter table public.course_modules enable row level security;
alter table public.course_items enable row level security;
alter table public.course_enrollments enable row level security;
alter table public.course_item_progress enable row level security;
alter table public.course_certificates enable row level security;

revoke all on public.course_programs, public.course_modules, public.course_items,
  public.course_enrollments, public.course_item_progress, public.course_certificates from anon, authenticated;
grant select on public.course_programs, public.course_modules, public.course_items to anon, authenticated;
grant insert, update, delete on public.course_programs, public.course_modules, public.course_items to authenticated;
grant select on public.course_enrollments, public.course_item_progress, public.course_certificates to authenticated;

create or replace function public.course_is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true);
$$;

create or replace function public.course_can_edit(p_program text)
returns boolean language sql stable security definer set search_path = public as $$
  select public.course_is_admin()
    or exists (select 1 from public.course_programs c where c.id = p_program and c.author_id = auth.uid());
$$;

revoke all on function public.course_is_admin() from public, anon;
revoke all on function public.course_can_edit(text) from public, anon;
grant execute on function public.course_is_admin(), public.course_can_edit(text) to authenticated;

drop policy if exists "programs readable" on public.course_programs;
drop policy if exists "approved programs public read" on public.course_programs;
create policy "approved programs public read" on public.course_programs for select to anon
  using (status = 'approved');
create policy "programs readable" on public.course_programs for select to authenticated
  using (status = 'approved' or author_id = (select auth.uid()) or public.course_is_admin());

drop policy if exists "programs insert own" on public.course_programs;
create policy "programs insert own" on public.course_programs for insert to authenticated
  with check (author_id = auth.uid() and (status in ('pending', 'private') or public.course_is_admin()));

drop policy if exists "programs update own" on public.course_programs;
create policy "programs update own" on public.course_programs for update to authenticated
  using (author_id = auth.uid() or public.course_is_admin())
  with check ((author_id = auth.uid() and status in ('pending', 'private')) or public.course_is_admin());

drop policy if exists "programs delete own" on public.course_programs;
create policy "programs delete own" on public.course_programs for delete to authenticated
  using (author_id = auth.uid() or public.course_is_admin());

drop policy if exists "modules readable" on public.course_modules;
create policy "modules readable" on public.course_modules for select
  using (exists (select 1 from public.course_programs c where c.id = program_id));

drop policy if exists "modules editable" on public.course_modules;
create policy "modules editable" on public.course_modules for all to authenticated
  using (public.course_can_edit(program_id)) with check (public.course_can_edit(program_id));

drop policy if exists "items readable" on public.course_items;
create policy "items readable" on public.course_items for select
  using (exists (select 1 from public.course_programs c where c.id = program_id));

drop policy if exists "items editable" on public.course_items;
create policy "items editable" on public.course_items for all to authenticated
  using (public.course_can_edit(program_id)) with check (public.course_can_edit(program_id));

drop policy if exists "own enrollments" on public.course_enrollments;
create policy "own enrollments" on public.course_enrollments for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "own progress" on public.course_item_progress;
create policy "own progress" on public.course_item_progress for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "own certificates" on public.course_certificates;
create policy "own certificates" on public.course_certificates for select to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------- RPC
create or replace function public.course_enroll(p_program text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Akkaunt kerak'; end if;
  if not exists (select 1 from public.course_programs where id = p_program) then
    raise exception 'Kurs topilmadi';
  end if;
  insert into public.course_enrollments (user_id, program_id) values (auth.uid(), p_program)
  on conflict (user_id, program_id) do update set last_seen_at = now();
end $$;

-- Dars bo'yicha ko'rilgan vaqt (sekund) va tugatilganligini yozadi.
create or replace function public.course_track_item(p_item text, p_add_seconds int, p_complete boolean)
returns void language plpgsql security definer set search_path = public as $$
declare v_program text;
begin
  if auth.uid() is null then raise exception 'Akkaunt kerak'; end if;
  select program_id into v_program from public.course_items where id = p_item and kind = 'lesson';
  if v_program is null then raise exception 'Dars topilmadi'; end if;
  insert into public.course_enrollments (user_id, program_id, last_item_id)
    values (auth.uid(), v_program, p_item)
  on conflict (user_id, program_id) do update set last_item_id = p_item, last_seen_at = now();
  insert into public.course_item_progress (user_id, item_id, program_id, watched_seconds, completed, completed_at)
    values (auth.uid(), p_item, v_program, greatest(0, least(coalesce(p_add_seconds, 0), 120)),
            coalesce(p_complete, false), case when p_complete then now() end)
  on conflict (user_id, item_id) do update set
    watched_seconds = public.course_item_progress.watched_seconds + greatest(0, least(coalesce(p_add_seconds, 0), 120)),
    completed = public.course_item_progress.completed or coalesce(p_complete, false),
    completed_at = coalesce(public.course_item_progress.completed_at, case when p_complete then now() end),
    updated_at = now();
end $$;

-- Test/imtihon natijasi (foizda). Ball kurs o'tish ballidan past bo'lmasa element "o'tildi" bo'ladi.
-- Diqqat: mavjud testlar brauzerda tekshiriladi, shuning uchun bu ball mijoz tomonidan yuboriladi.
create or replace function public.course_record_score(p_item text, p_score int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_program text; v_pass int; v_passed boolean; v_score int := greatest(0, least(coalesce(p_score, 0), 100));
begin
  if auth.uid() is null then raise exception 'Akkaunt kerak'; end if;
  select i.program_id, c.pass_score into v_program, v_pass
    from public.course_items i join public.course_programs c on c.id = i.program_id
   where i.id = p_item and i.kind in ('quiz', 'exam');
  if v_program is null then raise exception 'Test topilmadi'; end if;
  v_passed := v_score >= v_pass;
  insert into public.course_enrollments (user_id, program_id, last_item_id)
    values (auth.uid(), v_program, p_item)
  on conflict (user_id, program_id) do update set last_item_id = p_item, last_seen_at = now();
  insert into public.course_item_progress (user_id, item_id, program_id, best_score, attempts, completed, completed_at)
    values (auth.uid(), p_item, v_program, v_score, 1, v_passed, case when v_passed then now() end)
  on conflict (user_id, item_id) do update set
    best_score = greatest(coalesce(public.course_item_progress.best_score, 0), v_score),
    attempts = public.course_item_progress.attempts + 1,
    completed = public.course_item_progress.completed or v_passed,
    completed_at = coalesce(public.course_item_progress.completed_at, case when v_passed then now() end),
    updated_at = now();
  return jsonb_build_object('score', v_score, 'passed', v_passed, 'pass_score', v_pass);
end $$;

-- Hamma elementlar tugagan va yakuniy imtihon o'tilgan bo'lsa, sertifikat beradi.
create or replace function public.course_issue_certificate(p_program text, p_full_name text)
returns public.course_certificates language plpgsql security definer set search_path = public as $$
declare
  v_prog public.course_programs; v_cert public.course_certificates;
  v_total int; v_done int; v_exam_total int; v_exam_done int; v_score int; v_code text;
begin
  if auth.uid() is null then raise exception 'Akkaunt kerak'; end if;
  select * into v_cert from public.course_certificates where user_id = auth.uid() and program_id = p_program;
  if found then return v_cert; end if;
  select * into v_prog from public.course_programs where id = p_program;
  if v_prog.id is null or not v_prog.certificate_enabled then raise exception 'Bu kursda sertifikat yoq'; end if;
  if length(trim(coalesce(p_full_name, ''))) < 3 then raise exception 'Ism-familiyani kiriting'; end if;

  select count(*) into v_total from public.course_items where program_id = p_program;
  select count(*) into v_done from public.course_item_progress p
    where p.user_id = auth.uid() and p.program_id = p_program and p.completed;
  select count(*) into v_exam_total from public.course_items where program_id = p_program and kind = 'exam';
  select count(*) into v_exam_done from public.course_item_progress p join public.course_items i on i.id = p.item_id
    where p.user_id = auth.uid() and p.program_id = p_program and i.kind = 'exam' and p.completed;
  if v_total = 0 or v_done < v_total then raise exception 'Kursning hamma qismlari tugatilmagan'; end if;
  if v_exam_total > 0 and v_exam_done < v_exam_total then raise exception 'Yakuniy imtihondan otilmagan'; end if;

  select coalesce(round(avg(p.best_score))::int, 100) into v_score
    from public.course_item_progress p join public.course_items i on i.id = p.item_id
   where p.user_id = auth.uid() and p.program_id = p_program and i.kind in ('quiz', 'exam') and p.best_score is not null;

  v_code := 'UC-' || upper(substr(md5(random()::text || clock_timestamp()::text || auth.uid()::text), 1, 4))
         || '-' || upper(substr(md5(clock_timestamp()::text || random()::text), 1, 4))
         || '-' || upper(substr(md5(random()::text || p_program), 1, 4));
  insert into public.course_certificates (code, user_id, program_id, full_name, program_title, score)
    values (v_code, auth.uid(), p_program, trim(p_full_name), v_prog.title, v_score)
  returning * into v_cert;
  update public.course_enrollments set last_seen_at = now() where user_id = auth.uid() and program_id = p_program;
  return v_cert;
end $$;

-- Hamma uchun ochiq: sertifikat haqiqiyligini tekshirish
create or replace function public.course_verify_certificate(p_code text)
returns table (full_name text, program_title text, score int, issued_at timestamptz)
language sql stable security definer set search_path = public as $$
  select c.full_name, c.program_title, c.score, c.issued_at
    from public.course_certificates c where c.code = upper(trim(p_code));
$$;

-- Katalog uchun: nechta o'quvchi yozilgan, nechta dars/test, jami daqiqa
create or replace function public.course_program_stats()
returns table (program_id text, learners bigint, lessons bigint, quizzes bigint, minutes bigint, has_exam boolean)
language sql stable security definer set search_path = public as $$
  select c.id,
         (select count(*) from public.course_enrollments e where e.program_id = c.id),
         (select count(*) from public.course_items i where i.program_id = c.id and i.kind = 'lesson'),
         (select count(*) from public.course_items i where i.program_id = c.id and i.kind <> 'lesson'),
         (select coalesce(sum(duration_min), 0) from public.course_items i where i.program_id = c.id),
         exists (select 1 from public.course_items i where i.program_id = c.id and i.kind = 'exam')
    from public.course_programs c where c.status = 'approved';
$$;

revoke all on function public.course_enroll(text), public.course_track_item(text, int, boolean),
  public.course_record_score(text, int), public.course_issue_certificate(text, text) from public, anon;
revoke all on function public.course_verify_certificate(text), public.course_program_stats() from public;
grant execute on function public.course_enroll(text), public.course_track_item(text, int, boolean),
  public.course_record_score(text, int), public.course_issue_certificate(text, text) to authenticated;
grant execute on function public.course_verify_certificate(text), public.course_program_stats() to anon, authenticated;
