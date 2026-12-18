-- BETHAL: one shared table of small documents, synced between the two phones.
-- Every part of the app (schedule, list, meals, rules, info, exercise, settings) is a "kind".
-- Data contract: see CONTRACT.md. Only Tino's and Jani's logins exist (sign-ups are off).

create table if not exists public.people (
  user_id uuid primary key references auth.users(id) on delete cascade,
  who text not null unique check (who in ('tino','jani')),
  created_at timestamptz not null default now()
);

create table if not exists public.docs (
  id text primary key,
  kind text not null,
  data jsonb not null default '{}'::jsonb,
  owner text check (owner in ('tino','jani')),
  private boolean not null default false,
  deleted boolean not null default false,
  created_at timestamptz not null default now(),
  created_by text,
  updated_at timestamptz not null default now(),
  updated_by text
);
create index if not exists docs_kind on public.docs(kind);
create index if not exists docs_updated on public.docs(updated_at);

create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  who text not null check (who in ('tino','jani')),
  p256dh text not null,
  auth text not null,
  ua text,
  created_at timestamptz not null default now()
);

-- what the reminder sender already sent (no client access)
create table if not exists public.sent (
  key text primary key,
  at timestamptz not null default now()
);

-- who am I: 'tino', 'jani' or null
create or replace function public.my_who() returns text
language sql stable security definer set search_path = public as $$
  select who from public.people where user_id = auth.uid()
$$;

-- server time stamps, and the writer's name, on every write
create or replace function public.docs_stamp() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if auth.uid() is not null then
    new.updated_by := coalesce(public.my_who(), new.updated_by);
  end if;
  if tg_op = 'INSERT' then
    new.created_at := now();
    new.created_by := coalesce(new.updated_by, new.created_by);
  else
    new.created_at := old.created_at;
    new.created_by := old.created_by;
  end if;
  return new;
end $$;
drop trigger if exists docs_stamp on public.docs;
create trigger docs_stamp before insert or update on public.docs
  for each row execute function public.docs_stamp();

alter table public.people enable row level security;
alter table public.docs enable row level security;
alter table public.push_subs enable row level security;
alter table public.sent enable row level security;

-- people: both may see who is who; each may claim one name for their own login
drop policy if exists people_read on public.people;
create policy people_read on public.people for select to authenticated using (true);
drop policy if exists people_claim on public.people;
create policy people_claim on public.people for insert to authenticated with check (user_id = auth.uid());

-- docs: only a claimed login; private docs only for their owner
drop policy if exists docs_read on public.docs;
create policy docs_read on public.docs for select to authenticated
  using (public.my_who() is not null and (not private or owner = public.my_who()));
drop policy if exists docs_insert on public.docs;
create policy docs_insert on public.docs for insert to authenticated
  with check (public.my_who() is not null and (owner is null or not private or owner = public.my_who()));
drop policy if exists docs_update on public.docs;
create policy docs_update on public.docs for update to authenticated
  using (public.my_who() is not null and (not private or owner = public.my_who()))
  with check (public.my_who() is not null and (owner is null or not private or owner = public.my_who()));
-- no delete policy: the app marks rows deleted, so the other phone learns about it

-- push subscriptions: each login sees and changes only its own
drop policy if exists subs_own on public.push_subs;
create policy subs_own on public.push_subs for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and who = public.my_who());

-- live updates to the other phone
do $$ begin
  begin
    alter publication supabase_realtime add table public.docs;
  exception when duplicate_object then null;
  end;
end $$;

-- the daily wake-up check calls this (anon is allowed; it reads no data)
create or replace function public.ping() returns timestamptz
language sql stable as $$ select now() $$;
grant execute on function public.ping() to anon, authenticated;
