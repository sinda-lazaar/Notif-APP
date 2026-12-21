-- T21: alerts

create table public.alerts (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null default auth.uid() references public.members (id) on delete cascade,
  type text not null check (type in ('meeting', 'task', 'message')),
  urgency text not null check (urgency in ('normal', 'important', 'urgent')),
  body text not null check (length(trim(body)) between 1 and 2000),
  reminder_limit int not null default 3 check (reminder_limit between 0 and 20),
  created_at timestamptz not null default now()
);

comment on table public.alerts is 'Alerts sent by a member to some recipients (see confirmations).';

create index alerts_sender_created_idx on public.alerts (sender_id, created_at desc);

alter table public.alerts enable row level security;

-- Alerts are never changed or deleted from the app once sent.
revoke update, delete on public.alerts from anon, authenticated;
