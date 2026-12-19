-- =====================================================
--  PROOO HQ — جدول الفيدباك
--  بيتطبّق تلقائياً من تكامل Supabase مع GitHub عند الـ push على main.
--  (أو شغّله يدوياً مرة واحدة من: Supabase → SQL Editor → New query → Run)
-- =====================================================

create table if not exists public.feedback (
  id                bigint generated always as identity primary key,
  created_at        timestamptz not null default now(),

  -- عنك
  name              text not null check (char_length(btrim(name)) between 2 and 80),
  department        text check (char_length(department) <= 80),
  usage_frequency   text check (usage_frequency in ('daily', 'weekly', 'rarely')),

  -- سهولة الاستخدام
  overall_rating    smallint not null check (overall_rating between 1 and 5),
  feature_ease      jsonb not null default '{}'::jsonb,   -- {"notifications":"easy", ...}
  first_impression  text check (first_impression in ('clear', 'took_time', 'unclear')),
  video_helpful     text check (video_helpful in ('helped', 'no_difference', 'not_watched')),

  -- المشاكل
  problems          text[] not null default '{}',
  problem_details   text check (char_length(problem_details) <= 3000),
  problem_frequency text check (problem_frequency in ('always', 'sometimes', 'once')),

  -- أفكار
  liked             text check (char_length(liked) <= 2000),
  disliked          text check (char_length(disliked) <= 2000),
  wish              text check (char_length(wish) <= 2000),
  other_notes       text check (char_length(other_notes) <= 2000),

  -- بيانات تلقائية
  device            text check (char_length(device) <= 40),
  latest_version    text check (char_length(latest_version) <= 20),
  user_agent        text check (char_length(user_agent) <= 400)
);

-- الصفحة تقدر "تضيف" ردود بس — مش تقرأ ولا تعدّل ولا تمسح.
-- الردود بتتشاف من لوحة Supabase (Table Editor → feedback).
alter table public.feedback enable row level security;

drop policy if exists "team can submit feedback" on public.feedback;
create policy "team can submit feedback"
  on public.feedback for insert
  to anon
  with check (true);

revoke all on table public.feedback from anon, authenticated;
grant insert on table public.feedback to anon;
