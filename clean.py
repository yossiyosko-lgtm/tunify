import json,gzip,unicodedata
from pathlib import Path
def norm(s):
 return unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()
def write_catalog(rows,groups):
 songs=[]
 for row in rows:
  artist=norm(row['artist'])
  row['genres']=[g for g in row['genres'] if any(term in artist for term in groups[g].split(','))]
  if row['genres'] and 'mashina vremeni' not in artist:
   songs.append(row)
 if len(songs)<1000: raise ValueError('Incomplete catalog, keeping previous version')
 raw=json.dumps(songs,ensure_ascii=False,separators=(',',':')).encode()
 Path('public/songs.json').write_bytes(raw)
 Path('public/catalog.bin').write_bytes(gzip.compress(raw,mtime=0))
 print(len(songs),len(raw))
