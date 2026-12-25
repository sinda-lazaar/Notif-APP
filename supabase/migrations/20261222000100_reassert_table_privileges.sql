-- Re-applies the table privileges of migrations 0200, 0300, 0500, 0700 and 0800.
-- On the development project they had been widened back to Supabase's defaults,
-- so a member could make themselves responsible (members.role) and edit their
-- own reminder bookkeeping (confirmations.*). Found by tests/access-rules (T27).
-- Same statements as the original migrations: safe to run again.

revoke update, delete on public.invitation_codes from anon, authenticated;

revoke update, delete on public.alerts from anon, authenticated;

revoke insert, update, delete on public.confirmations from anon, authenticated;
grant update (status, refusal_reason) on public.confirmations to authenticated;

revoke insert, update, delete on public.members from anon, authenticated;
grant update (full_name) on public.members to authenticated;

revoke all on public.device_tokens from anon;
