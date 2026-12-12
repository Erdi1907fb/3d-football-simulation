"""Run from repo root. python tools/quiz-data.py CACHE [--download]. Requires duckdb."""
import sys, json, csv, gzip, base64, re, unicodedata, hashlib, zipfile, tarfile, urllib.request
from pathlib import Path
from collections import defaultdict, Counter
import duckdb
root=Path(sys.argv[1]).resolve()
root.mkdir(parents=True,exist_ok=True)
out=Path('assets/quiz')
out.mkdir(exist_ok=True)
def read(p): return json.loads(Path(p).read_text())
if '--download' in sys.argv:
    release=json.load(urllib.request.urlopen('https://api.github.com/repos/florentfougeres/OpenFootballBase-Data/releases/latest'))
    if not (root/'version').exists() or (root/'version').read_text()!=release['tag_name']:
        asset=next(a for a in release['assets'] if a['name']=='openfootballbase-data.tar.gz')
        urllib.request.urlretrieve(asset['browser_download_url'],root/'of.tar.gz')
        if asset.get('digest') and asset['digest']!='sha256:'+hashlib.sha256((root/'of.tar.gz').read_bytes()).hexdigest(): raise ValueError('digest')
        with tarfile.open(root/'of.tar.gz') as t:t.extractall(root,filter='data')
        (root/'version').write_text(release['tag_name'])
    for repo in ['jfjelstul/worldcup','lipis/flag-icons']:
        if not (root/(repo.split('/')[1]+'-HEAD')).exists():
            urllib.request.urlretrieve('https://codeload.github.com/'+repo+'/zip/HEAD',root/'source.zip')
            with zipfile.ZipFile(root/'source.zip') as z:z.extractall(root)
db=duckdb.connect()
db.execute("SET threads=3")
manifest=read(root/'manifest.json')
assert manifest['schema_version']==49
for table in 'player_profile career national club competition match squad award winner birth national_title transfer coach top_scorer stat_club national_team'.split():
    files=sorted(str(p) for p in (root/table).glob('*.parquet') if str(p.relative_to(root)) in json.dumps(manifest))
    if not files:raise ValueError(table)
    db.read_parquet(files).create_view('q_'+table)
def query(sql):return db.execute(sql).fetchall()
def norm(s):return re.sub('[^a-z0-9]','',unicodedata.normalize('NFKD',s.lower().replace('ı','i')))
def save(key,val):
    body=json.dumps(val,ensure_ascii=False,separators=(',',':')).encode()
    (out/(key+'.json')).write_text(json.dumps(base64.b64encode(gzip.compress(body,mtime=0)).decode()))
    print(key,len(val),len(body))
flags={};geo={}
for f in read(root/'flag-icons-HEAD/country.json'):
    k=f['code']
    if f['iso'] or k.startswith('gb-'):
        geo[k]=[f['name'],f.get('continent','Europe')]
        flags[k]='data:image/svg+xml;base64,'+base64.b64encode((root/'flag-icons-HEAD'/f['flag_4x3']).read_bytes()).decode()
save('flags',flags)
logos={}
leaguesByClub={}
kits={}
kitdata=json.JSONDecoder().raw_decode(Path('assets/kit-manifest.js').read_text().split('function(){return ')[1])[0]['teams']
for t in json.JSONDecoder().raw_decode(Path('assets/catalog.js').read_text().split('const all=')[1])[0]:
    leaguesByClub[t['name']]=t.get('league')
    home=kitdata.get(t['id'],{}).get('variants',{}).get('home',{})
    path=home.get('texture','')
    if home.get('layout')=='fm26' and path.startswith('assets/kits/2026-27/') and Path(path).is_file():kits[t['name']]=path
    if t.get('logo') and Path(t['logo']).is_file() and not t.get('national'):logos[t['name']]=t['logo']
