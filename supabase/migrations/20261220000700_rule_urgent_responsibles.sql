-- T26: only responsibles can create urgent alerts
-- Second reviewer: Role B. The database refuses it even if the app is bypassed.

-- Alerts: a member creates alerts only in their own name. Urgent alerts only
-- if they are a responsible.
create policy "member creates alerts, urgent only for responsibles" on public.alerts
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and public.is_member()
    and (urgency <> 'urgent' or public.is_responsible())
  );

-- Members: nobody becomes a member or changes a role from the app.
-- Joining goes only through join_with_code (T20).
revoke insert, update, delete on public.members from anon, authenticated;

-- A member may change their own name, and nothing else.
grant update (full_name) on public.members to authenticated;
create policy "member changes own name" on public.members
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());
