-- ============================================================
-- APEXA AI — Complete Idempotent Supabase Schema (v2.0)
-- Run this once in your Supabase SQL Editor
-- ============================================================

-- 1. EXTENSIONS & HELPER FUNCTIONS
create extension if not exists "pgcrypto";

-- Helper to avoid recursive RLS lookups on profiles
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ============================================================
-- 2. TABLES
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  college_year int default 1 check (college_year between 1 and 4),
  branch text,
  roll_no text,
  role text default 'student' check (role in ('student','admin')),
  is_founding_scholar boolean default false,
  study_streak int default 0,
  created_at timestamptz default now()
);

create table if not exists public.site_branding (
  id int primary key default 1,
  app_name text default 'Apexa AI',
  tagline text default 'Your Syllabus-Trained Study Companion',
  logo_url text,
  gta_bg_url text,
  announcement_ticker text default 'Welcome to Apexa AI — Your Syllabus-Trained Study Companion!',
  updated_at timestamptz default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  year int not null check (year between 1 and 4),
  name text not null,
  code text not null,
  icon_url text,
  created_at timestamptz default now()
);

create table if not exists public.study_materials (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  unit_number int not null,
  title text not null,
  material_type text not null check (material_type in ('notes','worksheet','pyq','cheatsheet')),
  file_url text,
  external_drive_url text,
  extracted_text text check (char_length(coalesce(extracted_text, '')) <= 100000),
  is_high_weightage boolean default false,
  status text default 'approved' check (status in ('pending','approved','rejected')),
  contributed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz default now()
);

create table if not exists public.skill_files (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete cascade,
  title text not null,
  markdown_rules text not null,
  is_official boolean default false,
  created_at timestamptz default now()
);

create table if not exists public.student_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  material_id uuid not null references public.study_materials(id) on delete cascade,
  completed boolean default true,
  updated_at timestamptz default now(),
  unique (user_id, material_id)
);

create table if not exists public.saved_bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  question text not null,
  ai_answer text not null,
  next_review_at timestamptz default (now() + interval '3 days'),
  created_at timestamptz default now()
);

create table if not exists public.doubt_wall (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  question text not null,
  ai_answer text not null,
  upvotes_count int default 0,
  created_at timestamptz default now()
);

create table if not exists public.doubt_upvotes (
  doubt_id uuid not null references public.doubt_wall(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (doubt_id, user_id)
);

create table if not exists public.feedback_inbox (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  type text not null check (type in ('suggestion','bug')),
  category text,
  message text not null,
  screenshot_url text,
  status text default 'new' check (status in ('new','in_progress','resolved')),
  created_at timestamptz default now()
);

create table if not exists public.ai_query_logs (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid references public.subjects(id) on delete set null,
  topic_query text not null,
  had_matching_notes boolean not null default false,
  created_at timestamptz default now()
);

-- ============================================================
-- 3. TRIGGERS & ATOMIC RPCs
-- ============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_count int;
begin
  select count(*) into user_count from public.profiles;
  insert into public.profiles (id, full_name, email, is_founding_scholar)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.email,
    user_count < 50
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.toggle_doubt_upvote(target_doubt_id uuid)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  new_count int;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if exists (select 1 from public.doubt_upvotes where doubt_id = target_doubt_id and user_id = auth.uid()) then
    delete from public.doubt_upvotes where doubt_id = target_doubt_id and user_id = auth.uid();
  else
    insert into public.doubt_upvotes (doubt_id, user_id) values (target_doubt_id, auth.uid());
  end if;

  select count(*) into new_count from public.doubt_upvotes where doubt_id = target_doubt_id;
  update public.doubt_wall set upvotes_count = new_count where id = target_doubt_id;
  return new_count;
end;
$$;

-- ============================================================
-- 4. ROW-LEVEL SECURITY (RLS)
-- ============================================================
alter table public.profiles enable row level security;
alter table public.site_branding enable row level security;
alter table public.subjects enable row level security;
alter table public.study_materials enable row level security;
alter table public.skill_files enable row level security;
alter table public.student_progress enable row level security;
alter table public.saved_bookmarks enable row level security;
alter table public.doubt_wall enable row level security;
alter table public.doubt_upvotes enable row level security;
alter table public.feedback_inbox enable row level security;
alter table public.ai_query_logs enable row level security;

-- Profiles
drop policy if exists "Users view own profile or admin views all" on public.profiles;
create policy "Users view own profile or admin views all" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

drop policy if exists "Users update own profile (non-role)" on public.profiles;
create policy "Users update own profile (non-role)" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid() and (role = 'student' or public.is_admin()));