comp=dict(query("select code,name_en from q_competition where name_en not like '%other divisions%'"))
comp.update(WORLD_CUP='World Cup',EURO='EURO',AFCON='Africa Cup of Nations',COPA_AMERICA='Copa América',ASIAN_CUP='Asian Cup',GOLD_CUP='Gold Cup',CONFEDERATIONS_CUP='Confederations Cup')
titles=query("select competition,season_start,winner_name from q_winner where season_start<=2024 and winner_name is not null qualify count(*) over(partition by competition,season_start)=1")
titles=[list(t) for t in titles if t[0] in comp and len(t[2])<47]
wins=defaultdict(set)
for code,y,team,q in query("select distinct competition,year,team,player_qid from q_national_title where year<=2025 order by 1,2,3"):
    if [code,y,team] not in titles:titles.append([code,y,team])
    if q:wins[q].add(code)
awards=query("select award,year,player_name,player_qid from q_award where rank=1 and year<=2025 and award not in ('FIFPRO_WORLD_XI','UEFA_TEAM_OF_THE_YEAR') qualify count(*) over(partition by award,year)=1 order by year,award")
medals=Counter(q for a,y,n,q in awards)
photos={};seen=set()
for p in read('assets/faces/player-portraits.json')['players'].values():
    if p.get('dateOfBirth') and p.get('path') and Path(p['path']).is_file():
        key=(norm(p['name']),p['dateOfBirth'])
        photos[key]=None if key in seen and photos[key]!=p["path"] else p['path']
        seen.add(key)
people={}
sql="""with seniors as (select player_qid,team_name,caps,goals from q_national where caps between 1 and 250 and goals between 0 and 160 and regexp_matches(team_link,'national football team$') qualify row_number() over(partition by player_qid order by caps desc,team_name)=1),
s as (select player_qid,mode(position order by season desc,position) pos,mode(nat_flag order by season desc,nat_flag) flag,string_agg(distinct competition,',' order by competition) leagues,count(*) seasons from q_squad where confidence='attested' and season<='2025/26' group by player_qid)
select p.player_qid,p.player,birth_date,height_cm,team_name,caps,goals,pos,flag,leagues,coalesce(seasons,0) from q_player_profile p join q_birth using(player_qid) left join seniors using(player_qid) left join s using(player_qid)
where birth_date is not null and length(p.player)<35 and (caps>=5 or seasons>=3)"""
for q,n,b,h,nat,c,g,pos,flag,leagues,k in query(sql):
    pic=photos.get((norm(n),str(b)))
    fame=(c or 0)+2*(g or 0)+k*3+medals[q]*40+len(wins[q])*26+bool(pic)*58
    people[q]=dict(id=q,n=n,b=str(b),h=h if h and 145<=h<=212 else None,nat=nat,c=c,g=g,pos=pos,f=flag if flag in flags else None,l=sorted(set((leagues or '').split(','))&set(comp)),img=pic,stars=min(100,round(fame/2.5)),titles=sorted(wins[q]),a=medals[q],path=[])
for q,y,club,apps,goals in query('select player_qid,start_year,club_name,apps,goals from q_career where start_year between 1900 and 2026 and apps>0 and club_name is not null order by player_qid,seq'):
    if q in people:people[q]['path'].append([y,club,apps,goals])
people=sorted([p for p in people.values() if p['path']],key=lambda p:(-p['stars'],p['id']))[:12500]
index={p['id']:p for p in people}
for q,y,club,num,code in query("select player_qid,season,club,shirt_number,competition from q_squad where confidence='attested' and shirt_number between 1 and 99 and season<'2026' qualify count(*) over(partition by season,club,shirt_number)=1 order by season desc,club"):
    if q in index and code in comp:index[q].setdefault('shirt',[y,club,num,code])
for q,club,y,m,g,a in query("""select player_qid,club,season,apps,goals,assists from q_stat_club where competition_group='League' and apps between 10 and 48 and goals between 0 and 55 and regexp_matches(season,'^[12][0-9]{3}') and season<'2025' and club is not null qualify count(*) over(partition by player_qid,season,club)=1 order by goals desc,apps desc,season desc,club"""):
    if q in index:index[q].setdefault('best',[club,y,m,g,a])
scorers=[row for row in query("select competition,season,player_name,player_qid,goals from q_top_scorer where rank=1 and player_name is not null and season<'2025' and goals>0 qualify count(*) over(partition by competition,season)=1 order by competition,season") if row[0] in comp]
for q,y in query("select player_qid,max(season) from q_squad where confidence='attested' and season<='2025/26' group by player_qid"):
    if q in index:index[q]['last']=y
