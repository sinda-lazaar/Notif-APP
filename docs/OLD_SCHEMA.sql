-- Earlier data model found in the Supabase development project "Notification Project"
-- on 2026-12-20, before the T5 migrations were applied. It had no users and no data
-- except the 3 reminder_settings rows below. Kept here so nothing is lost; to restore
-- it on an empty project, run this file in the SQL editor.
--
-- Ideas in it that the T5 data contract does not have yet (to discuss in T5):
--   - groups of members (groups, group_members) to send to a whole group
--   - quiet hours per member (profiles.quiet_start / quiet_end) and a phone number
--   - alert title, meeting time and place, task due date, cancelling an alert
--   - an "accepted" answer
--   - reminder interval and limit per urgency:
--       normal: no reminder; important: every 15 min, 8 max; urgent: every 2 min, 10 max
--   - an "admin" role
--   - invitation codes that expire after 7 days by default
-- (public.rls_auto_enable is Supabase's own helper and was left in place.)

-- enums

create type public.alert_type as enum ('meeting', 'task', 'message');
create type public.answer as enum ('seen', 'yes', 'no', 'accepted', 'done', 'refused');
create type public.urgency as enum ('normal', 'important', 'urgent');
create type public.user_role as enum ('member', 'responsible', 'admin');

-- tables

create table public.alert_recipients (
  alert_id uuid not null,
  profile_id uuid not null,
  delivered_at timestamp with time zone,
  seen_at timestamp with time zone,
  answer answer,
  refuse_reason text,
  answered_at timestamp with time zone,
  reminders_sent integer not null default 0,
  next_reminder_at timestamp with time zone,
  limit_reached_at timestamp with time zone
);

create table public.alerts (
  id uuid not null default gen_random_uuid(),
  type alert_type not null,
  urgency urgency not null default 'normal'::urgency,
  title text not null,
  body text,
  starts_at timestamp with time zone,
  place text,
  due_at timestamp with time zone,
  sender_id uuid not null,
  cancelled_at timestamp with time zone,
  created_at timestamp with time zone not null default now()
);

create table public.device_tokens (
  token text not null,
  profile_id uuid not null,
  platform text not null default 'android'::text,
  last_seen_at timestamp with time zone not null default now()
);

create table public.group_members (
  group_id uuid not null,
  profile_id uuid not null
);

create table public.groups (
  id uuid not null default gen_random_uuid(),
  name text not null
);

create table public.invitations (
  code text not null,
  role user_role not null default 'member'::user_role,
  created_by uuid,
  expires_at timestamp with time zone not null default (now() + '7 days'::interval),
  used_by uuid,
  used_at timestamp with time zone
);

create table public.profiles (
  id uuid not null,
  full_name text not null,
  phone text,
  role user_role not null default 'member'::user_role,
  quiet_start time without time zone,
  quiet_end time without time zone,
  created_at timestamp with time zone not null default now()
);

create table public.reminder_settings (
  urgency urgency not null,
  interval_minutes integer,
  max_reminders integer not null default 0
);

-- constraints

alter table public.alert_recipients add constraint alert_recipients_pkey PRIMARY KEY (alert_id, profile_id);
alter table public.alerts add constraint alerts_pkey PRIMARY KEY (id);
alter table public.device_tokens add constraint device_tokens_pkey PRIMARY KEY (token);
alter table public.groups add constraint groups_pkey PRIMARY KEY (id);
alter table public.groups add constraint groups_name_key UNIQUE (name);
alter table public.group_members add constraint group_members_pkey PRIMARY KEY (group_id, profile_id);
alter table public.invitations add constraint invitations_pkey PRIMARY KEY (code);
alter table public.profiles add constraint profiles_pkey PRIMARY KEY (id);
alter table public.reminder_settings add constraint reminder_settings_pkey PRIMARY KEY (urgency);
alter table public.profiles add constraint profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.alert_recipients add constraint alert_recipients_alert_id_fkey FOREIGN KEY (alert_id) REFERENCES alerts(id) ON DELETE CASCADE;
alter table public.alert_recipients add constraint alert_recipients_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public.alert_recipients add constraint refuse_needs_reason CHECK (((answer <> 'refused'::answer) OR (refuse_reason IS NOT NULL)));
alter table public.alerts add constraint alerts_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public.alerts add constraint meeting_has_time CHECK (((type <> 'meeting'::alert_type) OR (starts_at IS NOT NULL)));
alter table public.device_tokens add constraint device_tokens_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public.group_members add constraint group_members_group_id_fkey FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE;
alter table public.group_members add constraint group_members_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE;
alter table public.invitations add constraint invitations_created_by_fkey FOREIGN KEY (created_by) REFERENCES profiles(id) ON DELETE SET NULL;
alter table public.invitations add constraint invitations_used_by_fkey FOREIGN KEY (used_by) REFERENCES profiles(id) ON DELETE SET NULL;

-- row level security (on, with no policy: nothing was readable through the API)

alter table public.alert_recipients enable row level security;
alter table public.alerts enable row level security;
alter table public.device_tokens enable row level security;
alter table public.group_members enable row level security;
alter table public.groups enable row level security;
alter table public.invitations enable row level security;
alter table public.profiles enable row level security;
alter table public.reminder_settings enable row level security;

-- data: reminder_settings

insert into public.reminder_settings values ('normal', null, 0);
insert into public.reminder_settings values ('important', 15, 8);
insert into public.reminder_settings values ('urgent', 2, 10);
