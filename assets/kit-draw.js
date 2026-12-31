/* V457 cloth for the clubs that have no scanned shirt. Paints the same 1024 sheet the scans use (front, back,
 * sleeves, shorts, socks), so every studio dresses the player the same way: real colours, the season's pattern,
 * collar, cuffs, seams and the club's own crest on chest and shorts. */
(function(r,f){if(typeof module==='object'&&module.exports)module.exports=f();else r.Next90KitDraw=f();})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
const S=1024,FRONT={x:351,y:578,w:322,h:446},BACK={x:351,y:96,w:322,h:478},SHORTS=[[0,770,360,254],[664,770,360,254]],SOCKS=[[0,424,240,286],[768,424,256,286]],SLEEVES=[[0,0,351,322],[673,0,351,322]];
const hex=n=>'#'+(Number(n)&0xffffff).toString(16).padStart(6,'0'),luma=n=>(.2126*(n>>16&255)+.7152*(n>>8&255)+.0722*(n&255))/255;
const mix=(a,b,t)=>[16,8,0].reduce((o,s)=>o|Math.round((a>>s&255)*(1-t)+(b>>s&255)*t)<<s,0);
function pattern(c,box,kit,back){const d=kit.draw||{},{x,y,w,h}=box,m=x+w/2,style=d.style||kit.style||'solid',second=hex(kit.stripe),tint=d.tint!=null?hex(d.tint):second,n=Number(d.arg)||0,bar=(px,pw,col=second)=>{c.fillStyle=col;c.fillRect(px,y,pw,h);},row=(py,ph,col=second)=>{c.fillStyle=col;c.fillRect(x,py,w,ph);},poly=(pts,col=second)=>{c.fillStyle=col;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.fill();},line=(pts,lw,col=second)=>{c.strokeStyle=col;c.lineWidth=lw;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke();};
 // the visible chest is the middle 230 px of the panel; bands are laid out from its centre so left and right always agree
 const stripes=k=>{const p=230/k,q=p/2;for(let i=-Math.ceil(k);i<=k;i++)bar(m+(i+(k%2?0:.5))*p-q/2,q);};
 const top=back?y+h:y,down=back?-1:1,at=t=>top+down*t*h,side=back?-1:1;/* the back lies on its head in the sheet */
 if(style==='stripes')stripes(n||4);
 else if(style==='centre')bar(m-(n||38),(n||38)*2,tint);
 else if(style==='halves')bar(back?x:m,w/2);
 else if(style==='tricolour'){const p=230/4;for(let i=-4;i<=4;i++)bar(m+i*p-p/2,p,i%2?hex(kit.shirt):(i/2&1)?second:hex(kit.shorts));if(kit.shorts===kit.shirt)for(let i=-3;i<=3;i+=2)bar(m+i*p-p/3,p*.66,tint);}
 else if(style==='quarters'){c.fillStyle=second;for(const [a,b] of [[0,0],[1,1],[2,0]])c.fillRect(x+a*w/3,b?y+h/2:y,w/3,h/2);}
 else if(style==='check'){const p=38;c.fillStyle=second;for(let i=-5;i<5;i++)for(let j=0;j<14;j++)if((i+j)&1)c.fillRect(m+i*p,y+j*p,p,p);}
 else if(style==='hoops'){const k=n||5,p=h/k/1.0;for(let i=0;i<k;i++)row(y+(i+.28)*p,p*.46);}
 else if(style==='band')row(Math.min(at(.34),at(.52)),h*.18,tint);
 else if(style==='chest'){const a=Math.min(at(.27),at(.33));poly(back?[[x,a],[x+w,a],[x+w,a+16],[x,a+16]]:[[x,a-14],[m,a+18],[x+w,a-14],[x+w,a+2],[m,a+34],[x,a+2]],tint);if(d.arg==='br')poly(back?[[x,a+16],[x+w,a+16],[x+w,a+28],[x,a+28]]:[[x,a+2],[m,a+34],[x+w,a+2],[x+w,a+16],[m,a+48],[x,a+16]],'#d3202f');}
 else if(style==='vee'||style==='chev'){const a=at(.10),b=at(.34),t=down*h*(style==='chev'?.02:.13);if(!back)for(const o of style==='chev'?[0,.12,.24,.36]:[0])poly([[x,a+o*h],[m,b+o*h],[x+w,a+o*h],[x+w,a+t+o*h],[m,b+t+o*h],[x,a+t+o*h]]);}
 else if(style==='sash')poly([[m-side*150,at(0)],[m-side*62,at(0)],[m+side*150,at(1)],[m+side*62,at(1)]]);
 else if(style==='pin'||style==='pin2'){for(let i=-6;i<=6;i++){if(style==='pin')bar(m+i*25-1.4,2.8,tint);else if(i%2){bar(m+i*25-5,3,tint);bar(m+i*25+3,3,tint);}}}
 else if(style==='slant'){for(let i=-9;i<=9;i++)line([[m+i*52-90,y],[m+i*52+90,y+h]],3);}
 else if(style==='shade'){const p=230/3;for(let i=-2;i<=2;i++){const g=c.createLinearGradient(m+i*p-p/2,0,m+i*p+p/2,0);g.addColorStop(0,second);g.addColorStop(.55,hex(mix(kit.shirt,kit.stripe,.35)));g.addColorStop(1,hex(kit.shirt));c.fillStyle=g;c.fillRect(m+i*p-p*.32,y,p*.64,h);}}
 else if(style==='sides'){bar(x,58);bar(x+w-58,58);}
 else if(style==='off')bar(m+(back?-58:28)-0,30,tint);
 else if(style==='fade'){const g=c.createLinearGradient(0,at(.35),0,at(1));g.addColorStop(0,hex(kit.shirt));g.addColorStop(1,second);c.fillStyle=g;c.fillRect(x,y,w,h);}
 else if(style==='mottle'){c.fillStyle=second;for(let i=0;i<70;i++){const a=(i*97)%w,b=(i*61.7)%h;c.fillRect(x+a,y+b,6+(i*13)%16,14+(i*7)%22);}}
 else if(style==='tartan'){c.globalAlpha=.5;for(let i=-3;i<=3;i++)bar(m+i*52-13,26,'#0b1220');for(let j=0;j<9;j++)row(y+j*52,26,'#0b1220');c.globalAlpha=.75;for(let i=-3;i<=3;i++)bar(m+i*52-1,2.4);for(let j=0;j<9;j++)row(y+j*52+12,2.4);c.globalAlpha=1;}
}
function crestAt(c,image,cx,cy,size){const w=image?.naturalWidth||image?.videoWidth||image?.width,h=image?.naturalHeight||image?.height;if(!w||!h)return false;const k=size/Math.max(w,h*.92);c.drawImage(image,cx-w*k/2,cy-h*k/2,w*k,h*k);return true;}
function paint(canvas,kit,crest=null,keeper=false){canvas.width=canvas.height=S;const c=canvas.getContext('2d');if(!c)return false;
 const d=kit.draw||{},shirt=kit.shirt,trim=d.trim??(kit.stripe??shirt),sleeve=d.sleeve??(kit.style==='sleeves'?kit.stripe:kit.style==='halves'?null:shirt),light=luma(shirt)>.5,shorts=kit.shorts??shirt,socks=kit.socks??shirt;
 c.clearRect(0,0,S,S);c.fillStyle=hex(shirt);c.fillRect(0,0,S,S);
 const clip=(b,fn)=>{c.save();c.beginPath();c.rect(b.x,b.y,b.w,b.h);c.clip();fn();c.restore();};
 clip(BACK,()=>pattern(c,BACK,kit,true));clip(FRONT,()=>pattern(c,FRONT,kit,false));
 // sleeves: the wearer's left sleeve is on the right of the sheet
 SLEEVES.forEach(([x,y,w,h],i)=>{c.fillStyle=hex(sleeve!=null?sleeve:i?kit.stripe:shirt);c.fillRect(x,y,w,h);if(d.sleeve==null&&['stripes','hoops','check','tartan'].includes(d.style||kit.style)&&(d.style||kit.style)!=='check'){c.fillStyle=hex(kit.stripe);const p=62;for(let q=0;q<5;q++)c.fillRect(i?690+q*p:334-q*p-26,y,26,h);}
  const cuff=hex(trim===(sleeve??shirt)?mix(trim,light?0:0xffffff,.16):trim);c.fillStyle=cuff;c.fillRect(i?868:136,y,20,h);c.fillRect(i?1004:0,y,20,h);});
 // shorts with a side panel, socks with a turned top
 SHORTS.forEach(([x,y,w,h],i)=>{c.fillStyle=hex(shorts);c.fillRect(x,y,w,h);c.fillStyle=hex(shorts===trim?mix(shorts,luma(shorts)>.5?0:0xffffff,.18):trim);c.fillRect(i?826:166,y,9,h);c.globalAlpha=.9;c.fillRect(x,1004,w,5);c.globalAlpha=1;c.fillStyle='rgba(0,0,0,.10)';c.fillRect(x,y+4,w,2);c.fillRect(x,y+30,w,1.5);});
 SOCKS.forEach(([x,y,w,h])=>{c.fillStyle=hex(socks);c.fillRect(x,y,w,h);const band=socks===trim?mix(socks,luma(socks)>.5?0:0xffffff,.2):trim;c.fillStyle=hex(band);c.fillRect(x,y+26,w,10);c.fillRect(x,y+42,w,5);});
 // a knitted look: fine mesh and a faint tone-on-tone weave, never strong enough to read as a pattern
 c.save();c.globalAlpha=light?.055:.075;c.fillStyle=light?'#000':'#fff';for(let y=0;y<S;y+=6)for(let x=(y/6&1)*3;x<S;x+=6)c.fillRect(x,y,1.6,1.6);c.globalAlpha=light?.022:.035;for(let i=-S;i<S;i+=34){c.beginPath();c.moveTo(i,0);c.lineTo(i+S,S);c.lineTo(i+S+13,S);c.lineTo(i+13,0);c.fill();}c.restore();
 // seams: shoulder, side and hem
 c.strokeStyle='rgba(0,0,0,.20)';c.lineWidth=1.6;for(const y of[1000,122])c.strokeRect(FRONT.x+2,y,FRONT.w-4,.1);for(const x of[397,627])for(const [a,b]of[[770,1024],[96,330]]){c.globalAlpha=.5;c.beginPath();c.moveTo(x,a);c.lineTo(x,b);c.stroke();c.globalAlpha=1;}
 if(crest){crestAt(c,crest,572,704,68);crestAt(c,crest,221,952,42);}
 if(keeper){c.save();c.globalAlpha=.16;c.fillStyle=light?'#000':'#fff';for(let i=0;i<9;i++){c.beginPath();c.moveTo(FRONT.x,FRONT.y+210+i*26);c.lineTo(512,FRONT.y+260+i*26);c.lineTo(FRONT.x+FRONT.w,FRONT.y+210+i*26);c.lineTo(FRONT.x+FRONT.w,FRONT.y+219+i*26);c.lineTo(512,FRONT.y+269+i*26);c.lineTo(FRONT.x,FRONT.y+219+i*26);c.fill();}c.restore();}
 return true;}
return{paint,crestAt,SIZE:S};});
