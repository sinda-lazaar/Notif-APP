-- T28: start_alert_delivery
begin;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000301', 'sender@test.local'),
  ('00000000-0000-0000-0000-000000000302', 'r1@test.local'),
  ('00000000-0000-0000-0000-000000000303', 'r2@test.local');
insert into public.members (id, full_name, role) values
  ('00000000-0000-0000-0000-000000000301', 'Sender', 'responsible'),
  ('00000000-0000-0000-0000-000000000302', 'R1', 'member'),
  ('00000000-0000-0000-0000-000000000303', 'R2', 'member');
insert into public.device_tokens (token, member_id) values
  ('r1-phone-a-0000000', '00000000-0000-0000-0000-000000000302'),
  ('r1-phone-b-0000000', '00000000-0000-0000-0000-000000000302');
insert into public.alerts (id, sender_id, type, urgency, body) values
  ('00000000-0000-0000-0000-0000000a1e30', '00000000-0000-0000-0000-000000000301', 'meeting', 'urgent', 'Now');

set local role authenticated;
select tests.expect_error(
  $$select * from public.start_alert_delivery('00000000-0000-0000-0000-0000000a1e30',
    array['00000000-0000-0000-0000-000000000302']::uuid[], '00000000-0000-0000-0000-000000000301')$$,
  'permission denied', 'the app cannot call the delivery function directly');
reset role;

set local role service_role;
select tests.expect_error(
  $$select * from public.start_alert_delivery('00000000-0000-0000-0000-0000000a1e30',
    array['00000000-0000-0000-0000-000000000302']::uuid[], '00000000-0000-0000-0000-000000000302')$$,
  'not_the_sender', 'only the sender of the alert can deliver it');
select tests.expect_error(
  $$select * from public.start_alert_delivery('00000000-0000-0000-0000-0000000a1e30',
    array['00000000-0000-0000-0000-000000000999']::uuid[], '00000000-0000-0000-0000-000000000301')$$,
  'unknown_recipient', 'a recipient must be a member');
select tests.expect_error(
  $$select * from public.start_alert_delivery('00000000-0000-0000-0000-0000000a1e30',
    array[]::uuid[], '00000000-0000-0000-0000-000000000301')$$,
  'no_recipients', 'an alert needs at least one recipient');

create temp table result as
  select * from public.start_alert_delivery('00000000-0000-0000-0000-0000000a1e30',
    array['00000000-0000-0000-0000-000000000302', '00000000-0000-0000-0000-000000000303',
          '00000000-0000-0000-0000-000000000302']::uuid[],
    '00000000-0000-0000-0000-000000000301');

select tests.check((select count(*) from public.confirmations) = 2,
  'one confirmation row per recipient, even if listed twice');
select tests.check((select count(*) from result where token is not null) = 2,
  'every token of a recipient is returned');
select tests.check(
  (select count(*) from result
   where member_id = '00000000-0000-0000-0000-000000000303' and token is null) = 1,
  'a recipient without a token is returned with no token, so it can be logged');
select tests.check(
  (select bool_and(last_sent_at is not null) from public.confirmations),
  'the time of the first push is recorded');

select count(*) from public.start_alert_delivery('00000000-0000-0000-0000-0000000a1e30',
    array['00000000-0000-0000-0000-000000000302']::uuid[], '00000000-0000-0000-0000-000000000301');
select tests.check((select count(*) from public.confirmations) = 2,
  'calling it again creates no new row');

reset role;
update public.confirmations set status = 'yes' where member_id = '00000000-0000-0000-0000-000000000302';
set local role service_role;
select tests.check(
  (select array_agg(member_id) from public.start_alert_delivery('00000000-0000-0000-0000-0000000a1e30',
     array['00000000-0000-0000-0000-000000000302', '00000000-0000-0000-0000-000000000303']::uuid[],
     '00000000-0000-0000-0000-000000000301'))
  = array['00000000-0000-0000-0000-000000000303']::uuid[],
  'sending again skips a recipient who already answered');

reset role;
rollback;
