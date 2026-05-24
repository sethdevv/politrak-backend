-- ============================================================
-- TrakGov Database Schema
-- Run this in Supabase SQL Editor
-- ============================================================

-- USERS
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  hash_id text unique not null,
  email text unique not null,
  password_hash text not null,
  role text not null default 'voter',
  region text,
  verified boolean default false,
  id_type text,
  gov_coins integer default 0,
  total_coins_earned integer default 0,
  rank text default 'stone',
  created_at timestamptz default now()
);

-- POLITICIANS
create table if not exists politicians (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  photo text,
  party text,
  region text not null,
  current_position text not null,
  status text default 'active',
  subscription_plan text default 'none',
  subscription_active boolean default false,
  eligibility jsonb default '{}',
  history jsonb default '[]',
  community_impact jsonb default '[]',
  platforms jsonb default '[]',
  forecast jsonb default '{}',
  contact jsonb default '{}',
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  created_by uuid references users(id)
);

-- POSTS (City Wall)
create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  politician_id uuid references politicians(id) on delete cascade,
  content text not null,
  photo_url text,
  post_type text default 'update',
  target_barangay text,
  ai_verified boolean default false,
  ai_label text default 'pending',
  likes integer default 0,
  created_at timestamptz default now()
);

-- POLLS
create table if not exists polls (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references posts(id) on delete cascade,
  question text not null,
  options jsonb not null default '[]',
  votes jsonb not null default '{}',
  ends_at timestamptz,
  created_at timestamptz default now()
);

-- CONTRIBUTIONS
create table if not exists contributions (
  id uuid primary key default gen_random_uuid(),
  politician_id uuid references politicians(id) on delete cascade,
  submitted_by uuid references users(id),
  type text not null,
  content text not null,
  source text,
  status text default 'pending',
  admin_note text,
  created_at timestamptz default now(),
  resolved_at timestamptz
);

-- RATINGS
create table if not exists ratings (
  id uuid primary key default gen_random_uuid(),
  politician_id uuid references politicians(id) on delete cascade,
  user_id uuid references users(id),
  score integer not null check (score >= 1 and score <= 5),
  comment text,
  category text default 'overall',
  fact_checked_count integer default 0,
  flagged_count integer default 0,
  fact_label text default 'pending',
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(politician_id, user_id, category)
);

-- REPORTS
create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  target_id uuid not null,
  target_type text not null,
  reason text not null,
  details text,
  reported_by uuid references users(id),
  status text default 'open',
  admin_note text,
  created_at timestamptz default now(),
  resolved_at timestamptz
);

-- COMMENTS
create table if not exists comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid references posts(id) on delete cascade,
  user_id uuid references users(id),
  content text not null,
  fact_checked_count integer default 0,
  flagged_count integer default 0,
  fact_label text default 'pending',
  ai_approved boolean default false,
  created_at timestamptz default now()
);

-- COIN TRANSACTIONS
create table if not exists coin_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id),
  amount integer not null,
  type text not null,
  description text,
  created_at timestamptz default now()
);

-- ADS
create table if not exists ads (
  id uuid primary key default gen_random_uuid(),
  brand_name text not null,
  ad_type text default 'carousel',
  title text not null,
  description text,
  logo_emoji text,
  theme text default 'default',
  active boolean default true,
  impressions integer default 0,
  gc_paid integer default 0,
  monthly_budget integer default 0,
  created_at timestamptz default now()
);

-- SUBSCRIPTIONS
create table if not exists subscriptions (
  id uuid primary key default gen_random_uuid(),
  politician_id uuid references politicians(id) on delete cascade,
  plan text not null,
  amount integer not null,
  active boolean default true,
  started_at timestamptz default now(),
  next_billing timestamptz
);

-- INDEXES for performance
create index if not exists idx_ratings_politician on ratings(politician_id);
create index if not exists idx_contributions_politician on contributions(politician_id);
create index if not exists idx_posts_politician on posts(politician_id);
create index if not exists idx_comments_post on comments(post_id);
create index if not exists idx_reports_status on reports(status);
create index if not exists idx_contributions_status on contributions(status);
create index if not exists idx_coin_transactions_user on coin_transactions(user_id);

-- SEED: Sample ads
insert into ads (brand_name, ad_type, title, description, logo_emoji, theme, active, monthly_budget)
values
  ('Coca-Cola Philippines', 'carousel_margin', 'Feel the Fizz. Share the Moment.', 'Ice cold Coke for every Filipino celebration.', '🥤', 'coke', true, 15000),
  ('Sunsilk Philippines', 'carousel_margin', 'Shine Brighter. Every Day.', 'New Sunsilk Smooth & Manageable for hair that turns heads.', '✨', 'sunsilk', true, 12000),
  ('Smart Communications', 'carousel', 'Stay Connected. Stay Informed.', 'Smart 5G — fastest network nationwide.', '📶', 'smart', true, 10000)
on conflict do nothing;

