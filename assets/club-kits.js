/* V457 what the clubs without a scanned shirt really wear in 2026/27: one line per shirt, taken from the club's
 * own launch pictures. Shirt, second colour, shorts, socks, pattern, sleeves, trim ("-" = the obvious one).
 * kit-draw.js turns a line into the cloth. No sponsor and no maker's mark is drawn. */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f();else r.Next90ClubKits=f();})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const INK={w:'f3f3f0',k:'17191d',n:'16244c',r:'cf1a2d',R:'74182f',b:'1b4fae',B:'0e6fc4',s:'7dbde6',g:'0b7d45',G:'0d4634',y:'f4d21c',a:'f4a71d',o:'f0641e',c:'eee6d2',p:'f0a3bd',v:'57328b',t:'24b1b8',e:'8c9197',d:'b7924c',l:'62c22f',m:'b9e3c9',h:'c9ccd1'};
const LINES=`
817 Al Nassr|y n b y solid - n|n c n n solid - c|w d w w solid - d
929 Al Hilal|b s b b solid - w|w s w w sash - n|n s n n solid - s
8346 Al Ahli|g w w g sleeves w w|w g g w sleeves g g|s w s s solid - w
2276 Al Ittihad|y k k y stripes:3 - k|w k w w solid - k|k d k k solid - d
793 Al Shabab|w k k w stripes:3 - k|k w k k solid - w|e w e e solid - w
8363 Al-Ettifaq|g r w g solid - r|r g r r solid - g|k e k k pin - r
18459 Al-Taawoun|y b b y solid - k|k y k k solid - y|w b w w solid - b
13033 Al Fateh|b g b b solid - g|w t w w pin - b|n s n n solid - s
21827 Al-Fayha|o n n o solid - n|w o w w solid - o|n s n n solid - s
21964 Al Hazem|y k k y solid - k|r y r r solid - y|w g w w solid - g
21829 Al Khaleej|y g g y off:g - g|g y g g off:y - y|w g w w solid - g
22028 Al Kholood|c G G c sleeves G G|r c r r solid - c|k w k k solid - w
21965 Al Riyadh|k r k k stripes:4 - r|w r w w centre:r - k|r k r r solid - k
22022 Al Qadsiah|r y r r solid - y|w r w w solid - r|n r n n sleeves r y
131746 Al Diriyah|c G c c solid - G|G c G G solid - c|e8a679 c e8a679 e8a679 solid - c
130899 Neom SC|b s b b solid - w|w s w w hoops:7 - b|5a5f6c r 5a5f6c 5a5f6c solid - r
21446 Al-Faisaly|R w R R solid - w|w R w w solid - R|k w k k solid - w
21833 Abha|w b w w chest:br - b|k w k k sleeves w w|v k v v solid - k
11431 Panetolikos|y b b y solid - b|b y b b solid - y|c d c c solid - d
2575 Iraklis|n w w n stripes:4 w w|w n w w solid - n|R w R R solid - w
132429 Kalamata|w k k w centre - k|k w k k solid - w|s w s s solid - w
11553 Aris Thessaloniki|y k k y hoops:6 - k|y k y y solid - y|B w B B solid - w
8354 Asteras Tripolis|y b y y solid - b|b y b b pin2 - y|w b w w slant - y
20043 NFC Volos|r b b r halves - w|w b w w solid - b|r w r r solid - w
21969 Kifisia FC|n w n n pin - w|w n w w solid - n|k w k k solid - w
5276 Levadiakos|G w G G pin - w|w G w w solid - G|t b t t solid - b
6790 Atromitos|w b b w shade:3 - b|s w s s solid - w|k d k k solid - d
605 PAOK Thessaloniki;PAOK;PAOK Salonika|k w k k stripes:6 - w|w k w w solid - k|b w b b solid - k
435,olympiacos Olympiacos|w r r w stripes:4 - r|w r w w solid - r|n d n n solid - d
887,aek-athens AEK Athens|y k k y stripes:3 - k|k y k k solid - y|B k B B solid - k
443,panathinaikos Panathinaikos|G w w G solid - w|w G w w chest:G - G|k G k k solid - v
1010,ofi OFI Crete|k w k k vee - w|w k w w solid - k|o k o o sleeves k k
cercle-brugge|l k k l stripes:3 - k|w l w w pin - k|k l k k solid - l
krc-genk|b 2f74e0 b b halves - w|w b w w solid - b|s w s s solid - w
gent|b n b b solid - w|w b w w solid - b|k w k k solid - w
kv-mechelen|r y k r centre - y|f0525d n n f0525d solid - n|n r n n solid - r
kv-kortrijk|r w r r solid - w|w r w w sides - r|k c k k solid - c
lommel-sk|g w g g pin - w|c d c c solid - d|n s n n solid - s
oh-leuven|w g w w solid - k|k g k k pin - g|g w g g solid - w
raal-la-louviere|g w g g solid - w|565b60 w 565b60 565b60 solid - w|w g w w solid - g
royal-antwerp|r w w r solid - w|c R c c solid - R|n d n n solid - d
sk-beveren|y b b y solid - b|b y b b solid - y|w r w w solid - r
charleroi|w k k w stripes:3 - d|d k d d solid - k|k d k k solid - w
sint-truidense|y b b y solid - b|w k w w pin k k|b y b b solid - y
standard-liege|r w r r solid - w|k r k k pin - r|69d0c0 k 69d0c0 69d0c0 solid - k
kvc-westerlo|y b b y solid - n|h o h h solid - o|n w n n sides - d
zulte-waregem|R g R R stripes:5 - w|w R w w solid - R|k w k k pin - w
ado-den-haag|y g g y stripes:5 g g|k d k k solid - d|1d4f63 y 1d4f63 1d4f63 solid - y
sc-cambuur|y b b y sleeves b b|565a60 k k 565a60 sleeves k y|w b w w solid - b
excelsior|r k k r stripes:4 k k|w r w w solid - r|n s n n solid - s
fc-groningen|w g w w quarters - g|v w v v solid - g|G w G G solid - w
fc-utrecht|r w w r sash - w|1a3c4d w 1a3c4d 1a3c4d solid - w|w b w w solid - b
fortuna-sittard|y g g y solid - g|4d1a2e p 4d1a2e 4d1a2e solid - p|w g w w solid - g
go-ahead-eagles|r y r y centre:y - y|3c5238 o 3c5238 3c5238 solid - G|c o c c solid - G
pec-zwolle|b w b b hoops:3 - w|G w G G solid - w|w b w w solid - b
sc-heerenveen|b w w b stripes:4 - w|7d2c3b w 7d2c3b 7d2c3b solid - w|w b w w solid - b
sparta-rotterdam|r w k k stripes:5 - w|1c2b2d r 1c2b2d 1c2b2d solid - w|c k c c solid - k
telstar|w n w w solid - n|1c3a62 s 1c3a62 1c3a62 solid - r|4a1622 d 4a1622 4a1622 solid - d
willem-ii|w r n n tricolour - r|r d r r solid - d|k r k k solid - r
pt-552 Marítimo|r g r r stripes:2 - w|w g w w centre:g - r|R w R R solid - w
pt-3472 Nacional|w k k w stripes:4 - y|dda75c w dda75c dda75c pin - w|v p v v solid - p
pt-12215 Santa Clara|r w w r solid - w|w s w w hoops:5 - n|b s b b hoops:5 - w
pt-21610 Estrela da Amadora|R g G R stripes:5 - w|w R w w off:G - R|s g s s chest:g - w
pt-3699 Gil Vicente|b w w b solid - r|w r w w pin - r|k p k k solid - c2257e
pt-15784 Arouca|y n n y solid - n|b s b b solid - n|k w k k solid - w
pt-21581 Casa Pia|k r k k solid - r|w k w w solid - r|a62240 bfe3ee a62240 a62240 hoops:3 - w
pt-12698 Famalicão|w n w w sleeves n d|n b n n solid - w|m d m m solid - d
pt-12216 Estoril|a b b a solid - b|t k t t solid - k|k b k k stripes:3 - d
pt-21613 Alverca|b r b b off:r - w|w r w w off:r - b|k w k k solid - w
pt-3696 Moreirense|w g w w check - g|y g y y solid - g|k g k k solid - g
pt-21607 Académico de Viseu|k w k k solid - w|w k w w solid - R|4d1430 w 4d1430 4d1430 solid - w
pt-5309 Vitória de Guimarães|w k w w sleeves k k|k w k k solid - w|y k k y sleeves k k
pt-3822 Rio Ave|g w w g stripes:2 - w|s n s s hoops:6 - n|w g w w solid - g
aberdeen|r w r r solid - w|w r w w solid - r|f2bfa4 k k f2bfa4 sides - k
dundee-fc|n w w n solid - w|s w s s solid - w|w n n w stripes:2 - d
dundee-united|o k k o sleeves k k|7e8691 w 7e8691 7e8691 solid - w|g k g g solid - o
falkirk|1a2036 w w 1a2036 solid - r|w d w w solid - d|e n e e solid - n
hibernian|g w w g sleeves w w|c g c c solid - g|9a85d2 k k 9a85d2 fade - k
kilmarnock|w b b w centre - b|y b y y solid - b|n w w n solid - w
motherwell|a R R a band:R R R|R a R R band:a - a|w R w w solid - R
rangers|b w w k pin - r|ece9cf s ece9cf ece9cf solid - s|k r k k mottle - r
st-johnstone|b w w b solid - w|y b y y slant - n|n s n n tartan k w
st-mirren|w k k w stripes:4 - k|d5b67b k k d5b67b solid - k|r w r r solid - w
agf|w n n w pin - n|n w n n pin - w|c n c c solid - n
midtjylland|k r k k pin - r|w k w w pin - k|6d4f77 w 6d4f77 6d4f77 band:w - w
nordsjaelland|r y r r solid - y|k y k k chev - y|w r w w solid - r
lugano|k w k k vee - w|w k w w solid - k|r w r r solid - w
thun|r w r r solid - w|w r w w solid - r|s w s s solid - w
cska-sofia|r w w r solid - w|w r r w solid - r|k w k k solid - w
levski|b n b b solid - w|e6c78d n n e6c78d pin - n|s w w s sleeves w n
lech-poznan|b w w b stripes:3 - w|w b w w solid - n|e k e e solid - k
jagiellonia|y r r y hoops:4 - r|c R c c solid - R|R y R R solid - y
slovan-bratislava|s w s s solid - n|w s w w solid - s|n s n n solid - s
sabah|k p k k solid - d95aa0|w p w w solid - d95aa0|d95aa0 k k d95aa0 solid - k
mjallby|y k k y solid - k|k y k k solid - y|w k w w solid - k
egnatia|G w G G solid - w|w g w w solid - g|k g k k solid - g
lincoln-red-imps|r k k r solid - k|w r w w solid - r|k r k k solid - r
crvena-zvezda|r w w r stripes:4 - w|w r r w solid - r|n r n n solid - r
brann|r w w r solid - w|w r r w solid - r|k r k k solid - r
pafos|b s b b solid - w|w b w w solid - b|k b k k solid - b
kairat|y k k y solid - k|k y k k solid - y|w k w w solid - k
riga|1f3f66 w w 1f3f66 solid - w|w n w w solid - n|k w k k solid - w
u-craiova|1d6fbd w w 1d6fbd solid - w|w B B w solid - B|k B k k solid - B
copenhagen|w b w w solid - b|b w b b solid - w|k w k k solid - w
iberia|r w r r solid - w|w r w w solid - r|n w n n solid - w
kups|y k k y solid - k|k y k k solid - y|w y w w solid - y
inter-escaldes|b k k b stripes:3 - w|w b w w solid - b|k b k k solid - b
kauno-zalgiris|g w w g solid - w|w g g w solid - g|k g k k solid - g
omonoia|g w w g solid - w|w g g w solid - g|k g k k solid - g
hapoel-beer-sheva|r w w r solid - w|w r r w solid - r|k r k k solid - r
ararat-armenia|r b b r solid - b|w b w w solid - b|k w k k solid - w
viking|n w w n solid - w|w n n w solid - n|r w r r solid - w
~ Dynamo Dresden|y k k y solid - k|k y k k solid - y|w y w w solid - y
~ Hertha BSC;Hertha Berlin|b w b b stripes:5 - w|w b w w solid - b|k b k k solid - b
~ Darmstadt;Darmstadt 98;SV Darmstadt 98|b w b b solid - w|w b w w solid - b|o w o o solid - w
~ Kaiserslautern;1. FC Kaiserslautern|r w r r solid - w|w r w w solid - r|k r k k solid - r
~ Holstein Kiel|b w w r solid - w|w b w w solid - b|k b k k solid - b
~ Bochum;VfL Bochum|b w b b solid - w|w b w w solid - b|k b k k solid - b
~ Fleetwood Town|r w w r sleeves w w|k r k k solid - r|w r w w solid - r
~ Bradford City|a R k k stripes:3 R R|w R w w solid - R|n a n n solid - a
~ Notts County|k w k k stripes:3 - w|p k p p solid - k|w k w w solid - k
~ Barnet|a k k a solid - k|k a k k solid - a|w a w w solid - a
~ Crewe Alexandra|r w w r solid - w|w r w w solid - r|n w n n solid - w
~ Plymouth Argyle|G w w G pin - w|w s w w solid - n|k G k k solid - G
~ AFC Fylde|w b w w solid - r|y k k y pin k k|n w n n solid - w
~ Luton Town|o k k o sleeves k w|w n w w solid - n|322c4c o 322c4c 322c4c solid - o
~ Barrow|w k k w stripes:5 - k|y k k y solid - k|b w b b solid - w
~ Kidderminster Harriers|r w r r solid - w|w r w w solid - r|y k k y solid - k
~ Dover;Dover Athletic|w k k w solid - k|k w k k solid - w|s w s s solid - w
~ Leicester City;Leicester|b w w b solid - d|w b w w solid - b|k d k k solid - d
~ Salisbury|w k k w solid - k|r w r r solid - w|k w k k solid - w
~ Blackpool|o w w o solid - w|w o o w solid - o|k o k k solid - o
~ Guiseley|w n n w solid - n|y b b y solid - b|n w n n solid - w
~ Plymouth Parkway|y b b y solid - b|b y b b solid - y|w b w w solid - b
~ Wimborne Town|k w k k stripes:4 - w|y k k y solid - k|w k w w solid - k
~ Real Zaragoza;Zaragoza|w b b w solid - b|r w r r solid - w|n y n n solid - y
~ Granada|r w b r hoops:4 - w|w r w w solid - r|k r k k solid - r
~ Girona|r w r r stripes:4 - w|w r w w solid - r|n r n n solid - r
~ Cádiz|y b b y solid - b|b y b b solid - y|w b w w solid - b
~ Sporting Gijón;Real Sporting|r w b r stripes:4 - w|w r w w solid - r|n w n n solid - w
~ Tenerife|w b b w solid - b|b w b b solid - w|k w k k solid - w
~ Castellón|w k k w stripes:4 - k|k w k k solid - w|o k o o solid - k
~ Albacete|w b w w solid - b|b w b b solid - w|k w k k solid - w
~ FC Andorra;Andorra|b y r b tricolour - r|w b w w solid - b|k y k k solid - y
~ CD Mirandés;Mirandés|r k k r solid - k|w r w w solid - r|k r k k solid - r
~ Cartagena;FC Cartagena|w k k w stripes:4 - k|k w k k solid - w|r w r r solid - w
~ Rayo Majadahonda|w r w w sash - r|k r k k solid - r|r w r r solid - w
~ Zamora|r w w r solid - w|w r w w solid - r|k r k k solid - r
~ CE Europa|w b b w vee - b|b w b b solid - w|k w k k solid - w
~ Sant Andreu|y r r y stripes:4 - r|w r w w solid - r|k y k k solid - y
~ Real Ávila|r b b r solid - b|w r w w solid - r|b w b b solid - w
~ Reus|r k k r solid - k|w r w w solid - r|k r k k solid - r
~ Antequera|w g g w solid - g|g w g g solid - w|k g k k solid - g
~ Arosa SC;Arosa|y k k y solid - k|w y w w solid - y|k y k k solid - y
~ Montpellier|n o n n off:o - w|o w o o solid - w|w o w w vee - o
~ Saint-Étienne;St Etienne|g w w g solid - w|w g w w solid - g|k g k k solid - g
~ Nantes|y g y y solid - g|k g k k solid - g|w y w w solid - y
~ Reims;Stade de Reims|r w w r sleeves w w|w d w w solid - d|k w k k solid - w
~ Clermont Foot;Clermont|R n n R stripes:3 - s|f6d7de n n f6d7de solid - n|k c k k solid - c
~ Nancy;AS Nancy|w r w w pin - r|r w r r solid - w|n p n n solid - p
~ Sochaux|y b b y solid - n|b y b b solid - y|w b w w solid - b
~ Annecy FC;Annecy|r w r r solid - w|w r w w solid - r|k r k k solid - r
~ Red Star|w g g w centre - g|k g k k solid - g|r w r r solid - w
~ Nîmes|r w w r solid - w|w r w w solid - r|g w g g solid - w
~ Orléans|y r r y solid - r|w r w w solid - r|r y r r solid - y
~ Cannes|r w w r solid - w|w r w w solid - r|k r k k solid - r
~ Versailles;FC Versailles|b w w b solid - w|w b w w solid - b|r w r r solid - w
~ Concarneau|r b b r solid - b|w b w w solid - b|b r b b solid - r
~ Quevilly;Quevilly-Rouen|r y r r solid - y|w r w w solid - r|k y k k solid - y
~ Rouen|r w r r solid - w|w r w w solid - r|k r k k solid - r
~ Valenciennes|r w r r solid - w|w r w w solid - r|k r k k solid - r
~ Épinal|b y b b solid - y|w b w w solid - b|y b y y solid - b
~ Bourg en Bresse Péronnas;Bourg-Péronnas|b w b b solid - w|w b w w solid - b|k b k k solid - b
~ FC Fleury 91|r w k r solid - w|w r w w solid - r|k r k k solid - r
~ Chambly|r b b r solid - b|w b w w solid - b|b r b b solid - r
~ Racing Besançon|b w b b solid - w|w b w w solid - b|r w r r solid - w
~ Racing Club de France|s w w s hoops:4 - w|w s w w solid - s|n s n n solid - s
~ Aviron Bayonnais FC|s w w s solid - w|w s w w solid - s|k s k k solid - s
~ Stade Bordelais|k r k k solid - r|w k w w solid - k|r k r r solid - k
~ Thaon|b w b b solid - w|w b w w solid - b|r w r r solid - w
~ Palermo|p k k p solid - k|w p w w solid - p|3b3134 p 3b3134 3b3134 solid - p
~ Cremonese|e r e e stripes:3 - r|w r w w solid - r|n d n n solid - d
`;
const fold=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ı/g,'i').replace(/[^a-z0-9]+/g,'');
const ink=c=>parseInt(INK[c]||c,16),luma=n=>(.2126*(n>>16&255)+.7152*(n>>8&255)+.0722*(n&255))/255;
/* how much of the cloth the second colour covers: the pair of shirts is chosen by what the eye really sees */
const SHARE={stripes:.45,hoops:.42,halves:.5,quarters:.48,check:.48,tricolour:.5,centre:.3,band:.24,chest:.08,vee:.13,sash:.28,shade:.3,sides:.14,off:.12,pin:.06,pin2:.12,slant:.08,mottle:.3,tartan:.3,fade:.35,chev:.05};
function kit(line,variant){const [shirt,second,shorts,socks,pattern,sleeve,trim]=line.trim().split(/\s+/),[style,arg]=pattern.split(':'),s=ink(shirt),b=ink(second),share=SHARE[style]||0;
 return{variant,shirt:s,stripe:b,shorts:ink(shorts),socks:ink(socks),number:luma(s)*(1-share)+luma(b)*share>.52?0x15191e:0xffffff,style,
  collar:trim==='-'?b:ink(trim),palette:share?[{color:s,weight:1-share},{color:b,weight:share}]:[{color:s,weight:1}],
  draw:{style,arg:arg||null,sleeve:sleeve==='-'?null:ink(sleeve),trim:trim==='-'?b:ink(trim),tint:arg&&!/^\d+$/.test(arg)?(INK[arg]||arg.length>2?ink(arg):null):null}};}
