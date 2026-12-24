-- ============================================================================
-- CloudWise — Supabase PostgreSQL Initial Schema & RLS Policies
-- Course: Fundamental Cloud Computing (25VA302) | Problem 2
-- Run this script once in the Supabase SQL Editor.
-- ============================================================================

-- Enable UUID generation helper
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Helper trigger for automatic updated_at timestamps
-- ----------------------------------------------------------------------------
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. User profiles (extends Supabase auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  role text not null default 'user' check (role in ('user', 'evaluator')),
  preferred_theme text not null default 'dark' check (preferred_theme in ('dark', 'light')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- Automatically create a profile row when a user signs up via Supabase Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 3. Cloud recommendations (Cloud DNA Profiler + Cloud Match Engine output)
-- ----------------------------------------------------------------------------
create table if not exists public.recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_name text not null default 'Untitled Cloud Workload',
  recommended_model text not null check (recommended_model in ('IaaS', 'PaaS', 'SaaS')),
  confidence_score numeric(5,2) not null check (confidence_score >= 0 and confidence_score <= 100),
  requirements jsonb not null,
  scores jsonb not null,
  dna_profile jsonb not null,
  explanation jsonb not null,
  estimated_monthly_cost numeric(12,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_recommendations_user_created
  on public.recommendations(user_id, created_at desc);

drop trigger if exists trg_recommendations_updated_at on public.recommendations;
create trigger trg_recommendations_updated_at
  before update on public.recommendations
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Cost estimates (What-If Simulator & Budget Radar snapshots)
-- ----------------------------------------------------------------------------
create table if not exists public.cost_estimates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  recommendation_id uuid references public.recommendations(id) on delete set null,
  scenario_name text not null default 'Baseline Estimate',
  inputs jsonb not null,
  monthly_total numeric(12,2) not null check (monthly_total >= 0),
  annual_total numeric(12,2) not null check (annual_total >= 0),
  breakdown jsonb not null,
  provider_comparison jsonb not null,
  optimization_tips jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cost_estimates_user_created
  on public.cost_estimates(user_id, created_at desc);

drop trigger if exists trg_cost_estimates_updated_at on public.cost_estimates;
create trigger trg_cost_estimates_updated_at
  before update on public.cost_estimates
  for each row execute function public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Generated reports (Downloadable recommendation & cost reports)
-- ----------------------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  recommendation_id uuid references public.recommendations(id) on delete set null,
  cost_estimate_id uuid references public.cost_estimates(id) on delete set null,
  title text not null,
  format text not null default 'json' check (format in ('json', 'markdown', 'html')),
  storage_path text,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_reports_user_created
  on public.reports(user_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 6. Row Level Security (RLS) — Users can ONLY access their own records
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.recommendations enable row level security;
alter table public.cost_estimates enable row level security;
alter table public.reports enable row level security;

-- Profiles policies
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Recommendations policies
drop policy if exists "Users can view own recommendations" on public.recommendations;
create policy "Users can view own recommendations"
  on public.recommendations for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own recommendations" on public.recommendations;
create policy "Users can insert own recommendations"
  on public.recommendations for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own recommendations" on public.recommendations;
create policy "Users can delete own recommendations"
  on public.recommendations for delete
  using (auth.uid() = user_id);

-- Cost estimates policies
drop policy if exists "Users can view own cost estimates" on public.cost_estimates;
create policy "Users can view own cost estimates"
  on public.cost_estimates for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own cost estimates" on public.cost_estimates;
create policy "Users can insert own cost estimates"
  on public.cost_estimates for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own cost estimates" on public.cost_estimates;
create policy "Users can delete own cost estimates"
  on public.cost_estimates for delete
  using (auth.uid() = user_id);

-- Reports policies
drop policy if exists "Users can view own reports" on public.reports;
create policy "Users can view own reports"
  on public.reports for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own reports" on public.reports;
create policy "Users can insert own reports"
  on public.reports for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own reports" on public.reports;
create policy "Users can delete own reports"
  on public.reports for delete
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 7. Supabase Storage bucket for exported reports (private, per-user prefix)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('cloudwise-reports', 'cloudwise-reports', false)
on conflict (id) do nothing;

drop policy if exists "Users can read own report files" on storage.objects;
create policy "Users can read own report files"
  on storage.objects for select
  using (
    bucket_id = 'cloudwise-reports'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Users can upload own report files" on storage.objects;
create policy "Users can upload own report files"
  on storage.objects for insert
  with check (
    bucket_id = 'cloudwise-reports'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
