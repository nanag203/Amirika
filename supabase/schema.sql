-- Amirika phase 1 schema. Paste into Supabase > SQL Editor and run once.

-- PROFILES -------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  weight_kg numeric default 70,
  daily_goal_minutes int default 30,
  weekly_goal_km numeric default 10,
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "own profile select" on public.profiles
  for select using (auth.uid() = id);
create policy "own profile insert" on public.profiles
  for insert with check (auth.uid() = id);
create policy "own profile update" on public.profiles
  for update using (auth.uid() = id);

-- Auto-create a profile when someone signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ACTIVITIES -----------------------------------------------------------
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('run', 'walk', 'cycle')),
  started_at timestamptz not null,
  duration_s int not null default 0,
  distance_m numeric not null default 0,
  calories int not null default 0,
  avg_pace_s_per_km numeric,
  route jsonb default '[]'::jsonb,
  created_at timestamptz default now()
);

create index if not exists activities_user_started_idx
  on public.activities (user_id, started_at desc);

alter table public.activities enable row level security;

create policy "own activities select" on public.activities
  for select using (auth.uid() = user_id);
create policy "own activities insert" on public.activities
  for insert with check (auth.uid() = user_id);
create policy "own activities update" on public.activities
  for update using (auth.uid() = user_id);
create policy "own activities delete" on public.activities
  for delete using (auth.uid() = user_id);

-- PUSH SUBSCRIPTIONS ---------------------------------------------------
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz default now()
);

alter table public.push_subscriptions enable row level security;

create policy "own subs select" on public.push_subscriptions
  for select using (auth.uid() = user_id);
create policy "own subs insert" on public.push_subscriptions
  for insert with check (auth.uid() = user_id);
create policy "own subs update" on public.push_subscriptions
  for update using (auth.uid() = user_id);
create policy "own subs delete" on public.push_subscriptions
  for delete using (auth.uid() = user_id);
