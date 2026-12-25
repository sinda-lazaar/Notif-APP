-- T20: invitation codes
begin;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000b1', 'resp@test.local'),
  ('00000000-0000-0000-0000-0000000000b2', 'new@test.local'),
  ('00000000-0000-0000-0000-0000000000b3', 'other@test.local'),
  ('00000000-0000-0000-0000-0000000000b4', 'late@test.local');

insert into public.members (id, full_name, role) values
  ('00000000-0000-0000-0000-0000000000b1', 'Resp', 'responsible');

insert into public.invitation_codes (code, created_by) values ('GOODCODE', '00000000-0000-0000-0000-0000000000b1');
insert into public.invitation_codes (code, created_by, expires_at)
  values ('OLDCODE1', '00000000-0000-0000-0000-0000000000b1', now() - interval '1 day');

select tests.expect_error(
  $$insert into public.invitation_codes (code, created_by) values ('lowercase1', '00000000-0000-0000-0000-0000000000b1')$$,
  'invitation_codes_capitals', 'a code that could never be used is refused');

-- A new, signed-up account (not a member yet)
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2"}', true);

select tests.expect_error($$select public.join_with_code('WRONG123', 'New')$$,
  'invalid_code', 'a wrong code is refused');
select tests.expect_error($$select public.join_with_code('OLDCODE1', 'New')$$,
  'code_expired', 'an expired code is refused');

select tests.check((public.join_with_code(' goodcode ', 'New Member')).role = 'member',
  'a valid code makes the account a member');
select tests.expect_error($$select public.join_with_code('GOODCODE', 'Again')$$,
  'already_member', 'a member cannot join twice');

select tests.check((select count(*) from public.invitation_codes) = 0,
  'a member cannot read any code');
select tests.expect_error(
  $$insert into public.invitation_codes (code) values ('MYOWNCODE')$$,
  'row-level security', 'a member cannot create a code');

-- Another account tries the used code
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b3"}', true);
select tests.expect_error($$select public.join_with_code('GOODCODE', 'Other')$$,
  'code_already_used', 'a used code is refused');

-- Not logged in
select set_config('request.jwt.claims', '{}', true);
select tests.expect_error($$select public.join_with_code('GOODCODE', 'Nobody')$$,
  'not_logged_in', 'joining needs a logged-in account');

-- The responsible
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1"}', true);
insert into public.invitation_codes default values;
select tests.check((select count(*) from public.invitation_codes) = 3,
  'a responsible reads the codes they created');
select tests.expect_error(
  $$update public.invitation_codes set used_by = null, used_at = null where code = 'GOODCODE'$$,
  'permission denied', 'nobody can reset a used code from the app');

select tests.expect_error(
  $$insert into public.invitation_codes (used_at) values (now())$$,
  'row-level security', 'a responsible cannot create a code that is already used');

-- The account that joined is deleted
reset role;
delete from auth.users where id = '00000000-0000-0000-0000-0000000000b2';
select tests.check(
  not exists (select 1 from public.members where id = '00000000-0000-0000-0000-0000000000b2'),
  'an account that joined with a code can be deleted');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b3"}', true);
select tests.expect_error($$select public.join_with_code('GOODCODE', 'Other')$$,
  'code_already_used', 'the code of a deleted account stays used');

reset role;
rollback;
