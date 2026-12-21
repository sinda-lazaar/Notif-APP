-- T25: a sender sees their sent alerts and the confirmations of those alerts
-- Second reviewer: Role B.

-- True when the logged-in user sent this alert.
-- Security definer for the same reason as is_alert_recipient (T24).
create function public.is_alert_sender(p_alert_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.alerts
    where id = p_alert_id and sender_id = auth.uid()
  )
$$;

-- Alerts: a sender reads the alerts they sent. Alerts sent by someone else
-- stay hidden, unless the T24 rule applies (they are a recipient).
create policy "sender reads own sent alerts" on public.alerts
  for select to authenticated
  using (sender_id = auth.uid());

-- Confirmations: a sender reads the rows of their own alerts.
-- Read only: there is no update rule for senders, so a sender cannot change
-- a member's answer (the T24 update rule allows only the member themselves).
create policy "sender reads confirmations of own alerts" on public.confirmations
  for select to authenticated
  using (public.is_alert_sender(alert_id));
