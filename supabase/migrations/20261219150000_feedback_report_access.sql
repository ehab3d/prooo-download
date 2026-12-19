-- =====================================================
--  PROOO HQ — صلاحية قراءة الفيدباك لصفحة التقرير (report.html)
--  شغّله مرة واحدة من: Supabase → SQL Editor → New query → Run
--  قبل ما تشغّله: غيّر الإيميل في آخر سطر لإيميل الأدمن.
-- =====================================================

-- قائمة الأدمنز اللي يقدروا يشوفوا التقرير (تقدر تضيف إيميلات بعدين من Table Editor)
create table if not exists public.feedback_admins (
  email      text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);
alter table public.feedback_admins enable row level security;
revoke all on table public.feedback_admins from anon, authenticated;

-- هل المستخدم اللي عامل تسجيل دخول أدمن؟
create or replace function public.is_feedback_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.feedback_admins a
    where a.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke execute on function public.is_feedback_admin() from public, anon;
grant execute on function public.is_feedback_admin() to authenticated;

-- الأدمن بس يقدر يقرأ الردود. الصفحة العامة لسه بتضيف بس ومتقدرش تقرأ.
drop policy if exists "admins can read feedback" on public.feedback;
create policy "admins can read feedback"
  on public.feedback for select
  to authenticated
  using (public.is_feedback_admin());
grant select on table public.feedback to authenticated;

-- ⬇️ غيّر الإيميل ده لإيميلك (الحروف الكبيرة بتتحوّل لصغيرة لوحدها)
insert into public.feedback_admins (email) values (lower(btrim('your-email@example.com')))
on conflict (email) do nothing;
