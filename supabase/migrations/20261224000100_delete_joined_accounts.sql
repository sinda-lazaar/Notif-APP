-- An account that joined with a code could not be deleted: "on delete set null"
-- empties used_by, but the old check wanted used_by and used_at empty together.
-- used_at now says whether a code was used, so the code of a deleted account
-- stays used.

alter table public.invitation_codes drop constraint invitation_codes_check;
alter table public.invitation_codes
  add constraint invitation_codes_check check (used_by is null or used_at is not null);

-- A responsible can only create unused codes (used_at now matters too).
drop policy "responsible creates codes" on public.invitation_codes;
create policy "responsible creates codes" on public.invitation_codes
  for insert to authenticated
  with check (created_by = auth.uid() and public.is_responsible() and used_by is null and used_at is null);

-- Same function as 20261220000200, except the "already used" test.
create or replace function public.join_with_code(p_code text, p_full_name text)
returns public.members
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_code public.invitation_codes;
  v_member public.members;
begin
  if v_uid is null then
    raise exception 'not_logged_in' using errcode = '28000';
  end if;

  if exists (select 1 from public.members where id = v_uid) then
    raise exception 'already_member' using errcode = 'P0001';
  end if;

  select * into v_code
  from public.invitation_codes
  where code = upper(trim(p_code))
  for update;

  if not found then
    raise exception 'invalid_code' using errcode = 'P0001';
  end if;
  if v_code.used_at is not null then
    raise exception 'code_already_used' using errcode = 'P0001';
  end if;
  if v_code.expires_at is not null and v_code.expires_at <= now() then
    raise exception 'code_expired' using errcode = 'P0001';
  end if;

  insert into public.members (id, full_name, role)
  values (v_uid, trim(p_full_name), v_code.role)
  returning * into v_member;

  update public.invitation_codes
  set used_by = v_uid, used_at = now()
  where code = v_code.code;

  return v_member;
end $$;
