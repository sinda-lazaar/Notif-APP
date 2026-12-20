-- T19: members and roles
-- A member is a Supabase Auth user who joined with an invitation code (T20).

create table public.members (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (length(trim(full_name)) between 1 and 100),
  role text not null default 'member' check (role in ('member', 'responsible')),
  created_at timestamptz not null default now()
);

comment on table public.members is 'Inceptum members using the app. Role: member or responsible.';

alter table public.members enable row level security;

-- Helpers used by the access rules. Security definer so that they can read
-- members without being blocked by the rules they are part of.
create function public.is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where id = auth.uid())
$$;

create function public.is_responsible() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.members where id = auth.uid() and role = 'responsible'
  )
$$;
