-- T20: invitation codes and join logic
-- A new account becomes a member only with a valid, unused, unexpired code.

create table public.invitation_codes (
  code text primary key
    default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))
    check (length(code) between 6 and 32),
  role text not null default 'member' check (role in ('member', 'responsible')),
  created_by uuid not null default auth.uid() references public.members (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz,
  used_by uuid unique references auth.users (id) on delete set null,
  used_at timestamptz,
  check ((used_by is null) = (used_at is null))
);

comment on table public.invitation_codes is 'One-time codes that let a new account join as a member.';

alter table public.invitation_codes enable row level security;

-- Only a responsible can create codes, and only reads the codes they created.
-- A member reads no code at all.
create policy "responsible reads own codes" on public.invitation_codes
  for select to authenticated
  using (created_by = auth.uid() and public.is_responsible());

create policy "responsible creates codes" on public.invitation_codes
  for insert to authenticated
  with check (created_by = auth.uid() and public.is_responsible() and used_by is null);

revoke update, delete on public.invitation_codes from anon, authenticated;

-- Join: called by the newly signed-up user. Runs as the owner so it can read
-- the code, but checks everything itself.
create function public.join_with_code(p_code text, p_full_name text)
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
  if v_code.used_by is not null then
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

revoke execute on function public.join_with_code(text, text) from public, anon;
grant execute on function public.join_with_code(text, text) to authenticated;
