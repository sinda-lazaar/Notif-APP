-- T24: a member reads only their own alerts
-- Second reviewer: Role B. Every line below must be explainable by a human.

-- True when the logged-in user is a recipient of this alert.
-- Security definer: it reads confirmations without going through the
-- confirmations rules, which would otherwise loop back to alerts.
create function public.is_alert_recipient(p_alert_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.confirmations
    where alert_id = p_alert_id and member_id = auth.uid()
  )
$$;

-- Alerts: a recipient reads the alerts sent to them.
create policy "recipient reads alerts sent to them" on public.alerts
  for select to authenticated
  using (public.is_alert_recipient(id));

-- Confirmations: a member reads only their own rows.
create policy "member reads own confirmations" on public.confirmations
  for select to authenticated
  using (member_id = auth.uid());

-- Confirmations: a member updates only their own row...
create policy "member answers own confirmation" on public.confirmations
  for update to authenticated
  using (member_id = auth.uid())
  with check (member_id = auth.uid());

-- ...and only the answer columns. Reminder bookkeeping is for the server only.
revoke insert, update, delete on public.confirmations from anon, authenticated;
grant update (status, refusal_reason) on public.confirmations to authenticated;

-- Members: a member reads the member list (names and roles), so the app can
-- show who sent an alert (T39) and the sender can pick recipients (T42).
-- No other column exists in this table.
create policy "members read the member list" on public.members
  for select to authenticated
  using (public.is_member());
