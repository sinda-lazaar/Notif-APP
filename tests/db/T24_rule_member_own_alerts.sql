-- T24: a member reads only their own alerts
begin;

-- s1 sends to m1 only. m2 is another member.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000e0', 's1@test.local'),
  ('00000000-0000-0000-0000-0000000000e1', 'm1@test.local'),
  ('00000000-0000-0000-0000-0000000000e2', 'm2@test.local');
insert into public.members (id, full_name, role) values
  ('00000000-0000-0000-0000-0000000000e0', 'S1', 'responsible'),
  ('00000000-0000-0000-0000-0000000000e1', 'M1', 'member'),
  ('00000000-0000-0000-0000-0000000000e2', 'M2', 'member');
insert into public.alerts (id, sender_id, type, urgency, body) values
  ('00000000-0000-0000-0000-0000000a1e11', '00000000-0000-0000-0000-0000000000e0', 'task', 'normal', 'For M1'),
  ('00000000-0000-0000-0000-0000000a1e22', '00000000-0000-0000-0000-0000000000e0', 'task', 'normal', 'For M2');
insert into public.confirmations (alert_id, member_id) values
  ('00000000-0000-0000-0000-0000000a1e11', '00000000-0000-0000-0000-0000000000e1'),
  ('00000000-0000-0000-0000-0000000a1e22', '00000000-0000-0000-0000-0000000000e2');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1"}', true);

select tests.check(
  (select array_agg(body) from public.alerts) = array['For M1'],
  'member 1 reads only the alert sent to them');
select tests.check(
  (select count(*) from public.confirmations) = 1
  and (select member_id from public.confirmations) = '00000000-0000-0000-0000-0000000000e1',
  'member 1 reads only their own confirmation row');

update public.confirmations set status = 'seen';
select tests.check(
  (select status from public.confirmations) = 'seen',
  'member 1 can answer their own confirmation');

update public.confirmations set status = 'done'
  where alert_id = '00000000-0000-0000-0000-0000000a1e22';
reset role;
select tests.check(
  (select status from public.confirmations
   where alert_id = '00000000-0000-0000-0000-0000000a1e22') = 'not_confirmed',
  'member 1 cannot change member 2''s confirmation');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1"}', true);
select tests.expect_error(
  $$update public.confirmations set reminders_sent = 0$$,
  'permission denied', 'a member cannot touch the reminder count');
select tests.expect_error(
  $$update public.confirmations set member_id = '00000000-0000-0000-0000-0000000000e2'$$,
  'permission denied', 'a member cannot move a confirmation to someone else');
select tests.expect_error(
  $$insert into public.confirmations (alert_id, member_id)
    values ('00000000-0000-0000-0000-0000000a1e22', '00000000-0000-0000-0000-0000000000e1')$$,
  'permission denied', 'a member cannot add themselves as a recipient');
select tests.expect_error(
  $$delete from public.confirmations$$,
  'permission denied', 'a member cannot delete a confirmation');

select tests.check((select count(*) from public.members) = 3,
  'a member reads the member list');

-- Not logged in: nothing at all
set local role anon;
select set_config('request.jwt.claims', '{}', true);
select tests.check((select count(*) from public.members) = 0,
  'someone not logged in reads no member');
select tests.expect_error($$select * from public.alerts$$,
  'permission denied', 'someone not logged in cannot ask for alerts');

reset role;
rollback;
