"""python tools/history-data.py /path/to/player-scores.zip
David Cariboo / Transfermarkt player-scores on Kaggle, released 2026-09-05.
Only domestic league appearances. Never substitute missing minutes with starts.
"""
import csv,zipfile,io,json,collections,sys,base64,gzip,os
def archive(f):
    with open('assets/quiz/'+f+'.json') as src:return json.loads(gzip.decompress(base64.b64decode(json.load(src))))
def players(path):
    z=zipfile.ZipFile(path)
    def rows(f):return csv.DictReader(io.TextIOWrapper(z.open(f+'.csv'),encoding='utf-8-sig'))
    games={g['game_id']:int(g['season']) for g in rows('games') if g['competition_id'] in 'TR1 GB1 L1 FR1 IT1 ES1'.split() and 2012<=int(g['season'])<=2025 and g['competition_type']=='domestic_league'}
    p=collections.defaultdict(dict)
    for a in rows('appearances'):
     y=games.get(a['game_id'])
     if not y: continue
     r=p[a['player_id']].setdefault(y,[0]*5)
     for i,k in enumerate(['goals','assists','minutes_played','yellow_cards']):r[i]+=int(a[k] or 0)
     r[4]+=1
    names={v['player_id']:v['name'] for v in rows('players')}
    best=sorted(p,key=lambda i:-sum(v[0]+v[1] for v in p[i].values()))[:225]
    for i in ['8198','68290','238223','68735','315779','337374','861410','878640','74842','44352','3139','356177','315058','452967','730861','196102','102673','462250','598045','31260','190685','38253','456483','50202','71271']:
     if i in p and i not in best:best.append(i)
    import unicodedata
    featured={'kenan yildiz','arda guler','kerem akturkoglu','can uzun','hakan calhanoglu','arda turan','mesut ozil','ilkay gundogan','neymar','lamine yamal','jude bellingham','jamal musiala','bukayo saka','vinicius junior','florian wirtz','mauro icardi','victor osimhen','anderson talisca','edin dzeko','baris alper yilmaz','rafa silva','paul onuachu','yusuf yazici','cengiz under','oguz aydin','semedo','oguzhan ozyakup','alex de souza','ricardo quaresma','robert lewandowski','oleg shatov'}
    for i,name in names.items():
        normalized=unicodedata.normalize('NFKD',name.lower().replace('ı','i')).encode('ascii','ignore').decode()
        if i in p and normalized in featured and i not in best:best.append(i)
    o={names[i]:p[i] for i in best if i in names}
    births={v['name']:v['date_of_birth'] for v in rows('players') if v['player_id'] in best}
    return o,births
def export(o,births):
    faces={p['n']:p['img'] for p in archive('players') if p['n'] in o and p.get('img') and os.path.isfile(p['img'])}
    f=archive('facts')
    trophies={k:[[year+1,team] for c,year,team in f['titles'] if k==c and start<=year<=2024] for k,start in zip('TUR-SL ENG-PL ESP-LL ITA-SA FRA-L1 DEU-BL UEFA-CL'.split(),[1960,1992,1995,1995,1995,1963,1955])}
    trophies['TUR-SL'][:0]=[[1959,'Fenerbahçe'],[1960,'Beşiktaş']]
    crests=archive('crests')
    for n in ('Leicester City','Blackburn Rovers','Leeds United','Burnley','Swansea City','West Bromwich Albion','Norwich City','Stoke City','Southampton','Watford','Sheffield United','Birmingham City','Cardiff City','Derby County','Wolverhampton Wanderers','West Ham United'):
        if n in crests and n not in f['logos']:
            b=archive('crest-'+str(crests[n][1])).get(n)
            if b:f['logos'][n]='data:image/webp;base64,'+b
    import urllib.request
    with urllib.request.urlopen('https://upload.wikimedia.org/wikipedia/en/thumb/3/3c/Bursaspor_logo.svg/250px-Bursaspor_logo.svg.png',timeout=20) as img:
        f['logos']['Bursaspor']='data:image/png;base64,'+base64.b64encode(img.read()).decode()
    with open('assets/history-data.json' ,'w') as dst:json.dump(dict(players=o,births=births,faces=faces,titles=trophies,logos=f['logos']),dst,ensure_ascii=False,separators=(',',':'))
if __name__=='__main__':export(*players(sys.argv[1]))
