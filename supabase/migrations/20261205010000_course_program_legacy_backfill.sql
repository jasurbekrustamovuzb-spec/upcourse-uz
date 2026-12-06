-- Eski mavzularni yangi kurs katalogiga moslaydi.
-- Mavjud kurslar dars bo‘lib qoladi; ularning matni/video havolasi o‘zgarmaydi.

-- `SET NULL` eski element tekshiruviga zid keladi (dars/test ID si majburiy),
-- shuning uchun manba o‘chirilganda unga bog‘langan element ham o‘chadi.
alter table public.course_items
  drop constraint if exists course_items_course_id_fkey;
alter table public.course_items
  add constraint course_items_course_id_fkey
  foreign key (course_id) references public.courses(id) on delete cascade;
alter table public.course_items
  drop constraint if exists course_items_test_id_fkey;
alter table public.course_items
  add constraint course_items_test_id_fkey
  foreign key (test_id) references public.tests(id) on delete cascade;

create index if not exists course_items_course_id_idx
  on public.course_items(course_id) where course_id is not null;

-- Ochiq javoblarda aniq matn va oddiy son/kasr variantlarini tenglashtiradi.
create or replace function public.course_normalize_open_answer(p_value text)
returns text language sql immutable set search_path = public as $$
  select replace(replace(replace(replace(replace(
    lower(regexp_replace(trim(coalesce(p_value, '')), '\s+', '', 'g')),
    '−', '-'), '–', '-'), '×', '*'), '÷', '/'), 'π', 'pi');
$$;

create or replace function public.course_open_answer_number(p_value text)
returns numeric language plpgsql immutable set search_path = public as $$
declare
  v text := public.course_normalize_open_answer(p_value);
  v_numerator numeric;
  v_denominator numeric;
begin
  if v ~ '^[+-]?([0-9]+([.][0-9]*)?|[.][0-9]+)$' then
    return v::numeric;
  end if;
  if v ~ '^[+-]?([0-9]+([.][0-9]*)?|[.][0-9]+)/[+-]?([0-9]+([.][0-9]*)?|[.][0-9]+)$' then
    v_numerator := split_part(v, '/', 1)::numeric;
    v_denominator := split_part(v, '/', 2)::numeric;
    if v_denominator <> 0 then return v_numerator / v_denominator; end if;
  end if;
  return null;
exception when others then
  return null;
end $$;

