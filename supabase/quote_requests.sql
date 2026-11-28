-- Run once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- The website writes with the service-role key from the server only. RLS is on with no policies,
-- so the public anon key can never read or write this table.

create table if not exists public.quote_requests (
  id              uuid primary key default gen_random_uuid(),
  reference       text not null unique,
  created_at      timestamptz not null default now(),

  name            text not null,
  company         text,
  email           text not null,
  phone           text not null,
  whatsapp_ok     boolean not null default false,
  gstin           text,

  city            text not null,
  pin             text not null,
  required_by     date,
  order_type      text not null check (order_type in ('one_off', 'repeat')),

  items           jsonb not null,
  message         text,

  artwork_path    text,
  artwork_name    text,
  artwork_size    integer,

  emailed_at      timestamptz,
  status          text not null default 'new',
  user_agent      text
);

create index if not exists quote_requests_created_at_idx on public.quote_requests (created_at desc);

alter table public.quote_requests enable row level security;

-- Private bucket for uploaded artwork.
insert into storage.buckets (id, name, public, file_size_limit)
values ('quote-artwork', 'quote-artwork', false, 20971520)
on conflict (id) do nothing;
