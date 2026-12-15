-- TokenTrim Supabase Postgres Schema
-- Run this in your Supabase SQL Editor before deploying.

create table if not exists public.reports (
  id text primary key,
  created_at timestamptz not null default now(),
  workload_lines jsonb not null,
  summary jsonb not null,
  -- Public-safe snapshot: never stores email or company_name here
  constraint reports_id_length check (char_length(id) >= 8 and char_length(id) <= 64)
);

create index if not exists reports_created_at_idx on public.reports (created_at desc);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  report_id text not null references public.reports(id) on delete cascade,
  email text not null,
  company_name text,
  role text,
  monthly_spend_band text,
  alert_only boolean not null default false,
  estimated_monthly_savings numeric(12, 2) not null default 0,
  estimated_annual_savings numeric(12, 2) not null default 0
);

create index if not exists leads_email_idx on public.leads (email);
create index if not exists leads_report_id_idx on public.leads (report_id);

-- Lock down direct public access; server routes use SUPABASE_SERVICE_ROLE_KEY.
alter table public.reports enable row level security;
alter table public.leads enable row level security;
