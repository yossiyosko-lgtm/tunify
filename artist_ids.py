import json,subprocess,time
from clean import write_catalog
songs=json.load(open('public/songs.json'))
ids={}
for i in range(0,len(songs),100):
 url='https://itunes.apple.com/lookup?id='+','.join(str(s['id']) for s in songs[i:i+100])
 try:
  for row in json.loads(subprocess.check_output(['curl','-fsSL','--max-time','12',url]))['results']:
   ids[row['trackId']]=row['artistId']
 except Exception:pass
 time.sleep(3.1)
print(len(ids))
import gzip
for s in songs:
 if s['id'] in ids:s['artistId']=ids[s['id']]
if ids:
 raw=json.dumps(songs,ensure_ascii=False,separators=(',',':')).encode()
 open('public/songs.json','wb').write(raw)
 open('public/catalog.bin','wb').write(gzip.compress(raw,mtime=0))
