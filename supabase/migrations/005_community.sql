create function public.tunify_community()
returns jsonb language sql stable security definer set search_path='' as $$
 with hits as (select v.track,t.artist,t.body->>'title' as title,count(*) as n
 from tunify.votes v join tunify.tracks t on v.track=t.id where v.known group by v.track,t.artist,t.body->>'title')
 select jsonb_build_object(
 'total',(select count(*) from tunify.votes),
 'leaders',coalesce((select jsonb_agg(l) from (select name,points from public.tunify_scores order by points desc,name limit 5) l),'[]'),
 'songs',coalesce((select jsonb_agg(s) from (select * from hits order by n desc,track limit 20) s),'[]'),
 'artists',coalesce((select jsonb_agg(a) from (select artist,sum(n) as n from hits where artist is not null group by artist order by sum(n) desc,artist limit 5) a),'[]')
 )
$$;
revoke all on function public.tunify_community() from public;
grant execute on function public.tunify_community() to anon,authenticated;
