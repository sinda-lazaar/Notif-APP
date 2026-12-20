-- T22: confirmations table
begin;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000d1', 'd1@test.local'),
  ('00000000-0000-0000-0000-0000000000d2', 'd2@test.local');
insert into public.members (id, full_name) values
  ('00000000-0000-0000-0000-0000000000d1', 'Sender'),
  ('00000000-0000-0000-0000-0000000000d2', 'Recipient');
insert into public.alerts (id, sender_id, type, urgency, body) values
  ('00000000-0000-0000-0000-00000000a1e1', '00000000-0000-0000-0000-0000000000d1', 'task', 'normal', 'Do it');
insert into public.confirmations (alert_id, member_id) values
  ('00000000-0000-0000-0000-00000000a1e1', '00000000-0000-0000-0000-0000000000d2');

select tests.check(
  (select status = 'not_confirmed' and reminders_sent = 0 and confirmed_at is null
   from public.confirmations),
  'a new row starts as not confirmed, with no reminder');

select tests.expect_error(
  $$insert into public.confirmations (alert_id, member_id)
    values ('00000000-0000-0000-0000-00000000a1e1', '00000000-0000-0000-0000-0000000000d2')$$,
  'duplicate key', 'only one row per alert and recipient');

select tests.expect_error(
  $$update public.confirmations set status = 'refused'$$,
  'refusal_needs_reason', 'a refusal without a reason is refused');
select tests.expect_error(
  $$update public.confirmations set status = 'refused', refusal_reason = '  '$$,
  'refusal_needs_reason', 'a refusal with a blank reason is refused');
select tests.expect_error(
  $$update public.confirmations set status = 'maybe'$$,
  'check constraint', 'an unknown status is refused');

update public.confirmations set status = 'refused', refusal_reason = 'I am travelling';
select tests.check(
  (select confirmed_at is not null and refusal_reason = 'I am travelling' from public.confirmations),
  'a refusal with a reason is saved with its time');

update public.confirmations set status = 'done';
select tests.check(
  (select refusal_reason is null from public.confirmations),
  'changing a refusal to another answer clears the reason');

select tests.expect_error(
  $$update public.confirmations set status = 'not_confirmed'$$,
  'cannot_unconfirm', 'an answer cannot go back to not confirmed');

select tests.check(
  exists (select 1 from pg_publication_tables
          where pubname = 'supabase_realtime' and tablename = 'confirmations'),
  'live updates are on for confirmations');
select tests.check(
  (select relrowsecurity from pg_class where oid = 'public.confirmations'::regclass),
  'row-level security is on for confirmations');

rollback;
