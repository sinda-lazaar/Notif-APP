-- Same functions as 20261220001000 and 20261220001100, but they also return the
-- alert. send-reminders read it in a second query: when that one failed, the
-- reminders were already counted and never sent.
-- Dropped first: the columns a function returns cannot be changed.

drop function public.claim_due_reminders(interval);
create function public.claim_due_reminders(p_min_interval interval default interval '1 minute')
returns table (
  alert_id uuid,
  member_id uuid,
  reminder_count int,
  token text,
  type text,
  urgency text,
  body text,
  sender_name text
)
language sql security definer set search_path = public as $$
  with due as (
    select c.alert_id, c.member_id
    from public.confirmations c
    join public.alerts a on a.id = c.alert_id
    where c.status = 'not_confirmed'
      and c.reminders_sent < a.reminder_limit
      and c.last_sent_at is not null
      and c.last_sent_at <= now() - p_min_interval
    for update of c skip locked
  ),
  claimed as (
    update public.confirmations c
    set reminders_sent = c.reminders_sent + 1,
        last_sent_at = now()
    from due
    where c.alert_id = due.alert_id and c.member_id = due.member_id
    returning c.alert_id, c.member_id, c.reminders_sent
  )
  select cl.alert_id, cl.member_id, cl.reminders_sent, d.token,
         a.type, a.urgency, a.body, coalesce(s.full_name, '')
  from claimed cl
  join public.alerts a on a.id = cl.alert_id
  left join public.members s on s.id = a.sender_id
  left join public.device_tokens d on d.member_id = cl.member_id
$$;

revoke execute on function public.claim_due_reminders(interval) from public, anon, authenticated;
grant execute on function public.claim_due_reminders(interval) to service_role;

drop function public.claim_limit_reached(interval);
create function public.claim_limit_reached(p_min_interval interval default interval '1 minute')
returns table (
  alert_id uuid,
  recipient_id uuid,
  recipient_name text,
  sender_id uuid,
  sender_token text,
  type text,
  urgency text,
  body text
)
language sql security definer set search_path = public as $$
  with due as (
    select c.alert_id, c.member_id
    from public.confirmations c
    join public.alerts a on a.id = c.alert_id
    where c.status = 'not_confirmed'
      and c.limit_reached_at is null
      and c.reminders_sent >= a.reminder_limit
      and c.last_sent_at is not null
      and c.last_sent_at <= now() - p_min_interval
    for update of c skip locked
  ),
  claimed as (
    update public.confirmations c
    set limit_reached_at = now()
    from due
    where c.alert_id = due.alert_id and c.member_id = due.member_id
    returning c.alert_id, c.member_id
  )
  select cl.alert_id, cl.member_id, m.full_name, a.sender_id, d.token, a.type, a.urgency, a.body
  from claimed cl
  join public.alerts a on a.id = cl.alert_id
  join public.members m on m.id = cl.member_id
  left join public.device_tokens d on d.member_id = a.sender_id
$$;

revoke execute on function public.claim_limit_reached(interval) from public, anon, authenticated;
grant execute on function public.claim_limit_reached(interval) to service_role;
