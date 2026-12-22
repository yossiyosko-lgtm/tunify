create table tunify.daily_plays(
 player uuid not null,
 played_on date not null,
 track bigint not null,
 signatures text[] not null,
 primary key(player,played_on,track)
);
alter table tunify.daily_plays enable row level security;
revoke all on tunify.daily_plays from public,anon,authenticated;
create index daily_expiry on tunify.daily_plays(played_on);
create function public.claim_daily_song(player_key uuid,song_id bigint,identities text[])
returns jsonb language plpgsql security definer set search_path='' as $$
declare today date; prior text[];
begin
 if player_key is null or song_id is null or song_id<=0 or identities is null or cardinality(identities) not between 1 and 4 or octet_length(identities::text)>4096 then raise exception 'Invalid song'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(player_key::text,0));
 today=(clock_timestamp() at time zone 'Asia/Jerusalem')::date;
 if exists(select from tunify.daily_plays where player=player_key and played_on=today and (track=song_id or signatures && identities)) then
 select array_agg(distinct k) into prior from tunify.daily_plays d cross join lateral unnest(d.signatures) k where player=player_key and played_on=today;
 return jsonb_build_object('accepted',false,'day',today,'seen',prior);
 end if;
 insert into tunify.daily_plays values(player_key,today,song_id,identities);
 return jsonb_build_object('accepted',true,'day',today);
end$$;
create function public.more_songs(style text,era integer,exclude_ids bigint[])
returns setof jsonb language sql stable security definer set search_path='' as $$
 select body from tunify.tracks
 where body is not null and (style='mixed' or genre=style)
 and (era=0 or (body->>'year')::int/10=era/10)
 and not(id=any(exclude_ids))
 order by random() limit 100
$$;
revoke all on function public.claim_daily_song(uuid,bigint,text[]),public.more_songs(text,integer,bigint[]) from public;
grant execute on function public.claim_daily_song(uuid,bigint,text[]),public.more_songs(text,integer,bigint[]) to anon,authenticated;
select cron.schedule('tunify-expire-plays','10 * * * *',$job$delete from tunify.daily_plays where played_on<(now() at time zone 'Asia/Jerusalem')::date$job$);
