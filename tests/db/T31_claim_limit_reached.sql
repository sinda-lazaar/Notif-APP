-- T31: the sender is told once per recipient
begin;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000501', 's@test.local'),
  ('00000000-0000-0000-0000-000000000502', 'silent@test.local'),
  ('00000000-0000-0000-0000-000000000503', 'pending@test.local'),
  ('00000000-0000-0000-0000-000000000504', 'answered@test.local');
insert into public.members (id, full_name, role) values
  ('00000000-0000-0000-0000-000000000501', 'Sender', 'responsible'),
  ('00000000-0000-0000-0000-000000000502', 'Silent', 'member'),
  ('00000000-0000-0000-0000-000000000503', 'Pending', 'member'),
  ('00000000-0000-0000-0000-000000000504', 'Answered', 'member');
insert into public.device_tokens (token, member_id) values
  ('sender-phone-0000000', '00000000-0000-0000-0000-000000000501');
insert into public.alerts (id, sender_id, type, urgency, body, reminder_limit) values
  ('00000000-0000-0000-0000-0000000a1e50', '00000000-0000-0000-0000-000000000501', 'task', 'urgent', 'Go', 3);
insert into public.confirmations (alert_id, member_id, status, reminders_sent, last_sent_at) values
  ('00000000-0000-0000-0000-0000000a1e50', '00000000-0000-0000-0000-000000000502', 'not_confirmed', 3, now() - interval '2 minutes'),
  ('00000000-0000-0000-0000-0000000a1e50', '00000000-0000-0000-0000-000000000503', 'not_confirmed', 2, now() - interval '2 minutes'),
  ('00000000-0000-0000-0000-0000000a1e50', '00000000-0000-0000-0000-000000000504', 'done',          3, now() - interval '2 minutes');

set local role service_role;
create temp table run1 as select * from public.claim_limit_reached();

select tests.check(
  (select count(*) from run1) = 1
  and (select recipient_name from run1) = 'Silent'
  and (select sender_token from run1) = 'sender-phone-0000000'
  and (select type = 'task' and urgency = 'urgent' and body = 'Go' from run1),
  'the sender''s phone is told about the recipient who never answered, by name');
select tests.check((select count(*) from public.claim_limit_reached()) = 0,
  'the sender is told once per recipient, not every minute');
select tests.check(
  (select limit_reached_at is not null from public.confirmations
   where member_id = '00000000-0000-0000-0000-000000000502'),
  'the tracking data shows the limit was reached');
select tests.check(
  (select count(*) from public.confirmations where limit_reached_at is not null) = 1,
  'recipients under the limit or who answered are not flagged');

reset role;
rollback;
