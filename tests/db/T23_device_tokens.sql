-- T23: device tokens
begin;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000201', 'p1@test.local'),
  ('00000000-0000-0000-0000-000000000202', 'p2@test.local');
insert into public.members (id, full_name) values
  ('00000000-0000-0000-0000-000000000201', 'P1'),
  ('00000000-0000-0000-0000-000000000202', 'P2');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000201"}', true);
select public.save_device_token('token-of-phone-one-1234');
insert into public.device_tokens (token) values ('second-phone-of-p1-5678');
select tests.check((select count(*) from public.device_tokens) = 2,
  'a member adds and reads their own tokens');

select public.save_device_token('token-of-phone-one-1234');
select tests.check((select count(*) from public.device_tokens) = 2,
  'saving the same token again updates it, no duplicate');

select tests.expect_error(
  $$insert into public.device_tokens (token, member_id)
    values ('forged-token-for-p2-000', '00000000-0000-0000-0000-000000000202')$$,
  'row-level security', 'a member cannot add a token for someone else');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000202"}', true);
select tests.check((select count(*) from public.device_tokens) = 0,
  'a member cannot read other members'' tokens');
update public.device_tokens set member_id = auth.uid();
delete from public.device_tokens;
reset role;
select tests.check(
  (select count(*) from public.device_tokens where member_id = '00000000-0000-0000-0000-000000000201') = 2,
  'a member cannot change or delete other members'' tokens');

-- The phone of P1 is now used by P2 (P1 logged out without network)
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000202"}', true);
select public.save_device_token('token-of-phone-one-1234');
reset role;
select tests.check(
  (select member_id from public.device_tokens where token = 'token-of-phone-one-1234')
    = '00000000-0000-0000-0000-000000000202',
  'a phone that changes owner moves to the new member');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000202"}', true);
delete from public.device_tokens where token = 'token-of-phone-one-1234';
select tests.check((select count(*) from public.device_tokens) = 0,
  'a member removes their own token (logout)');

reset role;
rollback;
