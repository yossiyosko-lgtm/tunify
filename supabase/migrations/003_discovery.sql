create schema if not exists tunify;
revoke all on schema tunify from public,anon,authenticated;
create table tunify.artists(name text primary key,genre text,market text default 'us',last_run timestamptz,boost int default 0, runs int default 0);
create table tunify.tracks(id bigint primary key,artist text,genre text,body jsonb);
create table tunify.votes(track bigint references tunify.tracks, voter uuid, known boolean not null,primary key(track,voter));
create table tunify.demand(genre text primary key, hits int default 0);
create table tunify.jobs(id bigint primary key,artist text,market text,created timestamptz default now());
create function public.recognition(track_id bigint,device uuid,familiar boolean) returns void language plpgsql security definer set search_path='' as $$
begin
 insert into tunify.votes values(track_id,device,familiar) on conflict do nothing;
 if found then
 update tunify.artists set boost=least(100,boost+1) where name=(select artist from tunify.tracks where id=track_id);
 else
 update tunify.votes set known=familiar where track=track_id and voter=device and known<>familiar;
 end if;
end$$;
create function public.discovery(style text,era integer,started boolean) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if started and style<>'mixed' and exists(select from tunify.artists where genre=style) then
 insert into tunify.demand values(style,1) on conflict(genre) do update set hits=least(100,tunify.demand.hits+1);
 end if;
 return jsonb_build_object('songs',(select coalesce(jsonb_agg(body),'[]') from
 (select body from tunify.tracks where body is not null and (style='mixed' or genre=style) and (era=0 or (body->>'year')::int/10=era/10) order by random() limit 80) t),
 'votes',(select coalesce(jsonb_object_agg(track,array[yes,total]),'{}') from
 (select track,count(*) filter(where known) as yes,count(*) total from tunify.votes group by track) t));
end$$;
revoke all on function public.recognition(bigint,uuid,boolean),public.discovery(text,integer,boolean) from public;
grant execute on function public.recognition(bigint,uuid,boolean),public.discovery(text,integer,boolean) to anon,authenticated;
create function tunify.collect() returns void language plpgsql set search_path='' as $$
declare j record; g text;
begin
 for j in select q.*,r.content,r.status_code,a.genre from tunify.jobs q join net._http_response r on q.id=r.id left join tunify.artists a on a.name=q.artist loop
 delete from tunify.jobs where id=j.id;
 if j.status_code is distinct from 200 or left(ltrim(j.content,E' \n\t\r'),1)<>'{' then continue;end if;
 if j.artist is null then
 insert into tunify.artists(name,genre,market)
 select x->>'artistName',case lower(x#>>'{genres,0,name}') when 'pop' then 'pop' when 'rock' then 'rock' when 'hip-hop/rap' then 'hiphop' when 'dance' then 'electronic' when 'r&b/soul' then 'rnb' else 'other' end,j.market
 from jsonb_array_elements(j.content::jsonb#>'{feed,results}') x where length(x->>'artistName') between 1 and 100 on conflict do nothing;
 else
 insert into tunify.tracks(id,artist,genre,body)
 select (x->>'trackId')::bigint,j.artist,j.genre,jsonb_build_object('id',(x->>'trackId')::bigint,'artist',j.artist,'genres',array[j.genre],'year',left(x->>'releaseDate',4)::int,'url',x->>'previewUrl','art',x->>'artworkUrl100','title',x->>'trackName','link',x->>'trackViewUrl','rank',n-1)
 from jsonb_array_elements(j.content::jsonb->'results') with ordinality as t(x,n)
 where lower(x->>'artistName')=lower(j.artist) and x->>'previewUrl' like 'https://%.itunes.apple.com/%' and x->>'trackViewUrl' like 'https://music.apple.com/%' and x->>'releaseDate' is not null and x->>'trackName' is not null
 on conflict do nothing;
 end if;
 end loop;
 delete from tunify.jobs where created<now()-interval '1 hour';
end$$;
create function tunify.expand() returns void language plpgsql set search_path='' as $$
declare a record; m text;
begin
 if pg_database_size(current_database())>350000000 then return; end if;
 if random()<0.1 or not exists(select from tunify.artists where last_run is null) then
 m=(array['il','us','gb','fr','br','es','de','jp','kr','in','mx','it'])[1+floor(random()*12)::int];
 insert into tunify.jobs(id,market) values(net.http_get('https://rss.marketingtools.apple.com/api/v2/'||m||'/music/most-played/50/songs.json',timeout_milliseconds:=12000),m);
 end if;
 select ar.* into a from tunify.artists ar left join tunify.demand d using(genre)
 where ar.last_run is null or ar.last_run<now()-interval '7 days'
 order by random()*10+ar.boost+coalesce(d.hits,0)-least(5,ar.runs) desc limit 1;
 if not found then return;end if;
 insert into tunify.jobs(id,artist,market) values(net.http_get('https://itunes.apple.com/search',jsonb_build_object('term',a.name,'entity','song','country',a.market,'limit',200,'offset',200*(a.runs%3)),timeout_milliseconds:=15000),a.name,a.market);
 update tunify.artists set last_run=now(),runs=runs+1,boost=0 where name=a.name;
 update tunify.demand set hits=greatest(0,hits-1) where genre=a.genre;
end$$;
select cron.schedule('tunify-load','*/15 * * * *','select tunify.expand()');
select cron.schedule('tunify-import','2-59/5 * * * *','select tunify.collect()');