const byId=new Map(),byName=new Map();
for(const row of LINES.trim().split('\n')){const parts=row.split('|'),head=parts[0],space=head.indexOf(' '),keys=(space<0?head:head.slice(0,space)).split(','),names=space<0?[]:head.slice(space+1).split(';'),kits=['home','away','third'].map((v,i)=>kit(parts[i+1],v)),guest=keys.find(k=>/^\d+$/.test(k)),entry={kits,logo:guest?'assets/logos/guest/'+guest+'.png':null,name:names[0]||null};
 for(const k of keys)if(k!=='~')byId.set(k,entry);for(const n of names)byName.set(fold(n),entry);}
/* the same club under the spelling of another source: only the word everybody drops is ignored */
const bare=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ı/g,'i').replace(/[^a-z0-9]+/g,' ').replace(/\b(?:al|fc|sfc|sc|nfc|club|saudi|ksa|pae|afc|cf|ac|as|us)\b/g,'').replace(/ /g,'');
const byBare=new Map();for(const [n,e]of byName){const b=bare(e.name&&fold(e.name)===n?e.name:n);if(b.length>3&&!byBare.has(b))byBare.set(b,e);}
function find(team){if(!team)return null;const id=team.id,name=typeof team==='string'?team:team.name;return(id&&byId.get(String(id)))||byName.get(fold(name))||byBare.get(bare(name))||null;}
return{find,kit,ids:()=>[...byId.keys()],size:()=>new Set([...byId.values(),...byName.values()]).size};});
