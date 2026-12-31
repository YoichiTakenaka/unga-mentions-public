"""Rebuild the static counts from UNGDC TXT (ZIP or folder) and the 2026 UN statements."""
from pathlib import Path
from collections import Counter,defaultdict
from urllib.request import Request,urlopen
import csv,sys,re,json,unicodedata,zipfile,subprocess,time

HERE=Path(__file__).resolve().parent
countries=json.loads((HERE/'countries.json').read_text())
aliases=json.loads((HERE/'aliases.json').read_text())
def flatten(s):
    s=s.translate(str.maketrans({d:' ' for d in '–—‐‑−…'})).replace('&',' and ').replace('ı','i')
    s=s.replace('’',"'").replace('‘',"'")
    return unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode()
def norm(s):
    return ' '.join(re.findall('[a-z]+',flatten(s).lower()))

# Longest contiguous phrase wins. Capitalization matters for abbreviations.
acronyms={}
rules=defaultdict(dict)
for uid in [*countries,'-']:
    for name in ([countries[uid][1]] if uid!='-' else [])+aliases.get(uid,[]):
        if name.isupper():
            acronyms[name.replace('.','')]=uid
            continue
        key=norm(name)
        rules[key.split()[0]][key]=uid
special=re.compile(r'(?<![a-zA-Z])(?:'+ '|'.join(r'\.?'.join(a)+r'\.?' for a in sorted(acronyms,key=len,reverse=True))+r')(?![a-zA-Z])')
def abbr(m):
    ab=m[0].replace('.','')
    return ' xx'+acronyms[ab].lower()+' '
for uid in acronyms.values():rules['xx'+uid.lower()]['xx'+uid.lower()]=uid
by_first={w:[(k.split(),d[k]) for k in sorted(d,key=len,reverse=True)] for w,d in rules.items()}

def count(src,txt):
    txt=re.sub(r'https?://\S+',' ',txt.replace('\u00ad',''))
    txt=re.sub(r'(?<=[a-z])-\s*\n\s*(?=[a-z])','',txt)
    txt=flatten(txt)
    if txt[:2500].isupper():txt=re.sub(r'\bUS\b','us',txt)
    txt=re.sub(r'\bU\.?S\.?\s*(?:\$|[Dd]ollars?\b|[Dd]\b)', ' currency ',txt)
    txt=special.sub(abbr,txt)
    words=re.findall('[a-z]+',txt.lower())
    result=Counter(uid for uid,_,_ in find_mentions(src,words))
    return dict(sorted(result.items(),key=lambda kv:(-kv[1],kv[0])))

def find_mentions(src,words):
    skip=0
    for i,w in enumerate(words):
        if i<skip:continue
        for parts,uid in by_first.get(w,()):
            n=len(parts)
            if n>1 and words[i:i+n]!=parts:continue
            skip=i+n
            if uid!='-' and uid!=src:yield uid,i,skip
            break

def corpus(path):
    if path.is_dir():
        files=((p.name,p.read_bytes) for p in path.rglob('*.txt'))
    else:
        archive=zipfile.ZipFile(path)
        files=((Path(k).name,lambda k=k:archive.read(k)) for k in archive.namelist())
    for name,read in files:
        m=re.fullmatch(r'([A-Z]{3})_\d+_(\d{4})\.txt',name)
        if not m:continue
        src,year=m[1],int(m[2])
        if year>2025:continue
        if src=='RUS' and year<=1991:src='SUN'
        if src=='YUG' and year>=2003:src='SCG'
        yield src,year,read().decode('utf-8-sig')

def get(url,post=False):
    time.sleep(.32)
    return urlopen(Request(url,data=b'' if post else None),timeout=60).read()

def more(cache):
    if cache.resolve().is_relative_to(HERE.parent):
        raise ValueError("Use a private cache directory outside the web project.")
    cache.mkdir(exist_ok=True,parents=True)
    for year,src,kind,url in list(csv.reader((HERE/'sources.csv').open()))[1:]:
        path=cache/(year+'-'+src+'.txt')
        if not path.exists():
            if kind=='statement':
                raw=subprocess.run(['pdftotext','-','-'],input=get(url),capture_output=True,check=True).stdout
            else:
                origin='https://gadebate.un.org'
                prep=re.search('data-prepare-url="([^"]+)"',get(url).decode())[1]
                signed=json.loads(get(origin+prep,True))['url']
                raw=get(origin+signed)
            if len(raw)<1300:raise ValueError(url)
            path.write_bytes(raw)
        txt=path.read_text(encoding='utf8')
        if kind=='transcript':
            txt=txt.split('may contain errors]')[-1].strip()
            txt=re.split(r'(?i)on behalf of the (?:general )?assembly,? i (?:wish|would like) to thank|\nI thank the (?:chair of delegation|minister for foreign affairs|representative) of |\nI will now deliver my closing',txt)[0]
            txt=re.sub(r'(?is)^.{0,350}?(?:invite (?:him|her) to address the assembly|invite (?:him|her) to take the floor)\.', '',txt)
        assert len(txt)>1250,src
        yield src,int(year),txt

def build(records):
    allcounts=defaultdict(dict)
    for uid,year,txt in records:
        assert uid in countries and year not in allcounts[uid],(uid,year)
        allcounts[uid][year]=count(uid,txt)
    return dict(sorted(allcounts.items()))

def main():
    if len(sys.argv)!=3:sys.exit('python tools/build.py path/to/UNGDC.zip path/to/cache')
    def rows():
        yield from corpus(Path(sys.argv[1]))
        yield from more(Path(sys.argv[2]))
    data=build(rows())
    print(len(data),'speakers',sum(map(len,data.values())),'speeches')
    assert sum(len(row) for row in data.values())==11320, 'Check the input corpus version'
    assert all(any(y in row for row in data.values()) for y in range(1946,2027))
    assert sum(2026 in row for row in data.values())==193
    records=list(csv.DictReader((HERE/'sources.csv').open()))
    kinds=[r['speaker'] for r in records if r['type']=='transcript']
    links={r['speaker']:r['url'] for r in records}
    with (HERE.parent/'data'/'mentions.csv').open('w',encoding='utf-8-sig',newline='') as output:
        w=csv.writer(output)
        w.writerow(['year','speaker','target','mentions','source'])
        for year in range(1946,2027):
            for src,d in data.items():
                if year not in d:continue
                source=('UNGDC' if year<2026 else 'UN_auto_transcript' if src in kinds else 'UN_statement')
                for k,n in (d[year] or {'':0}).items():
                    w.writerow([year,src,k,n,source])
    with (HERE.parent/'assets'/'counts.js').open('w',encoding='utf8') as out:
        for key,val in [('COUNTRIES',countries),('COUNTS',data),('TRANSCRIPTS',kinds),('LINKS',links)]:
            out.write('const '+key+'='+json.dumps(val,ensure_ascii=False,separators=(',',':'))+';\n')
if __name__=='__main__':main()
