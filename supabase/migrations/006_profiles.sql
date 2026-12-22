create table public.tunify_profiles (
  owner uuid primary key references auth.users(id) on delete cascade,
  profile jsonb not null check(jsonb_typeof(profile)='object' and char_length(trim(coalesce(profile->>'name',''))) between 1 and 24 and octet_length(profile::text)<=3000000),
  revision bigint not null default 1 check(revision>0)
);
alter table public.tunify_profiles enable row level security;
revoke all on public.tunify_profiles from anon,authenticated,public;
grant select,insert,update(profile,revision) on public.tunify_profiles to authenticated;
create policy read_self on public.tunify_profiles for select to authenticated using((select auth.uid())=owner);
create policy create_self on public.tunify_profiles for insert to authenticated with check((select auth.uid())=owner);
create policy change_self on public.tunify_profiles for update to authenticated using((select auth.uid())=owner) with check((select auth.uid())=owner);
