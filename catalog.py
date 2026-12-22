import json,subprocess,concurrent.futures,re
groups=dict(pop='abba,michael jackson,madonna,britney spears,adele,taylor swift,dua lipa,sabrina carpenter',rock='queen,beatles,bon jovi,nirvana,coldplay,imagine dragons',hiphop='eminem,drake,kendrick lamar',israeli='shlomo artzi,arik einstein,noa kirel,ishay ribo,eden hason',mizrahi='omer adam,eyal golan,sarit hadad',datit='mordechai ben david,yaakov shwekey,ishay ribo',israeli_rock='mashina,aviv geffen,berry sakharof',electronic='avicii,david guetta,calvin harris',rnb='beyonce,rihanna,the weeknd')
def fetch(term):
 try:return json.loads(subprocess.check_output(['curl','-fsSL','--max-time','15','https://itunes.apple.com/search?term='+term.replace(' ','+')+'&entity=song&limit=50']))['results']
 except:return []
songs={}
with concurrent.futures.ThreadPoolExecutor(5) as pool:
 terms=[(g,t) for g,v in groups.items() for t in v.split(',')]
 for (g,t),rows in zip(terms,pool.map(fetch,[t for g,t in terms])):
  print(t,len(rows),flush=True)
  for i,r in enumerate(rows):
   if not r.get('previewUrl') or not r.get('releaseDate'):continue
   title=r['trackName']
   if re.search('karaoke|tribute|remaster|\\(live|remix',title,re.I):continue
   key=(r['artistId'],title.lower().split(' (')[0])
   item=songs.setdefault(key,dict(id=r['trackId'],artist=r['artistName'],title=title,url=r['previewUrl'],year=int(r['releaseDate'][:4]),art=r.get('artworkUrl100'),link=r.get('trackViewUrl'),genres=[],rank=i))
   if g not in item['genres']:item['genres'].append(g)
from clean import write_catalog
write_catalog(songs.values(),groups)