save('players',people)
print('stats',sum('best' in p for p in people),'scorers',len(scorers))
print('portraits',sum(bool(p['img']) for p in people))
clubs=query("select wikidata_qid,name_en,country_iso,city,stadium,founded from q_club where wikidata_qid is not null and name_en is not null and length(name_en)<40 and (has_squads or stadium is not null or league is not null) order by 1")
transfers=query("""select player_qid,player,season,from_club,to_club,fee_currency,fee_amount,source_title from q_transfer
where kind='transfer' and player_qid is not null and player is not null and fee_eur>=2000000 and fee_amount>0 and fee_currency in ('EUR','GBP') and from_club<>to_club and season<'2026'
qualify count(*) over(partition by from_club,to_club,season)=1 order by fee_eur desc,player_qid""")
coaches=query("select coach_qid,coach_name,club,cast(start_date as varchar) from q_coach where start_date is not null and coach_qid is not null order by 4,1")
matches=query("""select competition,cast(match_date as varchar),home_name,away_name,ft_home,ft_away,round,ground,referee,ht_home,ht_away from q_match where ft_home between 0 and 15 and ft_away between 0 and 15 and match_date between '1955-01-01' and '2026-06-30' and home_name<>away_name and (competition in ('UEFA-CL','UEFA-EL','UEFA-ECL','ENG-PL','ESP-LL','FRA-L1','ITA-SA','DEU-BL','TUR-SL','BRA-SA') or round='Final') and (round='Final' or match_date>='2014-07-01') qualify count(*) over(partition by competition,match_date,home_name,away_name)=1 order by 2 desc,1,3""")
save('matches',[m for m in matches if m[0] in comp])
def rows(t):
    with open(root/('worldcup-HEAD/data-csv/'+t+'.csv')) as f:
        for r in csv.DictReader(f):
            if "Men's" in r['tournament_name']:yield r
def fullname(r):return ' '.join(x for x in [r['given_name'],r['family_name']] if x!='not applicable')
xis=defaultdict(list)
for r in rows('player_appearances'):
    if r['starter']=='1':xis[r['match_id'],r['team_name']].append([fullname(r),r['position_code'],r['shirt_number'],r['player_id']])
goals=defaultdict(list)
for r in rows('goals'):
    if r['own_goal']=='0':goals[r['match_id']].append([fullname(r),r['minute_label'],r['team_name'],r['player_id']])
wc=[]
for r in rows('matches'):
    h,a=r['home_team_name'],r['away_team_name'];i=r['match_id']
    wc.append([i,r['match_date'],h,a,r['home_team_score'],r['away_team_score'],r['stadium_name'],r['city_name'],r['stage_name'],xis[i,h],xis[i,a],goals[i]])
save('world',wc)
national=set(read("assets/national-transfermarkt.json")["teams"])
logos={k:v for k,v in logos.items() if k not in national}
teams=query("select name,fifa_code,split_part(confederation,' ',1),most_caps,top_scorer,home_stadium,revid from q_national_team where fifa_code is not null and name is not null and length(fifa_code)=3 and split_part(confederation,' ',1) in ('UEFA','CONMEBOL','CONCACAF','CAF','AFC','OFC') qualify count(*) over(partition by fifa_code)=1 order by fifa_code")
print('teams',len(teams))
save('facts',dict(catalogLeagues={n:leaguesByClub[n] for n in logos},version=(root/'version').read_text().strip() if (root/'version').exists() else 'data-1.46.3',teams=teams,kits=kits,scorers=scorers,date=manifest['generated_at'][:10],geo=geo,logos=logos,comp=comp,titles=titles,awards=awards,clubs=clubs,transfers=transfers,coaches=coaches,hosts=[[r['year'],r['host_country'],r['winner']] for r in rows('tournaments')]))
print('clubs logos comps titles awards transfers coaches',*[len(x) for x in [clubs,logos,comp,titles,awards,transfers,coaches]])