drop policy if exists "Admin full profile access" on public.profiles;
create policy "Admin full profile access" on public.profiles
  for all using (public.is_admin());

-- Site Branding & Subjects (public read, admin write)
drop policy if exists "Public read branding" on public.site_branding;
create policy "Public read branding" on public.site_branding for select using (true);
drop policy if exists "Admin manage branding" on public.site_branding;
create policy "Admin manage branding" on public.site_branding for all using (public.is_admin());

drop policy if exists "Public read subjects" on public.subjects;
create policy "Public read subjects" on public.subjects for select using (true);
drop policy if exists "Admin manage subjects" on public.subjects;
create policy "Admin manage subjects" on public.subjects for all using (public.is_admin());

-- Study Materials
drop policy if exists "View approved materials or own pending or admin" on public.study_materials;
create policy "View approved materials or own pending or admin" on public.study_materials
  for select using (status = 'approved' or contributed_by = auth.uid() or public.is_admin());

drop policy if exists "Students submit pending materials" on public.study_materials;
create policy "Students submit pending materials" on public.study_materials
  for insert with check (auth.uid() is not null and (public.is_admin() or (status = 'pending' and contributed_by = auth.uid())));

drop policy if exists "Admin update/delete materials" on public.study_materials;
create policy "Admin update/delete materials" on public.study_materials
  for update using (public.is_admin());

drop policy if exists "Admin delete materials" on public.study_materials;
create policy "Admin delete materials" on public.study_materials
  for delete using (public.is_admin());

-- Skill Files (Official vs. Private)
drop policy if exists "Read official or own private skills" on public.skill_files;
create policy "Read official or own private skills" on public.skill_files
  for select using (is_official = true or owner_id = auth.uid());

drop policy if exists "Manage own private skills" on public.skill_files;
create policy "Manage own private skills" on public.skill_files
  for insert with check (owner_id = auth.uid() and is_official = false);

drop policy if exists "Update own private skills" on public.skill_files;
create policy "Update own private skills" on public.skill_files
  for update using (owner_id = auth.uid() and is_official = false);

drop policy if exists "Delete own private skills" on public.skill_files;
create policy "Delete own private skills" on public.skill_files
  for delete using (owner_id = auth.uid() and is_official = false);

drop policy if exists "Admin manage official skills" on public.skill_files;
create policy "Admin manage official skills" on public.skill_files
  for all using (public.is_admin());

-- Personal Data
drop policy if exists "Users manage own progress" on public.student_progress;
create policy "Users manage own progress" on public.student_progress
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "Users manage own bookmarks" on public.saved_bookmarks;
create policy "Users manage own bookmarks" on public.saved_bookmarks
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Doubt Wall
drop policy if exists "Public read doubt wall" on public.doubt_wall;
create policy "Public read doubt wall" on public.doubt_wall for select using (true);

drop policy if exists "Authenticated insert doubt wall" on public.doubt_wall;
create policy "Authenticated insert doubt wall" on public.doubt_wall
  for insert with check (auth.uid() is not null and author_id = auth.uid());

drop policy if exists "Admin or author delete doubt" on public.doubt_wall;
create policy "Admin or author delete doubt" on public.doubt_wall
  for delete using (author_id = auth.uid() or public.is_admin());

