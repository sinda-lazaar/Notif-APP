-- T31: tell the sender when a recipient reached the reminder limit
-- A recipient "reached the limit" when all reminders were sent, one more
-- interval went by, and they still have not answered. limit_reached_at is set
-- once, so the sender is told once per recipient, and the tracking screen
-- (T44) can show it.

create function public.claim_limit_reached(p_min_interval interval default interval '1 minute')
returns table (
  alert_id uuid,
  recipient_id uuid,
  recipient_name text,
  sender_id uuid,
  sender_token text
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
  select cl.alert_id, cl.member_id, m.full_name, a.sender_id, d.token
  from claimed cl
  join public.alerts a on a.id = cl.alert_id
  join public.members m on m.id = cl.member_id
  left join public.device_tokens d on d.member_id = a.sender_id
$$;

revoke execute on function public.claim_limit_reached(interval) from public, anon, authenticated;
grant execute on function public.claim_limit_reached(interval) to service_role;
