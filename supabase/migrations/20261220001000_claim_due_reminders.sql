-- T30: reminders, database part
-- Picks the recipients who still have not answered, adds 1 to their reminder
-- count and returns them, all in one statement. Because last_sent_at moves to
-- now(), running it twice in a row returns nothing the second time, so the
-- same reminder is never sent twice. SKIP LOCKED keeps two runs at the same
-- moment from taking the same rows.

create function public.claim_due_reminders(p_min_interval interval default interval '1 minute')
returns table (
  alert_id uuid,
  member_id uuid,
  reminder_count int,
  token text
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
  select cl.alert_id, cl.member_id, cl.reminders_sent, d.token
  from claimed cl
  left join public.device_tokens d on d.member_id = cl.member_id
$$;

revoke execute on function public.claim_due_reminders(interval) from public, anon, authenticated;
grant execute on function public.claim_due_reminders(interval) to service_role;
