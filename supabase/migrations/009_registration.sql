create table tunify.signup_limits(bucket text primary key, since timestamptz not null, attempts integer not null);
alter table tunify.signup_limits enable row level security;
create function public.tunify_signup_allowed(bucket_id text) returns boolean
language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 delete from tunify.signup_limits where since<now()-interval '1 hour';
 insert into tunify.signup_limits as l values(bucket_id,now(),1)
 on conflict(bucket) do update set attempts=l.attempts+1 returning attempts into n;
 return n<=10;
end $$;
revoke all on function public.tunify_signup_allowed(text) from public,anon,authenticated;
grant execute on function public.tunify_signup_allowed(text) to service_role;
