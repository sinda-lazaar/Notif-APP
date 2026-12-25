-- T42: create_alert saves the alert and its recipients together
begin;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000601', 'resp@test.local'),
  ('00000000-0000-0000-0000-000000000602', 'member@test.local'),
  ('00000000-0000-0000-0000-000000000603', 'outsider@test.local');
insert into public.members (id, full_name, role) values
  ('00000000-0000-0000-0000-000000000601', 'Resp', 'responsible'),
  ('00000000-0000-0000-0000-000000000602', 'Member', 'member');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000601"}', true);

select tests.check(public.create_alert('task', 'urgent', ' Go ',
  array['00000000-0000-0000-0000-000000000602', '00000000-0000-0000-0000-000000000602']::uuid[]) is not null,
  'a responsible creates an urgent alert');
select tests.check(
  (select count(*) = 1 and bool_and(c.last_sent_at is not null and a.body = 'Go'
     and a.sender_id = '00000000-0000-0000-0000-000000000601')
   from public.alerts a join public.confirmations c on c.alert_id = a.id),
  'the alert has its sender and one row per recipient, ready for reminders');

select tests.expect_error($$select public.create_alert('task', 'normal', 'x', array[]::uuid[])$$,
  'no_recipients', 'an alert without recipients is refused');
select tests.expect_error(
  $$select public.create_alert('task', 'normal', 'x', array['00000000-0000-0000-0000-000000000999']::uuid[])$$,
  'foreign key', 'an unknown recipient is refused');
select tests.check((select count(*) from public.alerts) = 1, 'a refused alert is not saved');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000602"}', true);
select tests.expect_error(
  $$select public.create_alert('task', 'urgent', 'x', array['00000000-0000-0000-0000-000000000601']::uuid[])$$,
  'urgent_not_allowed', 'a member cannot create an urgent alert');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000603"}', true);
select tests.expect_error(
  $$select public.create_alert('task', 'normal', 'x', array['00000000-0000-0000-0000-000000000602']::uuid[])$$,
  'not_a_member', 'an account that has not joined cannot send');

reset role;
set local role anon;
select tests.expect_error($$select public.create_alert('task', 'normal', 'x', array[]::uuid[])$$,
  'permission denied', 'nobody sends without logging in');
select tests.check((select count(*) from public.members) = 0,
  'the keep-alive ping may read members but sees no row');

-- The sender leaves
reset role;
delete from auth.users where id = '00000000-0000-0000-0000-000000000601';
select tests.check(
  (select count(*) from public.alerts where sender_id is null) = 1
  and (select count(*) from public.confirmations) = 1,
  'the alerts and answers of a deleted sender stay');

rollback;
