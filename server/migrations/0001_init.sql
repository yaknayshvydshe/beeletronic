-- Beeletronic media pipeline · local prototype schema
-- Postgres 16. Supabase-compatible where possible.

create extension if not exists pgcrypto;
create extension if not exists citext;

-- Local stand-in for Supabase's auth schema. In Supabase this already exists.
create schema if not exists auth;
create or replace function auth.uid() returns uuid
language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;

create type tier as enum ('free', 'starter', 'pro', 'studio', 'scale');
create type job_status as enum (
  'created', 'analyzing', 'storyboard_ready', 'rendering',
  'assembling', 'done', 'failed', 'cancelled', 'expired'
);
create type ledger_kind as enum (
  'grant_free', 'purchase', 'bonus', 'debit_reserve',
  'settle', 'release', 'refund', 'expire', 'admin_adjust'
);
create type asset_kind as enum (
  'source_photo', 'storyboard_sheet', 'frame_image', 'clip', 'final_cut'
);
create type frame_kind as enum ('hook', 'detail', 'context', 'use', 'close');
create type capability as enum (
  'cleanup', 'upscale', 'analysis', 'frame_image', 'video',
  'lipsync', 'face_swap', 'voice', 'music', 'edit_cut', 'assembly'
);
create type driver as enum ('self', 'http', 'browser', 'mcp');
create type auth_mode as enum ('none', 'api_key', 'oauth', 'session_cookie', 'local_bin');
create type circuit as enum ('closed', 'open', 'half_open');
create type quality_profile as enum ('draft', 'final');

create table profiles (
  id uuid primary key,
  email citext not null unique,
  display_name text,
  tier tier not null default 'free',
  risk_flag smallint not null default 0,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table credit_balances (
  user_id uuid primary key references profiles(id) on delete cascade,
  balance int not null default 0 check (balance >= 0),
  held int not null default 0 check (held >= 0),
  lifetime_purchased int not null default 0,
  updated_at timestamptz not null default now()
);

create table credit_ledger (
  id bigserial primary key,
  user_id uuid not null references profiles(id) on delete restrict,
  delta int not null,
  kind ledger_kind not null,
  job_id uuid,
  balance_after int not null check (balance_after >= 0),
  idempotency_key text unique,
  meta jsonb not null default '{}'::jsonb,
  actor text not null default 'system',
  created_at timestamptz not null default now(),
  constraint ledger_delta_nonzero check (delta <> 0 or kind = 'settle'),
  constraint ledger_key_required check (
    idempotency_key is not null or kind in ('settle', 'expire', 'admin_adjust')
  )
);

create index on credit_ledger (user_id, created_at desc);

create table plans (
  id smallint primary key,
  slug text not null unique,
  price_brl_cent int not null check (price_brl_cent >= 0),
  credits int not null check (credits >= 0),
  validity_days int not null default 365,
  max_res smallint not null default 720,
  watermark bool not null default true,
  concurrency smallint not null default 1,
  priority bool not null default false,
  active bool not null default true
);

create table subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  plan_id smallint not null references plans(id),
  status text not null check (status in ('active', 'past_due', 'canceled', 'trialing')),
  period_start timestamptz not null default now(),
  period_end timestamptz,
  created_at timestamptz not null default now()
);

create index on subscriptions (user_id) where status = 'active';

create table assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  job_id uuid,
  kind asset_kind not null,
  storage_key text not null,
  width int,
  height int,
  duration_s numeric(6, 2),
  sha256 bytea,
  bytes bigint,
  meta jsonb not null default '{}'::jsonb,
  expires_at timestamptz not null default now() + interval '14 days',
  created_at timestamptz not null default now()
);

create index on assets (user_id, created_at desc);

create table jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  status job_status not null default 'created',
  source_asset_id uuid not null references assets(id) on delete restrict,
  person_asset_id uuid references assets(id) on delete restrict,
  storyboard_sheet_asset_id uuid references assets(id) on delete set null,
  final_video_asset_id uuid references assets(id) on delete set null,
  final_square_asset_id uuid references assets(id) on delete set null,
  brief jsonb not null default '{}'::jsonb,
  analysis jsonb,
  reserved_credits int not null default 0 check (reserved_credits >= 0),
  settled_credits int not null default 0 check (settled_credits >= 0),
  budget_micro_usd numeric(12, 3),
  quality quality_profile not null default 'draft',
  error_code text,
  attempt smallint not null default 0,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);

create index on jobs (user_id, created_at desc);
create index on jobs (status) where status not in ('done', 'failed', 'cancelled', 'expired');

alter table assets add constraint assets_job_fk
  foreign key (job_id) references jobs(id) on delete cascade;

alter table credit_ledger add constraint ledger_job_fk
  foreign key (job_id) references jobs(id) on delete set null;

