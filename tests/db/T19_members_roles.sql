-- T19: members table
begin;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'a1@test.local');

select tests.check(
  (select relrowsecurity from pg_class where oid = 'public.members'::regclass),
  'row-level security is on for members');

insert into public.members (id, full_name) values
  ('00000000-0000-0000-0000-0000000000a1', 'Member One');

select tests.check(
  (select role from public.members where id = '00000000-0000-0000-0000-0000000000a1') = 'member',
  'default role is member');

select tests.expect_error(
  $$update public.members set role = 'admin' where id = '00000000-0000-0000-0000-0000000000a1'$$,
  'check constraint', 'a role outside member/responsible is refused');

select tests.expect_error(
  $$insert into public.members (id, full_name) values (gen_random_uuid(), 'No auth user')$$,
  'foreign key', 'a member must be a Supabase Auth user');

rollback;
