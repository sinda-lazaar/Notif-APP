-- T22: confirmations
-- One row per alert and recipient. Rows are created by the send function (T28).

create table public.confirmations (
  alert_id uuid not null references public.alerts (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  status text not null default 'not_confirmed'
    check (status in ('not_confirmed', 'seen', 'yes', 'no', 'done', 'refused')),
  refusal_reason text check (refusal_reason is null or length(refusal_reason) <= 500),
  confirmed_at timestamptz,
  reminders_sent int not null default 0 check (reminders_sent >= 0),
  last_sent_at timestamptz,
  limit_reached_at timestamptz,
  primary key (alert_id, member_id),
  constraint refusal_needs_reason
    check (status <> 'refused' or length(trim(coalesce(refusal_reason, ''))) > 0)
);

comment on table public.confirmations is 'Answer of each recipient to each alert, plus reminder bookkeeping.';

create index confirmations_member_idx on public.confirmations (member_id);
create index confirmations_pending_idx on public.confirmations (last_sent_at)
  where status = 'not_confirmed';

alter table public.confirmations enable row level security;

-- The database fills in the answer time, clears a reason that no longer
-- applies, and refuses going back to "not confirmed".
create function public.confirmations_before_update() returns trigger
language plpgsql as $$
begin
  if new.status is distinct from old.status then
    if new.status = 'not_confirmed' then
      raise exception 'cannot_unconfirm' using errcode = 'P0001';
    end if;
    new.confirmed_at := now();
  end if;
  if new.status <> 'refused' then
    new.refusal_reason := null;
  end if;
  return new;
end $$;

create trigger confirmations_before_update
  before update on public.confirmations
  for each row execute function public.confirmations_before_update();

-- Live updates for the alert list (T39) and the tracking screen (T44).
alter publication supabase_realtime add table public.confirmations;
