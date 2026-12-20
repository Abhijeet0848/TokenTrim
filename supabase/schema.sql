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

create table if not exists public.api_rate_limits (
  bucket text primary key,
  window_started_at timestamptz not null,
  request_count integer not null check (request_count >= 0)
);

create table if not exists public.intake_daily_budget (
  budget_date date primary key,
  reserved_usd numeric(12, 6) not null default 0 check (reserved_usd >= 0),
  updated_at timestamptz not null default now()
);

-- Lock down direct public access; server routes use SUPABASE_SERVICE_ROLE_KEY.
alter table public.reports enable row level security;
alter table public.leads enable row level security;
alter table public.api_rate_limits enable row level security;
alter table public.intake_daily_budget enable row level security;

-- Ensure service_role can access the schema and tables explicitly.
grant usage on schema public to service_role;
grant select, insert, update, delete on table
  public.reports,
  public.leads,
  public.api_rate_limits,
  public.intake_daily_budget
to service_role;

create or replace function public.consume_rate_limit(
  p_bucket text,
  p_max_requests integer,
  p_window_seconds integer
)
returns table (allowed boolean, retry_after_sec integer, remaining integer)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_limit public.api_rate_limits%rowtype;
  v_now timestamptz := clock_timestamp();
begin
  if p_max_requests < 1 or p_window_seconds < 1 then
    raise exception 'Rate limit values must be positive';
  end if;

  insert into public.api_rate_limits (bucket, window_started_at, request_count)
  values (p_bucket, v_now, 0)
  on conflict (bucket) do nothing;

  select * into v_limit
  from public.api_rate_limits
  where bucket = p_bucket
  for update;

  if v_limit.window_started_at <= v_now - make_interval(secs => p_window_seconds) then
    v_limit.window_started_at := v_now;
    v_limit.request_count := 0;
  end if;

  if v_limit.request_count >= p_max_requests then
    return query select
      false,
      greatest(
        1,
        ceil(extract(epoch from (
          v_limit.window_started_at + make_interval(secs => p_window_seconds) - v_now
        )))::integer
      ),
      0;
    return;
  end if;

  update public.api_rate_limits
  set window_started_at = v_limit.window_started_at,
      request_count = v_limit.request_count + 1
  where bucket = p_bucket;

  return query select true, 0, p_max_requests - v_limit.request_count - 1;
end;
$$;

create or replace function public.reserve_intake_budget(
  p_reservation_usd numeric,
  p_daily_limit_usd numeric
)
returns table (allowed boolean, reserved_usd double precision)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_date date := (clock_timestamp() at time zone 'UTC')::date;
  v_reserved numeric(12, 6);
begin
  if p_reservation_usd <= 0 or p_daily_limit_usd <= 0 or p_daily_limit_usd > 5 then
    raise exception 'Budget reservation and limit must be positive; limit cannot exceed $5';
  end if;

  insert into public.intake_daily_budget (budget_date, reserved_usd)
  values (v_date, 0)
  on conflict (budget_date) do nothing;

  select b.reserved_usd into v_reserved
  from public.intake_daily_budget as b
  where b.budget_date = v_date
  for update;

  if v_reserved + p_reservation_usd > p_daily_limit_usd then
    return query select false, v_reserved::double precision;
    return;
  end if;

  v_reserved := v_reserved + p_reservation_usd;
  update public.intake_daily_budget as b
  set reserved_usd = v_reserved, updated_at = clock_timestamp()
  where b.budget_date = v_date;

  return query select true, v_reserved::double precision;
end;
$$;

revoke all on function public.consume_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke all on function public.reserve_intake_budget(numeric, numeric) from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;
grant execute on function public.reserve_intake_budget(numeric, numeric) to service_role;
