-- Inquiry table for HSM Sensor.
--
-- Run as the database owner in the Supabase SQL editor. Only service_role
-- gets data access through PostgREST; keep RLS enabled with no public policies.

BEGIN;

create table if not exists public.inquiries (
  id           uuid primary key,
  created_at   timestamptz not null default now(),
  name         text        not null check (char_length(name) between 1 and 80),
  company      text        not null check (char_length(company) between 1 and 120),
  email        text        not null check (char_length(email) between 3 and 160),
  country      text        not null default '',
  phone        text        not null default '',
  intent       text        not null check (intent in ('quote','custom','datasheet','support','other')),
  model        text        not null default '',
  category     text        not null default '',
  quantity     text        not null default '',
  message      text        not null check (char_length(message) between 1 and 4000),
  source_ip    text        not null default '',
  user_agent   text        not null default '',
  status       text        not null default 'new'
                           check (status in ('new','replied','quoted','closed','spam'))
);

-- The admin list reads newest-first.
create index if not exists inquiries_created_at_idx
  on public.inquiries (created_at desc);

-- Status filtering and the unread count.
create index if not exists inquiries_status_idx
  on public.inquiries (status, created_at desc);

alter table public.inquiries enable row level security;

revoke all on table public.inquiries from public, anon, authenticated, service_role;
grant select, insert on table public.inquiries to service_role;
grant update (status) on table public.inquiries to service_role;

comment on table public.inquiries is
  'Inbound RFQ and contact submissions from the public site.';

COMMIT;
