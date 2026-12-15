create table if not exists public.conversation_backups (
  user_id uuid not null references auth.users (id) on delete cascade,
  session_id text not null,
  updated_at bigint not null,
  conversation jsonb not null,
  primary key (user_id, session_id),
  constraint conversation_backups_session_id_not_empty check (length(btrim(session_id)) > 0),
  constraint conversation_backups_payload_matches_id check (conversation ->> 'id' = session_id)
);

alter table public.conversation_backups enable row level security;

drop policy if exists "Users can read their own conversation backups" on public.conversation_backups;
create policy "Users can read their own conversation backups"
  on public.conversation_backups for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own conversation backups" on public.conversation_backups;
create policy "Users can insert their own conversation backups"
  on public.conversation_backups for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own conversation backups" on public.conversation_backups;
create policy "Users can update their own conversation backups"
  on public.conversation_backups for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update on public.conversation_backups to authenticated;
revoke all on public.conversation_backups from anon;

create or replace function public.upsert_conversation_backup(
  p_session_id text,
  p_updated_at bigint,
  p_conversation jsonb
)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  affected_rows integer;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if p_session_id is null or length(btrim(p_session_id)) = 0 or p_updated_at is null or p_updated_at < 0
      or p_conversation is null or p_conversation ->> 'id' is distinct from p_session_id then
    raise exception 'Invalid conversation backup';
  end if;

  insert into public.conversation_backups as current_backup (
    user_id, session_id, updated_at, conversation
  ) values (
    auth.uid(), p_session_id, p_updated_at, p_conversation
  )
  on conflict (user_id, session_id) do update
    set updated_at = excluded.updated_at,
        conversation = excluded.conversation
    where current_backup.updated_at < excluded.updated_at;

  get diagnostics affected_rows = row_count;
  return affected_rows > 0;
end;
$$;

revoke all on function public.upsert_conversation_backup(text, bigint, jsonb) from public, anon;
grant execute on function public.upsert_conversation_backup(text, bigint, jsonb) to authenticated;
