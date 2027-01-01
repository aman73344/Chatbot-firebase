create table if not exists public.profiles (
  id text primary key,
  email text not null,
  name text,
  role text not null default 'user' check (role in ('user', 'admin', 'superadmin')),
  status text not null default 'active',
  created_at timestamptz not null default now()
);

create table if not exists public.chats (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null references public.profiles (id) on delete cascade,
  owner_email text,
  title text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists chats_owner_updated_idx
  on public.chats (owner_id, updated_at desc);
create index if not exists messages_chat_created_idx
  on public.messages (chat_id, created_at);

alter table public.profiles enable row level security;
alter table public.chats enable row level security;
alter table public.messages enable row level security;
