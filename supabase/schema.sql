-- The cloud saves of HellHorde. Run once in the SQL editor of the Supabase project, see docs/cloud-saves.md.

create table public.saves (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  profile smallint not null check (profile between 1 and 3),
  version uuid not null, -- new with every save, so that two devices cannot overwrite each other unseen
  data text not null check (octet_length(data) <= 1000000), -- the same text as a profile saved to a file
  saved_at timestamptz not null default now(), -- when it was played, by the clock of the device
  primary key (user_id, profile)
);

-- Everybody reaches their own rows only, and nobody any without signing in.
alter table public.saves enable row level security;
revoke all on public.saves from anon, authenticated;
grant select, insert, update, delete on public.saves to authenticated;
create policy "own saves" on public.saves for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Lets players delete their own account; their saves go with it.
create function public.delete_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;
revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
