-- Store only numeric track IDs for votes from external Apple catalog lookups.
create function public.apple_recognition(track_id bigint, device uuid, familiar boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
 if track_id not between 1 and 99999999999 then raise exception 'Invalid Apple identifier';end if;
 insert into tunify.tracks(id) values(track_id) on conflict do nothing;
 perform public.recognition(track_id,device,familiar);
end $$;
revoke all on function public.apple_recognition(bigint,uuid,boolean) from public;
grant execute on function public.apple_recognition(bigint,uuid,boolean) to anon,authenticated;
create or replace function tunify.collect() returns void language plpgsql set search_path='' as $$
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
 select distinct on (x->>'trackId') (x->>'trackId')::bigint,j.artist,j.genre,jsonb_build_object('id',(x->>'trackId')::bigint,'artist',j.artist,'genres',array[j.genre],'year',left(x->>'releaseDate',4)::int,'url',x->>'previewUrl','art',x->>'artworkUrl100','title',x->>'trackName','link',x->>'trackViewUrl','rank',n-1)
 from jsonb_array_elements(j.content::jsonb->'results') with ordinality as t(x,n)
 where lower(x->>'artistName')=lower(j.artist) and x->>'previewUrl' like 'https://%.itunes.apple.com/%' and x->>'trackViewUrl' like 'https://music.apple.com/%' and x->>'releaseDate' is not null and x->>'trackName' is not null
 on conflict(id) do update set artist=excluded.artist,genre=excluded.genre,body=excluded.body where tunify.tracks.artist is null;
 end if;
 end loop;
 delete from tunify.jobs where created<now()-interval '1 hour';
end$$;
