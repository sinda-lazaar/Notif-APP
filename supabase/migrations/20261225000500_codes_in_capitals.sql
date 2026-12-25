-- join_with_code looks for the code in capitals, without spaces around it: a
-- code saved any other way could never be used. Refuse it when it is created.

update public.invitation_codes set code = upper(trim(code)) where code <> upper(trim(code));
alter table public.invitation_codes
  add constraint invitation_codes_capitals check (code = upper(trim(code)));
