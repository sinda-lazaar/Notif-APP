-- T30: reminders (not confirmed, confirmed, limit reached, no double send)
begin;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000401', 's@test.local'),
  ('00000000-0000-0000-0000-000000000402', 'late@test.local'),
  ('00000000-0000-0000-0000-000000000403', 'quick@test.local'),
  ('00000000-0000-0000-0000-000000000404', 'maxed@test.local'),
  ('00000000-0000-0000-0000-000000000405', 'fresh@test.local');
insert into public.members (id, full_name, role) values
  ('00000000-0000-0000-0000-000000000401', 'S', 'responsible'),
  ('00000000-0000-0000-0000-000000000402', 'Late', 'member'),
  ('00000000-0000-0000-0000-000000000403', 'Quick', 'member'),
  ('00000000-0000-0000-0000-000000000404', 'Maxed', 'member'),
  ('00000000-0000-0000-0000-000000000405', 'Fresh', 'member');
insert into public.device_tokens (token, member_id) values
  ('late-phone-000000000', '00000000-0000-0000-0000-000000000402');
insert into public.alerts (id, sender_id, type, urgency, body, reminder_limit) values
  ('00000000-0000-0000-0000-0000000a1e40', '00000000-0000-0000-0000-000000000401', 'task', 'urgent', 'Go', 2);

insert into public.confirmations (alert_id, member_id, status, reminders_sent, last_sent_at) values
  ('00000000-0000-0000-0000-0000000a1e40', '00000000-0000-0000-0000-000000000402', 'not_confirmed', 0, now() - interval '5 minutes'),
  ('00000000-0000-0000-0000-0000000a1e40', '00000000-0000-0000-0000-000000000403', 'yes',           0, now() - interval '5 minutes'),
  ('00000000-0000-0000-0000-0000000a1e40', '00000000-0000-0000-0000-000000000404', 'not_confirmed', 2, now() - interval '5 minutes'),
  ('00000000-0000-0000-0000-0000000a1e40', '00000000-0000-0000-0000-000000000405', 'not_confirmed', 0, now() - interval '10 seconds');

set local role service_role;
create temp table run1 as select * from public.claim_due_reminders();

select tests.check(
  (select count(*) from run1) = 1
  and (select member_id from run1) = '00000000-0000-0000-0000-000000000402',
  'only the recipient who has not confirmed, under the limit, and waited long enough is picked');
select tests.check((select reminder_count from run1) = 1 and (select token from run1) = 'late-phone-000000000',
  'the reminder count goes up by 1 and the token comes back');
select tests.check((select type = 'task' and urgency = 'urgent' and body = 'Go' and sender_name = 'S' from run1),
  'the alert and its sender come with the reminder');
select tests.check(
  (select reminders_sent from public.confirmations where member_id = '00000000-0000-0000-0000-000000000403') = 0,
  'a recipient who confirmed gets no reminder');
select tests.check(
  (select reminders_sent from public.confirmations where member_id = '00000000-0000-0000-0000-000000000404') = 2,
  'the reminder limit is never passed');

select tests.check((select count(*) from public.claim_due_reminders()) = 0,
  'running it twice in a row sends nothing the second time');

-- One minute later the late member is reminded again, then the limit stops it.
reset role;
update public.confirmations set last_sent_at = now() - interval '2 minutes'
  where member_id = '00000000-0000-0000-0000-000000000402';
set local role service_role;
select tests.check((select reminder_count from public.claim_due_reminders()) = 2,
  'second reminder after the interval');
reset role;
update public.confirmations set last_sent_at = now() - interval '2 minutes'
  where member_id = '00000000-0000-0000-0000-000000000402';
set local role service_role;
select tests.check((select count(*) from public.claim_due_reminders()) = 0,
  'no third reminder when the limit is 2');

reset role;
set local role authenticated;
select tests.expect_error($$select * from public.claim_due_reminders()$$,
  'permission denied', 'the app cannot trigger reminders');

reset role;
rollback;
