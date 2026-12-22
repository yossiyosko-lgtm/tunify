import json, subprocess, re,unicodedata,urllib.parse,time
entries="""1974|ABBA|Waterloo
1976|Brotherhood of Man|Save Your Kisses for Me
1978|Izhar Cohen|A-Ba-Ni-Bi
1979|Milk and Honey|Hallelujah
1980|Johnny Logan|What's Another Year
1987|Johnny Logan|Hold Me Now
1988|Céline Dion|Ne partez pas sans moi
1997|Katrina and the Waves|Love Shine a Light
1998|Dana International|Diva
2000|Olsen Brothers|Fly on the Wings of Love
2005|Helena Paparizou|My Number One
2006|Lordi|Hard Rock Hallelujah
2007|Marija Šerifović|Molitva
2009|Alexander Rybak|Fairytale
2010|Lena|Satellite
2012|Loreen|Euphoria
2013|Emmelie de Forest|Only Teardrops
2014|Conchita Wurst|Rise Like a Phoenix
2015|Måns Zelmerlöw|Heroes
2015|Nadav Guedj|Golden Boy
2016|Jamala|1944
2017|Salvador Sobral|Amar pelos dois
2018|Netta|Toy
2018|Eleni Foureira|Fuego
2019|Duncan Laurence|Arcade
2019|Mahmood|Soldi
2021|Måneskin|Zitti e buoni
2021|Eden Alene|Set Me Free
2021|Barbara Pravi|Voilà
2022|Sam Ryder|Space Man
2022|Chanel|SloMo
2022|Kalush Orchestra|Stefania
2023|Loreen|Tattoo
2023|Noa Kirel|Unicorn
2023|Käärijä|Cha Cha Cha
2024|Nemo|The Code
2024|Eden Golan|Hurricane
2024|Baby Lasagna|Rim Tim Tagi Dim
2025|JJ|Wasted Love
2025|Yuval Raphael|New Day Will Rise
2025|KAJ|Bara Bada Bastu"""
def norm(s):return re.sub('[^a-z0-9]','',unicodedata.normalize('NFKD',s).lower())
songs=[]
for line in entries.splitlines():
 year,artist,title=line.split('|')
 url='https://itunes.apple.com/search?'+urllib.parse.urlencode(dict(term=artist+' '+title,entity='song',limit=15))
 try:
  rows=json.loads(subprocess.check_output(['curl','-fsSL','--max-time','8',url]))['results']
  t=next(r for r in rows if norm(r['artistName'])==norm(artist) and norm(r['trackName'].split(' (')[0])==norm(title) and r.get('previewUrl') and not re.search('live|remix|karaoke',r['trackName'],re.I))
  songs.append(dict(id=t['trackId'],artistId=t['artistId'],artist=t['artistName'],title=t['trackName'],year=int(year),genres=['eurovision'],url=t['previewUrl'],art=t.get('artworkUrl100'),link=t['trackViewUrl'],rank=15))
 except Exception:print('miss',line,flush=True)
 time.sleep(2.6)
if len(songs)>20:json.dump(songs,open('public/eurovision.json','w'),ensure_ascii=False)
print(len(songs))
