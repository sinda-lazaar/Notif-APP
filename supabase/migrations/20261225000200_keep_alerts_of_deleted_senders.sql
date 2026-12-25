-- Deleting the account of a sender deleted their alerts and everyone's answers.
-- The alerts now stay, without a sender.

alter table public.alerts alter column sender_id drop not null;
alter table public.alerts drop constraint alerts_sender_id_fkey;
alter table public.alerts
  add constraint alerts_sender_id_fkey
  foreign key (sender_id) references public.members (id) on delete set null;