-- Progress RPC faqat dars ekrani ochiq turgan haqiqiy vaqtni yig‘adi.
create or replace function public.course_track_item(p_item text, p_add_seconds int, p_complete boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_program text;
  v_duration int;
  v_status text;
  v_author uuid;
  v_watched int := 0;
  v_last_update timestamptz;
  v_elapsed int := 0;
  v_add int := 0;
  v_needed int;
begin
  if auth.uid() is null then raise exception 'Akkaunt kerak'; end if;
  select i.program_id, i.duration_min * 60, c.status, c.author_id
    into v_program, v_duration, v_status, v_author
    from public.course_items i join public.course_programs c on c.id = i.program_id
   where i.id = p_item and i.kind = 'lesson';
  if v_program is null then raise exception 'Dars topilmadi'; end if;
  if v_status <> 'approved' and v_author is distinct from auth.uid() and not public.course_is_admin() then
    raise exception 'Bu kurs sizga ochiq emas';
  end if;

  select watched_seconds, updated_at into v_watched, v_last_update
    from public.course_item_progress where user_id = auth.uid() and item_id = p_item for update;
  if not found then
    v_watched := 0;
    v_last_update := now() - interval '30 seconds';
  end if;
  v_elapsed := greatest(0, floor(extract(epoch from now() - v_last_update))::int);
  v_add := least(120, greatest(0, coalesce(p_add_seconds, 0)), v_elapsed);
  v_needed := greatest(20, round(v_duration * 0.4)::int);
  if coalesce(p_complete, false) and v_watched + v_add < v_needed then
    raise exception 'Darsni yakunlashdan oldin yana % soniya o‘qing', v_needed - (v_watched + v_add);
  end if;

  insert into public.course_enrollments (user_id, program_id, last_item_id)
    values (auth.uid(), v_program, p_item)
  on conflict (user_id, program_id) do update set last_item_id = p_item, last_seen_at = now();
  insert into public.course_item_progress (user_id, item_id, program_id, watched_seconds, completed, completed_at)
    values (auth.uid(), p_item, v_program, v_add, coalesce(p_complete, false), case when p_complete then now() end)
  on conflict (user_id, item_id) do update set
    watched_seconds = public.course_item_progress.watched_seconds + v_add,
    completed = public.course_item_progress.completed or coalesce(p_complete, false),
    completed_at = coalesce(public.course_item_progress.completed_at, case when p_complete then now() end),
    updated_at = now();
end $$;

-- Eski RPC mijoz yuborgan foizni ko‘r-ko‘rona qabul qilardi. Uni o‘chirib,
-- test javoblarini bazadagi savollar bilan serverda solishtiradigan RPC qo‘yamiz.
revoke all on function public.course_record_score(text, int) from public, anon, authenticated;

create or replace function public.course_submit_quiz(p_item text, p_answers jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_program text;
  v_pass int;
  v_status text;
  v_author uuid;
  v_questions jsonb;
  v_question jsonb;
  v_pair jsonb;
  v_input jsonb;
  v_answer text;
  v_expected text;
  v_user_number numeric;
  v_expected_number numeric;
  v_question_total int := 0;
  v_correct_total int := 0;
  v_score int;
  v_passed boolean;
  v_matched boolean;
begin
  if auth.uid() is null then raise exception 'Akkaunt kerak'; end if;
  if jsonb_typeof(coalesce(p_answers, '{}'::jsonb)) <> 'object' then
    raise exception 'Javoblar formati noto‘g‘ri';
  end if;
  select i.program_id, c.pass_score, c.status, c.author_id, t.questions
    into v_program, v_pass, v_status, v_author, v_questions
    from public.course_items i
    join public.course_programs c on c.id = i.program_id
    join public.tests t on t.id = i.test_id
   where i.id = p_item and i.kind in ('quiz', 'exam');
  if v_program is null then raise exception 'Test topilmadi'; end if;
  if v_status <> 'approved' and v_author is distinct from auth.uid() and not public.course_is_admin() then
    raise exception 'Bu kurs sizga ochiq emas';
  end if;
  if jsonb_typeof(v_questions) <> 'array' then raise exception 'Test savollari mavjud emas'; end if;

  for v_question in select value from jsonb_array_elements(v_questions) as q(value)
  loop
    -- Moslashtirishda har bir juftlik alohida ball oladi (sayt imtihonidagi kabi).
    if v_question->>'type' = 'matching' then
      if jsonb_typeof(v_question->'pairs') = 'array' then
        for v_pair in select value from jsonb_array_elements(v_question->'pairs') as p(value)
        loop
          v_question_total := v_question_total + 1;
          v_input := p_answers -> (v_question->>'id') -> (v_pair->>'id');
          if v_input is not null and jsonb_typeof(v_input) <> 'null' and v_input = v_pair->'correct' then
            v_correct_total := v_correct_total + 1;
          end if;
        end loop;
      end if;
      continue;
    end if;
    v_question_total := v_question_total + 1;
    v_input := p_answers -> (v_question->>'id');
    v_matched := false;
    if v_question->>'type' = 'open' then
      v_answer := v_input #>> '{}';
      if nullif(trim(coalesce(v_answer, '')), '') is not null
         and jsonb_typeof(v_question->'answers') = 'array' then
        v_user_number := public.course_open_answer_number(v_answer);
        for v_expected in select jsonb_array_elements_text(v_question->'answers')
        loop
          if public.course_normalize_open_answer(v_answer) = public.course_normalize_open_answer(v_expected) then
            v_matched := true;
            exit;
          end if;
          v_expected_number := public.course_open_answer_number(v_expected);
          if v_user_number is not null and v_expected_number is not null
             and abs(v_user_number - v_expected_number) <= 0.000000001 * greatest(1, abs(v_user_number), abs(v_expected_number)) then
            v_matched := true;
            exit;
          end if;
        end loop;
      end if;
    else
      v_matched := v_input is not null and jsonb_typeof(v_input) <> 'null' and v_input = v_question->'correct';
    end if;
    if v_matched then v_correct_total := v_correct_total + 1; end if;
  end loop;

  if v_question_total = 0 then raise exception 'Testda hisoblanadigan savollar yo‘q'; end if;
  v_score := round(100.0 * v_correct_total / v_question_total)::int;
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

revoke all on function public.course_normalize_open_answer(text) from public, anon, authenticated;
revoke all on function public.course_open_answer_number(text) from public, anon, authenticated;
revoke all on function public.course_submit_quiz(text, jsonb) from public, anon;
grant execute on function public.course_submit_quiz(text, jsonb) to authenticated;

-- Har bir hali kurs dasturiga ulanmagan eski mavzuni bitta darsli kursga aylantiradi.
-- ID lar barqaror: migratsiyani qayta ishlatish dublikat yaratmaydi.
insert into public.course_programs (
  id, title, subtitle, description, category_id, level, language,
  outcomes, requirements, audience, pass_score, certificate_enabled,
  accent, author, author_id, status, created_at, updated_at
)
select
  'legacy-' || c.id::text,
  coalesce(nullif(trim(c.title), ''), 'Mavzu'),
  coalesce(c.summary, ''),
  coalesce(c.summary, ''),
  c.category_id,
  'beginner',
  'uz',
  '[]'::jsonb,
  '[]'::jsonb,
  '',
  70,
  true,
  'blue',
  coalesce(c.author, ''),
  c.author_id,
  case when c.status in ('approved', 'pending', 'private') then c.status else 'pending' end,
  coalesce(c.created_at, now()),
  now()
from public.courses c
where not exists (
  select 1 from public.course_items i where i.course_id = c.id::text
)
on conflict (id) do nothing;

insert into public.course_modules (id, program_id, position, title, description)
select
  'legacy-module-' || c.id::text,
  'legacy-' || c.id::text,
  0,
  'Birinchi modul',
  coalesce(c.summary, '')
from public.courses c
join public.course_programs p on p.id = 'legacy-' || c.id::text
where not exists (
  select 1 from public.course_items i where i.course_id = c.id::text
)
on conflict (id) do nothing;

insert into public.course_items (
  id, program_id, module_id, position, kind, course_id, title, duration_min
)
select
  'legacy-item-' || c.id::text,
  'legacy-' || c.id::text,
  'legacy-module-' || c.id::text,
  0,
  'lesson',
  c.id::text,
  coalesce(nullif(trim(c.title), ''), 'Mavzu'),
  10
from public.courses c
join public.course_programs p on p.id = 'legacy-' || c.id::text
join public.course_modules m on m.id = 'legacy-module-' || c.id::text
where not exists (
  select 1 from public.course_items i where i.course_id = c.id::text
)
on conflict (id) do nothing;

-- Eski darsga ilgari biriktirilgan testlar ham o‘sha kursga quiz bo‘lib ulanadi.
with linked_tests as (
  select l.course_id, l.test_id, t.title,
         row_number() over (partition by l.course_id order by l.created_at, l.test_id) as item_position
    from public.course_test_links l
    join public.courses c on c.id = l.course_id
    join public.tests t on t.id = l.test_id
   where t.status = 'approved'
      or (c.author_id is not null and t.author_id = c.author_id)
)
insert into public.course_items (
  id, program_id, module_id, position, kind, test_id, title, duration_min
)
select
  'legacy-test-' || linked_tests.course_id::text || '-' || linked_tests.test_id::text,
  'legacy-' || linked_tests.course_id::text,
  'legacy-module-' || linked_tests.course_id::text,
  linked_tests.item_position::int,
  'quiz',
  linked_tests.test_id,
  coalesce(nullif(trim(linked_tests.title), ''), 'Kurs testi'),
  10
from linked_tests
join public.course_programs p on p.id = 'legacy-' || linked_tests.course_id::text
join public.course_modules m on m.id = 'legacy-module-' || linked_tests.course_id::text
on conflict (id) do nothing;

notify pgrst, 'reload schema';
