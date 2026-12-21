-- T25: a sender sees their sent alerts and the confirmations
begin;

-- s1 sends A1 to m1. s2 sends A2 to m1 and to s1.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000f1', 's1@test.local'),
  ('00000000-0000-0000-0000-0000000000f2', 's2@test.local'),
  ('00000000-0000-0000-0000-0000000000f3', 'm1@test.local');
insert into public.members (id, full_name, role) values
  ('00000000-0000-0000-0000-0000000000f1', 'S1', 'responsible'),
  ('00000000-0000-0000-0000-0000000000f2', 'S2', 'responsible'),
  ('00000000-0000-0000-0000-0000000000f3', 'M1', 'member');
insert into public.alerts (id, sender_id, type, urgency, body) values
  ('00000000-0000-0000-0000-00000000a0a1', '00000000-0000-0000-0000-0000000000f1', 'task', 'normal', 'A1'),
  ('00000000-0000-0000-0000-00000000a0a2', '00000000-0000-0000-0000-0000000000f2', 'task', 'normal', 'A2'),
  ('00000000-0000-0000-0000-00000000a0a3', '00000000-0000-0000-0000-0000000000f2', 'task', 'normal', 'A3');
insert into public.confirmations (alert_id, member_id) values
  ('00000000-0000-0000-0000-00000000a0a1', '00000000-0000-0000-0000-0000000000f3'),
  ('00000000-0000-0000-0000-00000000a0a2', '00000000-0000-0000-0000-0000000000f3'),
  ('00000000-0000-0000-0000-00000000a0a2', '00000000-0000-0000-0000-0000000000f1'),
  ('00000000-0000-0000-0000-00000000a0a3', '00000000-0000-0000-0000-0000000000f3');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1"}', true);

select tests.check(
  (select array_agg(body order by body) from public.alerts) = array['A1', 'A2'],
  'sender 1 reads the alert they sent, plus the one they received, not A3');
select tests.check(
  (select count(*) from public.confirmations
   where alert_id = '00000000-0000-0000-0000-00000000a0a1') = 1,
  'sender 1 reads the confirmations of their own alert');
select tests.check(
  (select count(*) from public.confirmations
   where alert_id = '00000000-0000-0000-0000-00000000a0a2') = 1
  and (select member_id from public.confirmations
       where alert_id = '00000000-0000-0000-0000-00000000a0a2') = '00000000-0000-0000-0000-0000000000f1',
  'on someone else''s alert, sender 1 reads only their own row');
select tests.check(
  (select count(*) from public.confirmations
   where alert_id = '00000000-0000-0000-0000-00000000a0a3') = 0,
  'sender 1 reads nothing of an alert they neither sent nor received');

update public.confirmations set status = 'done'
  where alert_id = '00000000-0000-0000-0000-00000000a0a1';
reset role;
select tests.check(
  (select status from public.confirmations
   where alert_id = '00000000-0000-0000-0000-00000000a0a1') = 'not_confirmed',
  'a sender cannot change a member''s confirmation');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1"}', true);
select tests.expect_error(
  $$update public.alerts set body = 'changed'$$,
  'permission denied', 'a sender cannot change an alert once sent');
select tests.expect_error(
  $$delete from public.alerts$$,
  'permission denied', 'a sender cannot delete an alert');

reset role;
rollback;
