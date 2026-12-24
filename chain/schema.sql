create table if not exists public.bd_blocks (
  id bigint generated always as identity primary key,
  block_no bigint unique not null,
  prev_hash text not null,
  hash text unique not null,
  nonce bigint not null,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create table if not exists public.bd_transactions (
  id bigint generated always as identity primary key,
  block_no bigint references public.bd_blocks(block_no),
  from_addr text not null,
  to_addr text not null,
  amount numeric not null check (amount > 0),
  signature text,
  created_at timestamptz not null default now()
);
alter table public.bd_blocks enable row level security;
alter table public.bd_transactions enable row level security;
