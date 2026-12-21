-- T21: alerts table
begin;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000c1', 'c1@test.local');
insert into public.members (id, full_name) values ('00000000-0000-0000-0000-0000000000c1', 'Sender');

select tests.check(
  (select relrowsecurity from pg_class where oid = 'public.alerts'::regclass),
  'row-level security is on for alerts');

insert into public.alerts (sender_id, type, urgency, body)
values ('00000000-0000-0000-0000-0000000000c1', 'meeting', 'normal', 'Meeting at 18:00');

select tests.check(
  (select reminder_limit = 3 and created_at is not null from public.alerts limit 1),
  'reminder limit and creation time are filled in');

select tests.expect_error(
  $$insert into public.alerts (sender_id, type, urgency, body)
    values ('00000000-0000-0000-0000-0000000000c1', 'party', 'normal', 'x')$$,
  'check constraint', 'an unknown alert type is refused');
select tests.expect_error(
  $$insert into public.alerts (sender_id, type, urgency, body)
    values ('00000000-0000-0000-0000-0000000000c1', 'task', 'critical', 'x')$$,
  'check constraint', 'an unknown urgency is refused');
select tests.expect_error(
  $$insert into public.alerts (sender_id, type, urgency, body)
    values ('00000000-0000-0000-0000-0000000000c1', 'task', 'normal', '   ')$$,
  'check constraint', 'an empty text is refused');
select tests.expect_error(
  $$insert into public.alerts (sender_id, type, urgency, body, reminder_limit)
    values ('00000000-0000-0000-0000-0000000000c1', 'task', 'normal', 'x', 99)$$,
  'check constraint', 'a reminder limit above 20 is refused');

rollback;
