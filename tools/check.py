"""Run after build.py. Reads the public outputs only, never the speech texts."""
from build import count,HERE
from collections import Counter
import csv,json
assert count('JPN','Japan. North Korea, DPRK, the Republic of Korea and South Sudan.')=={'PRK':2,'KOR':1,'SSD':1}
assert count('TUV','Tuvalu, Taiwan, Taiwan Strait, Taiwan and Cuba.')=={'TWN':2,'CUB':1}
assert count('USA','The U.S., the Soviet Union, Papua New Guinea and Equatorial Guinea')=={'SUN':1,'PNG':1,'GNQ':1}
assert count('IND','US dollars. Let us welcome Ukraine, France, the UK and the U.S.A.')=={'UKR':1,'FRA':1,'GBR':1,'USA':1}
assert count('IND','Democratic Republic of the Congo, Guinea-Bissau. United States of America.')=={'COD':1,'GNB':1,'USA':1}
assert count('FRA','South Africa, South Sudan and Sudan')=={'ZAF':1,'SSD':1,'SDN':1}
site=HERE.parent
def parse(line):return json.loads(line.strip().split('=',1)[1][:-1])
countries,data,transcripts,links=map(parse,(site/'assets/counts.js').read_text().splitlines())
rows={(k,int(y)):d for k,v in data.items() for y,d in v.items()}
assert len(rows)==11320 and len(links)==193 and len(transcripts)==69
assert all(1946<=y<=2026 and k in countries and k not in d and all(t in countries and n>0 for t,n in d.items()) for (k,y),d in rows.items())
assert {k for (k,y) in rows if y==2026}==set(links)
assert set(range(1946,2027))=={y for k,y in rows}
assert rows['TUV',2026]['TWN']==4 and rows['TUV',2026]['CUB']==2
assert ('TUV',1948) not in rows and rows['AFG',2005]=={}
assert rows['JPN',2025]['PRK']==6
out={}
with open(site/'data/mentions.csv',encoding='utf-8-sig') as f:
 for r in csv.DictReader(f):
  k=(r['speaker'],int(r['year']))
  row=out.setdefault(k,{})
  if r['target']:
   assert r['target'] not in row
   row[r['target']]=int(r['mentions'])
  else:assert r['mentions']=='0'
assert out==rows
print(len(data),'speakers;',len(rows),'speeches;',sum(len(row)for row in rows.values()),'nonzero links;',sum(sum(row.values())for row in rows.values()),'mentions;',sum(not d for d in rows.values()),'zeroes. OK')

# The browser only needs the counts, geographic data and libraries.
allowed={'counts.js','centers.js','coarse.js','world.js','flags.js',
         'd3.js','projection.js','topojson.js'}
assert {p.name for p in (site/'assets').iterdir()}==allowed
assert {p.name for p in (site/'data').iterdir()}=={'mentions.csv'}
assert all(isinstance(n,int) and n>0 for row in rows.values() for n in row.values())
assert all(url.startswith('https://gadebate.un.org/') for url in links.values())
assert all('assets/'+f in (site/'index.html').read_text() for f in allowed)
assert sum(sum(row.values()) for row in rows.values())==248507
print('Count-only asset list and source links verified.')

# The automatic and manual map centers share the same modern-country list.
centers=(site/'assets/centers.js').read_text()
capitals,zones=[json.JSONDecoder().raw_decode(centers.split('const '+name+'=',1)[1])[0]
                for name in ('CAPITALS','ZONES')]
assert set(capitals)=={v[4] for v in countries.values() if len(v)>4}
assert all(ja and en and -180<=lon<=180 and -90<=lat<=90
           for ja,en,lon,lat in capitals.values())
assert set(zones.values())<=set(capitals)
assert capitals[zones['Asia/Tokyo']][:2]==['東京','Tokyo']
assert capitals[zones['America/Los_Angeles']][1]=='Washington, D.C.'
assert capitals[zones['Pacific/Funafuti']][1]=='Funafuti'
assert 'UTC' not in zones
print(len(capitals),'capitals and administrative centers;',len(zones),'time zone names. OK')
