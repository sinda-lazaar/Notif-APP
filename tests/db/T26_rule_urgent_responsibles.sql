-- T26: only responsibles can create urgent alerts
begin;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000101', 'resp@test.local'),
  ('00000000-0000-0000-0000-000000000102', 'mem@test.local'),
  ('00000000-0000-0000-0000-000000000103', 'outsider@test.local');
insert into public.members (id, full_name, role) values
  ('00000000-0000-0000-0000-000000000101', 'Resp', 'responsible'),
  ('00000000-0000-0000-0000-000000000102', 'Mem', 'member');

set local role authenticated;

-- Responsible
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000101"}', true);
insert into public.alerts (type, urgency, body) values ('message', 'urgent', 'Come now');
select tests.check(
  (select count(*) from public.alerts where urgency = 'urgent') = 1,
  'a responsible can create an urgent alert');

-- Member
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000102"}', true);
select tests.expect_error(
  $$insert into public.alerts (type, urgency, body) values ('message', 'urgent', 'Hack')$$,
  'row-level security', 'a member cannot create an urgent alert');
select tests.expect_error(
  $$insert into public.alerts (sender_id, type, urgency, body)
    values ('00000000-0000-0000-0000-000000000101', 'message', 'urgent', 'As resp')$$,
  'row-level security', 'a member cannot send in a responsible''s name');
insert into public.alerts (type, urgency, body) values ('task', 'important', 'Allowed');
select tests.check(true, 'a member can create a non-urgent alert (see open question 1 in the data contract)');

select tests.expect_error(
  $$update public.members set role = 'responsible' where id = auth.uid()$$,
  'permission denied', 'a member cannot change their own role');
select tests.expect_error(
  $$insert into public.members (id, full_name, role) values (auth.uid(), 'x', 'responsible')$$,
  'permission denied', 'nobody becomes a member without a code');
update public.members set full_name = 'Mem Renamed' where id = auth.uid();
update public.members set full_name = 'Not me' where id = '00000000-0000-0000-0000-000000000101';
reset role;
select tests.check(
  (select full_name from public.members where id = '00000000-0000-0000-0000-000000000102') = 'Mem Renamed'
  and (select full_name from public.members where id = '00000000-0000-0000-0000-000000000101') = 'Resp',
  'a member can rename only themselves');

-- Signed-up account that is not a member
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000103"}', true);
select tests.expect_error(
  $$insert into public.alerts (type, urgency, body) values ('task', 'normal', 'Spam')$$,
  'row-level security', 'an account that is not a member cannot send');

reset role;
rollback;
