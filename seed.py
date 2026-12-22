import json
rows=json.load(open('public/songs.json'))
print("insert into tunify.tracks(id,artist,genre) values "+','.join("(%d,'%s','%s')"%(r['id'],r['artist'].replace("'","''"),r['genres'][0]) for r in rows)+" on conflict do nothing; insert into tunify.artists(name,genre) select artist,min(genre) from tunify.tracks group by artist on conflict do nothing;")
