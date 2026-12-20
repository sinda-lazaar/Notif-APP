-- T23: device tokens
-- Links a member to the FCM token(s) of their phone(s).

create table public.device_tokens (
  token text primary key check (length(token) between 10 and 4096),
  member_id uuid not null default auth.uid() references public.members (id) on delete cascade,
  platform text not null default 'android' check (platform in ('android', 'ios')),
  updated_at timestamptz not null default now()
);

comment on table public.device_tokens is 'FCM tokens of each member''s phones. Read by the server only.';

create index device_tokens_member_idx on public.device_tokens (member_id);

alter table public.device_tokens enable row level security;

-- A member sees, adds, updates and removes only their own tokens.
create policy "member reads own tokens" on public.device_tokens
  for select to authenticated using (member_id = auth.uid());
create policy "member adds own tokens" on public.device_tokens
  for insert to authenticated with check (member_id = auth.uid() and public.is_member());
create policy "member updates own tokens" on public.device_tokens
  for update to authenticated using (member_id = auth.uid()) with check (member_id = auth.uid());
create policy "member removes own tokens" on public.device_tokens
  for delete to authenticated using (member_id = auth.uid());

revoke all on public.device_tokens from anon;

-- When a phone changes owner (logout on one account, login on another), the
-- new owner cannot see the old row, so a plain upsert would fail. This
-- function moves the token to the logged-in member.
create function public.save_device_token(p_token text, p_platform text default 'android')
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_member() then
    raise exception 'not_a_member' using errcode = '42501';
  end if;
  insert into public.device_tokens (token, member_id, platform, updated_at)
  values (p_token, auth.uid(), p_platform, now())
  on conflict (token) do update
    set member_id = excluded.member_id,
        platform = excluded.platform,
        updated_at = now();
end $$;

revoke execute on function public.save_device_token(text, text) from public, anon;
grant execute on function public.save_device_token(text, text) to authenticated;