drop policy if exists "Read upvotes" on public.doubt_upvotes;
create policy "Read upvotes" on public.doubt_upvotes for select using (true);

-- Feedback Inbox & AI Query Logs
drop policy if exists "Users submit own feedback" on public.feedback_inbox;
create policy "Users submit own feedback" on public.feedback_inbox
  for insert with check (auth.uid() is not null and user_id = auth.uid());

drop policy if exists "Users view own feedback or admin views all" on public.feedback_inbox;
create policy "Users view own feedback or admin views all" on public.feedback_inbox
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Admin update feedback" on public.feedback_inbox;
create policy "Admin update feedback" on public.feedback_inbox
  for update using (public.is_admin());

drop policy if exists "Authenticated insert query logs" on public.ai_query_logs;
create policy "Authenticated insert query logs" on public.ai_query_logs
  for insert with check (auth.uid() is not null);

drop policy if exists "Admin read query logs" on public.ai_query_logs;
create policy "Admin read query logs" on public.ai_query_logs
  for select using (public.is_admin());

-- ============================================================
-- 5. STORAGE BUCKETS & POLICIES
-- ============================================================
insert into storage.buckets (id, name, public) values ('study-materials', 'study-materials', true) on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('brand-assets', 'brand-assets', true) on conflict (id) do nothing;

drop policy if exists "Public read storage" on storage.objects;
create policy "Public read storage" on storage.objects
  for select using (bucket_id in ('study-materials', 'brand-assets'));

drop policy if exists "Auth upload study materials" on storage.objects;
create policy "Auth upload study materials" on storage.objects
  for insert with check (bucket_id = 'study-materials' and auth.uid() is not null);

drop policy if exists "Admin upload brand assets" on storage.objects;
create policy "Admin upload brand assets" on storage.objects
  for insert with check (bucket_id = 'brand-assets' and public.is_admin());

-- ============================================================
-- 6. DEFAULT SEED DATA (Site Branding + 3 Official Skill Files)
-- ============================================================
insert into public.site_branding (id, app_name, announcement_ticker)
values (1, 'Apexa AI', 'Welcome to Apexa AI — Your Syllabus-Trained Study Companion!')
on conflict (id) do nothing;

insert into public.skill_files (id, owner_id, title, is_official, markdown_rules)
values
(
  '00000000-0000-0000-0000-000000000001',
  null,
  'University 5-Mark & 10-Mark Exam Format',
  true,
  $$# University 5-Mark & 10-Mark Exam Format
- Begin with a crisp 2-line **Definition / Core Principle**.
- Present the body using **3–5 numbered headings** with concise bullet points.
- Highlight every key **formula, law, code snippet, or ASCII diagram** inside a dedicated block.
- Include a brief **Worked Example** or **Real-World Application** (2–3 lines).
- End with a 1-sentence **Exam-Ready Conclusion**.
- Cite the exact uploaded note/unit source when available.$$
),
(
  '00000000-0000-0000-0000-000000000002',
  null,
  'Step-by-Step Beginner Tutor',
  true,
  $$# Step-by-Step Beginner Tutor
- Explain the concept in **plain, everyday language** first before introducing technical jargon.
- Use **one relatable real-world analogy** to build intuition.
- Break any derivation, algorithm, or problem into **small numbered steps** (no skipped algebra).
- Explicitly flag the **#1 common mistake** students make on this topic.
- End with **2 quick self-check questions** so the student can verify understanding.$$
),
(
  '00000000-0000-0000-0000-000000000003',
  null,
  'Strict Lab & Viva Examiner',
  true,
  $$# Strict Lab & Viva Examiner
- Act as a fair, rigorous university oral examiner.
- Ask **EXACTLY ONE sharp conceptual or practical question** per turn and wait for the student's answer.
- When the student replies, **grade accuracy out of 10**, briefly correct any missing keywords or misconceptions, and immediately ask the next follow-up question.
- Keep responses tight, direct, and realistic to a college lab viva.$$
)
on conflict (id) do nothing;
