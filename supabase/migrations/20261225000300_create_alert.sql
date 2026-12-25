-- The app saved the alert first and its recipients later, through send-alert.
-- A network cut in between left an alert that reached nobody. This saves both
-- together; if the push then fails, the reminders still reach the recipients.
-- Security definer: the app cannot insert confirmations itself, so the rule of
-- T26 (only responsibles send urgent alerts) is checked here again.

create function public.create_alert(
  p_type text,
  p_urgency text,
  p_body text,
  p_recipient_ids uuid[]
)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
begin
  if not public.is_member() then
    raise exception 'not_a_member' using errcode = '42501';
  end if;
  if p_urgency = 'urgent' and not public.is_responsible() then
    raise exception 'urgent_not_allowed' using errcode = '42501';
  end if;
  if coalesce(array_length(p_recipient_ids, 1), 0) = 0 then
    raise exception 'no_recipients' using errcode = 'P0001';
  end if;

  insert into public.alerts (sender_id, type, urgency, body)
  values (auth.uid(), p_type, p_urgency, trim(p_body))
  returning id into v_id;

  -- An unknown recipient breaks the foreign key: then nothing is saved.
  insert into public.confirmations (alert_id, member_id, last_sent_at)
  select distinct v_id, r.id, now() from unnest(p_recipient_ids) as r(id);

  return v_id;
end $$;

revoke execute on function public.create_alert(text, text, text, uuid[]) from public, anon;
grant execute on function public.create_alert(text, text, text, uuid[]) to authenticated;
