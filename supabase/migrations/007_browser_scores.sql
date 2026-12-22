create table tunify.browser_scores(
 writer uuid primary key,
 badge bigint generated always as identity unique,
 points integer not null check(points between 0 and 100000000),
 rounds integer not null check(rounds>0 and points::bigint<=rounds::bigint*950),
 nickname text check(length(nickname) between 1 and 24),
 visible boolean not null
);
alter table tunify.browser_scores enable row level security;
revoke all on tunify.browser_scores from public,anon,authenticated;
create index browser_ranking on tunify.browser_scores(points desc,badge) where visible;
create function public.save_browser_score(token uuid,score integer,played integer,display_name text,listed boolean)
returns bigint language plpgsql security definer set search_path='' as $$
declare num bigint;
begin
 insert into tunify.browser_scores as b(writer,points,rounds,nickname,visible)
 values(token,score,played,case when listed then nullif(trim(display_name),'') end,listed)
 on conflict(writer) do update set
 points=case when excluded.rounds>=b.rounds then excluded.points else b.points end,
 rounds=greatest(b.rounds,excluded.rounds),nickname=excluded.nickname,visible=excluded.visible
 returning badge into num;
 return num;
end$$;
create view tunify.ranking as
 select badge,coalesce(nickname,'שחקן '||badge) as name,points
 from tunify.browser_scores where visible
 union all select null::bigint,name,points from public.tunify_scores;
revoke all on tunify.ranking from public,anon,authenticated;
create function public.tunify_board(my_badge bigint default null)
returns table(place bigint,badge bigint,name text,points integer)
language sql stable security definer set search_path='' as $$
 select * from (select row_number() over(order by r.points desc,r.badge,r.name) as pos,r.* from tunify.ranking r) ranked
 where pos<=50 or badge=my_badge order by pos
$$;
revoke all on function public.save_browser_score(uuid,integer,integer,text,boolean),public.tunify_board(bigint) from public;
grant execute on function public.save_browser_score(uuid,integer,integer,text,boolean),public.tunify_board(bigint) to anon,authenticated;
create or replace function public.tunify_community()
returns jsonb language sql stable security definer set search_path='' as $$
 with hits as (select v.track,t.artist,t.body->>'title' as title,count(*) as n
 from tunify.votes v join tunify.tracks t on v.track=t.id where v.known group by v.track,t.artist,t.body->>'title')
 select jsonb_build_object(
 'total',(select count(*) from tunify.votes),
 'leaders',coalesce((select jsonb_agg(l) from (select name,points from tunify.ranking order by points desc,badge,name limit 5) l),'[]'),
 'songs',coalesce((select jsonb_agg(s) from (select * from hits order by n desc,track limit 20) s),'[]'),
 'artists',coalesce((select jsonb_agg(a) from (select artist,sum(n) as n from hits where artist is not null group by artist order by sum(n) desc,artist limit 5) a),'[]')
 )
$$;
revoke all on function public.tunify_community() from public;
grant execute on function public.tunify_community() to anon,authenticated;