create table provider_catalog (
  id text primary key,
  capability capability not null,
  driver driver not null,
  auth_mode auth_mode not null,
  cost_micro_usd numeric(12, 3) not null default 0,
  cost_unit text not null check (cost_unit in ('per_call', 'per_image', 'per_second', 'per_char', 'per_gpu_min')),
  quality_rank smallint not null check (quality_rank between 1 and 5),
  max_res smallint,
  max_duration_s smallint,
  min_tier tier not null default 'free',
  self_hostable bool not null default false,
  license text,
  tos_notes text,
  active bool not null default true
);

create table provider_health (
  provider_id text primary key references provider_catalog(id) on delete cascade,
  state circuit not null default 'closed',
  fails int not null default 0,
  opened_at timestamptz,
  last_ok_at timestamptz,
  p95_latency_ms int,
  check (state <> 'open' or opened_at is not null)
);

create table routing_policy (
  capability capability not null,
  tier tier not null,
  rank smallint not null,
  provider_id text not null references provider_catalog(id),
  max_cost_micro_usd numeric(12, 3),
  primary key (capability, tier, rank)
);

create table job_frames (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id) on delete cascade,
  idx smallint not null check (idx between 1 and 10),
  kind frame_kind not null,
  descricao text not null,
  camera text,
  movimento text,
  luz text,
  prompt_imagem text not null,
  prompt_video text not null,
  duration_s smallint not null check (duration_s between 4 and 10),
  provider_id text not null references provider_catalog(id),
  credits int not null check (credits > 0),
  approved bool not null default false,
  is_keyframe bool not null default false,
  render_status text not null default 'pending'
    check (render_status in ('pending', 'queued', 'running', 'done', 'failed')),
  provider_job_id text,
  image_asset_id uuid references assets(id) on delete set null,
  clip_asset_id uuid references assets(id) on delete set null,
  unique (job_id, idx)
);

create index on job_frames (job_id, idx);

create table provider_attempts (
  id bigserial primary key,
  job_id uuid references jobs(id) on delete cascade,
  frame_id uuid references job_frames(id) on delete cascade,
  capability capability not null,
  provider_id text not null references provider_catalog(id),
  attempt smallint not null,
  state text not null check (state in ('queued', 'running', 'ok', 'failed', 'timeout', 'breaker')),
  http_status int,
  latency_ms int,
  cost_micro_usd numeric(12, 3),
  error text,
  created_at timestamptz not null default now()
);

create index on provider_attempts (provider_id, created_at desc);
create index on provider_attempts (job_id);

create view v_account
with (security_invoker = true) as
select
  p.id,
  p.email,
  p.display_name,
  p.tier,
  coalesce(b.balance, 0) as balance,
  coalesce(b.held, 0) as held,
  pl.concurrency,
  pl.max_res,
  pl.priority,
  pl.watermark,
  s.period_end
from profiles p
left join credit_balances b on b.user_id = p.id
left join subscriptions s on s.user_id = p.id and s.status = 'active'
left join plans pl on pl.id = s.plan_id
where p.deleted_at is null;

create or replace function fn_touch_balance() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger trg_touch_balance before update on credit_balances
for each row execute function fn_touch_balance();

create or replace function fn_ledger_immutable() returns trigger
language plpgsql as $$
begin
  raise exception 'credit_ledger é append-only';
end $$;

create trigger trg_ledger_immutable before update or delete on credit_ledger
for each row execute function fn_ledger_immutable();

create or replace function fn_job_transition() returns trigger
language plpgsql as $$
declare allowed text[];
begin
  if new.status = old.status then return new; end if;

  allowed := case old.status
    when 'created' then array['analyzing', 'cancelled', 'failed']
    when 'analyzing' then array['storyboard_ready', 'failed', 'cancelled']
    when 'storyboard_ready' then array['rendering', 'cancelled', 'expired']
    when 'rendering' then array['assembling', 'failed', 'cancelled']
    when 'assembling' then array['done', 'failed']
    else array[]::text[]
  end;

  if not (new.status::text = any(allowed)) then
    raise exception 'transição inválida % -> %', old.status, new.status;
  end if;

  if new.status in ('done', 'failed', 'cancelled', 'expired') then
    new.finished_at := now();
  end if;
  return new;
end $$;

create trigger trg_job_transition before update of status on jobs
for each row execute function fn_job_transition();

