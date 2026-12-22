create table public.tunify_scores (
 player uuid primary key references auth.users(id) on delete cascade,
 name text not null check (char_length(trim(name)) between 1 and 24),
 points integer not null check(points between 0 and 100000000)
);
alter table public.tunify_scores enable row level security;
revoke all on public.tunify_scores from anon, authenticated;
grant select(name,points) on public.tunify_scores to anon;
grant select, insert, update on public.tunify_scores to authenticated;
create policy "Read scores" on public.tunify_scores for select to anon, authenticated using (true);
create policy "Publish own score" on public.tunify_scores for insert to authenticated with check ((select auth.uid())=player);
create policy "Update own score" on public.tunify_scores for update to authenticated using ((select auth.uid())=player) with check ((select auth.uid())=player);
