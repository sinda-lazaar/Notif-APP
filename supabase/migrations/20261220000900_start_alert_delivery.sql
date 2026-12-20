-- T28: database part of "send an alert to its recipients"
-- Called only by the send-alert Edge Function, with the service key.

create function public.start_alert_delivery(
  p_alert_id uuid,
  p_recipient_ids uuid[],
  p_caller uuid
)
returns table (member_id uuid, token text)
language plpgsql security definer set search_path = public as $$
declare
  v_alert public.alerts;
begin
  select * into v_alert from public.alerts where id = p_alert_id;
  if not found then
    raise exception 'alert_not_found' using errcode = 'P0001';
  end if;
  if v_alert.sender_id is distinct from p_caller then
    raise exception 'not_the_sender' using errcode = '42501';
  end if;
  if coalesce(array_length(p_recipient_ids, 1), 0) = 0 then
    raise exception 'no_recipients' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from unnest(p_recipient_ids) as r(id)
    where not exists (select 1 from public.members m where m.id = r.id)
  ) then
    raise exception 'unknown_recipient' using errcode = 'P0001';
  end if;

  -- One row per recipient. Calling twice for the same alert adds nothing.
  insert into public.confirmations (alert_id, member_id, last_sent_at)
  select p_alert_id, r.id, now()
  from (select distinct unnest(p_recipient_ids) as id) r
  on conflict do nothing;

  -- Every recipient, with each of their tokens. A recipient without a token
  -- comes back with token = null, so the function can log it.
  return query
    select c.member_id, d.token
    from public.confirmations c
    left join public.device_tokens d on d.member_id = c.member_id
    where c.alert_id = p_alert_id;
end $$;

revoke execute on function public.start_alert_delivery(uuid, uuid[], uuid) from public, anon, authenticated;
grant execute on function public.start_alert_delivery(uuid, uuid[], uuid) to service_role;