create or replace function fn_reserve(
  p_user uuid, p_job uuid, p_credits int, p_key text
) returns int
language plpgsql security definer set search_path = public as $$
declare v_b int; v_h int;
begin
  if p_credits <= 0 then raise exception 'INVALID_AMOUNT'; end if;

  if exists (select 1 from credit_ledger where idempotency_key = p_key) then
    return (select balance from credit_balances where user_id = p_user);
  end if;

  select balance, held into v_b, v_h
  from credit_balances where user_id = p_user for update;

  if v_b is null then raise exception 'NO_BALANCE'; end if;
  if v_b < p_credits then raise exception 'INSUFFICIENT_CREDITS'; end if;

  update credit_balances
  set balance = balance - p_credits,
      held = held + p_credits
  where user_id = p_user
  returning balance into v_b;

  insert into credit_ledger (user_id, delta, kind, job_id, balance_after, idempotency_key, meta)
  values (p_user, -p_credits, 'debit_reserve', p_job, v_b, p_key,
    jsonb_build_object('credits', p_credits));

  update jobs set reserved_credits = reserved_credits + p_credits where id = p_job;
  return v_b;
end $$;

create or replace function fn_settle(p_user uuid, p_job uuid, p_credits int)
returns void
language plpgsql security definer set search_path = public as $$
declare v_b int;
begin
  update credit_balances
  set held = greatest(held - p_credits, 0)
  where user_id = p_user
  returning balance into v_b;

  insert into credit_ledger (user_id, delta, kind, job_id, balance_after, meta)
  values (p_user, 0, 'settle', p_job, coalesce(v_b, 0),
    jsonb_build_object('credits', p_credits));

  update jobs set settled_credits = settled_credits + p_credits where id = p_job;
end $$;

create or replace function fn_release(
  p_user uuid, p_job uuid, p_credits int, p_key text, p_reason text
) returns void
language plpgsql security definer set search_path = public as $$
declare v_b int;
begin
  if p_credits <= 0 then return; end if;
  if exists (select 1 from credit_ledger where idempotency_key = p_key) then return; end if;

  update credit_balances
  set held = greatest(held - p_credits, 0),
      balance = balance + p_credits
  where user_id = p_user
  returning balance into v_b;

  insert into credit_ledger (user_id, delta, kind, job_id, balance_after, idempotency_key, meta, actor)
  values (p_user, p_credits, 'release', p_job, coalesce(v_b, 0), p_key,
    jsonb_build_object('reason', p_reason, 'credits', p_credits), 'system');

  update jobs set reserved_credits = greatest(reserved_credits - p_credits, 0) where id = p_job;
end $$;

create or replace function fn_grant(
  p_user uuid, p_credits int, p_kind ledger_kind, p_key text,
  p_actor text, p_meta jsonb default '{}'::jsonb
) returns int
language plpgsql security definer set search_path = public as $$
declare v_b int;
begin
  if p_credits <= 0 then raise exception 'INVALID_AMOUNT'; end if;
  if exists (select 1 from credit_ledger where idempotency_key = p_key) then
    return (select balance from credit_balances where user_id = p_user);
  end if;

  insert into credit_balances (user_id, balance)
  values (p_user, 0) on conflict (user_id) do nothing;

  update credit_balances
  set balance = balance + p_credits,
      lifetime_purchased = lifetime_purchased
        + case when p_kind = 'purchase' then p_credits else 0 end
  where user_id = p_user
  returning balance into v_b;

  insert into credit_ledger (user_id, delta, kind, balance_after, idempotency_key, meta, actor)
  values (p_user, p_credits, p_kind, v_b, p_key, p_meta, p_actor);

  return v_b;
end $$;

create or replace function fn_next_provider(
  p_cap capability, p_tier tier, p_profile quality_profile, p_skip text[] default '{}'
) returns text
language sql stable as $$
  select rp.provider_id
  from routing_policy rp
  join provider_catalog pc on pc.id = rp.provider_id
  join provider_health ph on ph.provider_id = pc.id
  where rp.capability = p_cap
    and rp.tier = p_tier
    and pc.active
    and ph.state <> 'open'
    and pc.id <> all(p_skip)
    and (p_profile = 'final' or pc.quality_rank >= 3)
  order by rp.rank
  limit 1
$$;

revoke all on function fn_reserve, fn_settle, fn_release, fn_grant from public;
do $$ begin
  create role service_role nologin;
exception when duplicate_object then null;
end $$;
grant execute on function fn_reserve, fn_settle, fn_release, fn_grant to service_role;

alter table profiles enable row level security;
alter table credit_balances enable row level security;
alter table credit_ledger enable row level security;
alter table jobs enable row level security;
alter table job_frames enable row level security;
alter table assets enable row level security;
alter table subscriptions enable row level security;
alter table plans enable row level security;
alter table provider_catalog enable row level security;

