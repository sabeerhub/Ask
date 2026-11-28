-- Ask reply migration
-- Run this in the Supabase SQL Editor after 0001_ask.sql.
-- It adds the owner reply to a message. It is safe to re-run.
-- No RLS change is needed: the existing messages_update_own policy
-- already allows only the owner to update their own messages,
-- and messages_select_own already allows only the owner to read them,
-- so a reply is never visible to anyone except the owner.

alter table public.messages
  add column if not exists reply text
  check (reply is null or char_length(reply) <= 500);