create policy p_own on profiles for select using (auth.uid() = id);
create policy p_own on credit_balances for select using (auth.uid() = user_id);
create policy p_own on credit_ledger for select using (auth.uid() = user_id);
create policy p_own on jobs for select using (auth.uid() = user_id);
create policy p_own on assets for select using (auth.uid() = user_id);
create policy p_own on subscriptions for select using (auth.uid() = user_id);
create policy p_frames on job_frames for select using (
  exists (select 1 from jobs j where j.id = job_id and j.user_id = auth.uid())
);
create policy p_read on plans for select using (active);
create policy p_read on provider_catalog for select using (active);

insert into plans (id, slug, price_brl_cent, credits, validity_days, max_res, watermark, concurrency, priority)
values
  (1, 'free', 0, 20, 30, 720, true, 1, false),
  (2, 'starter', 4900, 90, 365, 1080, false, 2, false),
  (3, 'pro', 14900, 300, 365, 1080, false, 3, true),
  (4, 'studio', 39900, 850, 365, 2160, false, 5, true),
  (5, 'scale', 99900, 2300, 365, 2160, false, 10, true)
on conflict (id) do nothing;

insert into provider_catalog
  (id, capability, driver, auth_mode, cost_micro_usd, cost_unit, quality_rank,
   max_res, max_duration_s, min_tier, self_hostable, license, tos_notes)
values
  ('gemini-image-lite', 'frame_image', 'http', 'api_key', 40000, 'per_image', 3,
   1024, null, 'free', false, 'proprietária', 'Nano Banana 2 Lite'),
  ('gemini-image-2.1', 'frame_image', 'http', 'api_key', 80000, 'per_image', 4,
   2048, null, 'free', false, 'proprietária', 'fallback Nano Banana 2.1'),
  ('gemini-text', 'analysis', 'http', 'api_key', 2000, 'per_call', 3,
   null, null, 'free', false, 'proprietária', 'Gemini text/vision'),
  ('flow-omni', 'video', 'mcp', 'session_cookie', 0, 'per_second', 4,
   720, 15, 'free', false, 'proprietária', ' Flow credits, browser automation'),
  ('kling-video', 'video', 'http', 'api_key', 160000, 'per_second', 4,
   1080, 10, 'starter', false, 'proprietária', 'fallback pago')
on conflict (id) do nothing;

insert into provider_health (provider_id) values
  ('gemini-image-lite'), ('gemini-image-2.1'), ('gemini-text'),
  ('flow-omni'), ('kling-video')
on conflict (provider_id) do nothing;

insert into routing_policy (capability, tier, rank, provider_id, max_cost_micro_usd)
values
  ('frame_image', 'free', 1, 'gemini-image-lite', 100000),
  ('frame_image', 'starter', 1, 'gemini-image-lite', 100000),
  ('frame_image', 'pro', 1, 'gemini-image-lite', 100000),
  ('frame_image', 'studio', 1, 'gemini-image-lite', 100000),
  ('frame_image', 'scale', 1, 'gemini-image-lite', 100000),
  ('frame_image', 'free', 2, 'gemini-image-2.1', 200000),
  ('frame_image', 'starter', 2, 'gemini-image-2.1', 200000),
  ('frame_image', 'pro', 2, 'gemini-image-2.1', 200000),
  ('frame_image', 'studio', 2, 'gemini-image-2.1', 200000),
  ('frame_image', 'scale', 2, 'gemini-image-2.1', 200000),
  ('analysis', 'free', 1, 'gemini-text', 10000),
  ('analysis', 'starter', 1, 'gemini-text', 10000),
  ('analysis', 'pro', 1, 'gemini-text', 10000),
  ('analysis', 'studio', 1, 'gemini-text', 10000),
  ('analysis', 'scale', 1, 'gemini-text', 10000),
  ('video', 'free', 1, 'flow-omni', 0),
  ('video', 'starter', 1, 'flow-omni', 0),
  ('video', 'pro', 1, 'flow-omni', 0),
  ('video', 'studio', 1, 'flow-omni', 0),
  ('video', 'scale', 1, 'flow-omni', 0),
  ('video', 'free', 2, 'kling-video', 2000000),
  ('video', 'starter', 2, 'kling-video', 2000000),
  ('video', 'pro', 2, 'kling-video', 2000000),
  ('video', 'studio', 2, 'kling-video', 2000000),
  ('video', 'scale', 2, 'kling-video', 2000000)
on conflict (capability, tier, rank) do nothing;

insert into profiles (id, email, display_name, tier)
values ('00000000-0000-0000-0000-000000000001', 'admin@beeletronic.local', 'Admin local', 'studio')
on conflict (id) do nothing;

insert into credit_balances (user_id, balance) values
  ('00000000-0000-0000-0000-000000000001', 0)
on conflict (user_id) do nothing;

select fn_grant(
  '00000000-0000-0000-0000-000000000001',
  10000,
  'bonus',
  'seed-admin-credits',
  'migration',
  '{"reason":"local prototype"}'::jsonb
);
