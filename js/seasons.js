// What is outside the window: weather and season together, plus small surprises a few times a day.
const SEASONS=['winter','winter','spring','spring','spring','summer','summer','summer','autumn','autumn','autumn','winter'];
function seasonOf(date,south){return SEASONS[(date.getMonth()+(south?6:0))%12]}
let outside={kind:'clear',season:'summer',lights:false,south:false,phase:.5,key:''};
function outsideBeat(now){
  const date=new Date(now),south=!!place&&place.latitude<0,o={kind:forecast?forecast.now.kind:'clear',season:seasonOf(date,south),lights:date.getMonth()===11,south,phase:Math.round(moonPhase(now)*48)/48%1};
  o.key=Object.values(o).join();
  if(o.key!==outside.key)outside=o;
}

// ---- Colors for a view in this weather and season ----
const blend=(a,b,t)=>{const p=hex(a),q=hex(b);return toHex(p.map((v,i)=>v+(q[i]-v)*t))};
const GLOOM={clear:0,partly:0,cloudy:.4,fog:.45,rain:.55,snow:.35,storm:.75};
const GLOOM_COLOR={morning:'#b0a8cc',day:'#a5a5cc',evening:'#75689f',night:'#2a3068',dusk:'#2a3068',unlit:'#2a3068'};
const PUFFS=[[40,46,34,5],[104,14,26,5],[132,30,40,7],[70,22,44,7],[20,20,40,8],[110,42,52,8],[146,18,38,8],[62,38,50,7]];
const PUFF_COUNT={clear:2,partly:4,cloudy:8,fog:3,rain:8,snow:8,storm:8};
function dressLook(name){
  const p=Object.assign({},LOOKS[name]),{kind,season}=outside,gloom=GLOOM[kind],grey=kind==='storm'?shade(GLOOM_COLOR[name],-.32):GLOOM_COLOR[name];
  // Golden skies go through pink on their way to grey, so they never turn brown.
  const warm=name==='evening'||name==='morning';
  p.sky=p.sky.map(c=>blend(warm?blend(c,name==='evening'?'#c98bc4':'#dcbfe4',Math.min(1,gloom*1.7)):c,grey,warm?gloom*(kind==='storm'?.85:.6):gloom));p.sea=p.sea.map(c=>blend(c,grey,gloom*.7));
  const rosy=c=>warm?blend(c,name==='evening'?'#c98bc4':'#dcbfe4',gloom):c;
  p.cloud=blend(rosy(p.cloud),grey,gloom*.45);p.cloudShade=blend(rosy(p.cloudShade),grey,gloom*.7);p.horizon=blend(p.horizon,grey,gloom);
  p.covered=gloom>0;p.fog=kind==='fog';p.snowy=kind==='snow';p.season=season;
  p.puffs=PUFFS.slice(0,p.moon&&kind==='clear'?0:PUFF_COUNT[kind]);
  p.phase=outside.phase;p.south=outside.south;
  if(name==='day')p.light=gloom?()=>[1-gloom*.2,1-gloom*.2,1-gloom*.08]:season==='summer'?()=>[1.04,1.03,.98]:null;
  return p;
}

// ---- Things in the room ----
const FLOWER=['...PP.PP...','..PPPPPPP..','...PPYPP...','..PPPPPPP..','...PP.PP...','.....F.....','..FF.F.....','...FFF.FF..','.....FFF...'];
const PUMPKIN=['......F.....','.....FF.....','..KKKKKKKK..','.KOOQOOQOOK.','KOOQOOOOQOOK','KOOQOOOOQOOK','KOOQOOOOQOOK','.KOOQOOQOOK.','..KKKKKKKK..'];
const DECOR={P:'#f2a6cf',Y:'#ffc94d',F:'#4fae5a',K:'#1a1f52',O:'#f79a4d',Q:'#d9713a'};
function drawSeasonShelf(g,season,right,bottom){ // true when it takes the shell's place
  if(season==='spring'){
    blit(g,FLOWER,right-16,bottom-17,null,DECOR);
    box(g,right-15,bottom-9,10,9,'#7fc4ff');return true;
  }
  if(season==='autumn'){blit(g,PUMPKIN,right-17,bottom-9,null,DECOR);return true}
  return false;
}
function drawFrost(g){
  for(let y=WIN.y;y<WIN.y+WIN.h;y++)for(let x=WIN.x;x<WIN.x+WIN.w;x++){
    const cx=Math.min(x-WIN.x,WIN.x+WIN.w-1-x),cy=Math.min(y-WIN.y,WIN.y+WIN.h-1-y);
    if(inPane(x,y)&&1-(cx+cy*1.2)/22>dither(x,y))rect(g,'#eef1ff',x,y,1,1);
  }
}
function drawSnowySill(g){for(let x=WIN.x-9;x<WIN.x+WIN.w+9;x++){const h=2+Math.round(Math.sin(x/7)+Math.sin(x/3)*.6);rect(g,WHITE,x,WIN.y+WIN.h+1-h,1,h);if(h>1)rect(g,'#c9cdf5',x,WIN.y+WIN.h,1,1)}}
const BULBS=['#ffc94d','#f2a6cf','#7fc4ff','#7dcf6a','#d6409a'];
function drawLights(g,step){
  for(let x=WIN.x-5;x<WIN.x+WIN.w+5;x++)rect(g,INK,x,9+Math.round(Math.abs(Math.sin((x-11)/166*Math.PI*6))*3),1,1);
  for(let i=0;i<13;i++){
    const x=17+i*12.6|0,y=10+Math.round(Math.abs(Math.sin((x-11)/166*Math.PI*6))*3),c=BULBS[i%5],on=(i+step)%3!==0;
    rect(g,INK,x-1,y,4,5);rect(g,on?c:shade(c,-.45),x,y+1,2,3);if(on)rect(g,WHITE,x,y+1,1,1);
  }
}

// ---- Things that move outside. Everything is clipped to the panes. ----
const inPane=(x,y)=>x>=WIN.x&&x<WIN.x+WIN.w&&y>=WIN.y&&y<WIN.y+WIN.h&&(x<WIN.x+75||x>WIN.x+80)&&(y<WIN.y+24||y>WIN.y+28);
const dot=(g,c,x,y)=>{if(inPane(x,y))rect(g,c,x,y,1,1)};
function paneSprite(g,rows,x,y,pal,flip,floor){
  rows.forEach((row,j)=>{if(floor!==undefined&&y+j>=floor)return;for(let i=0;i<row.length;i++){const ch=row[flip?row.length-1-i:i];if(ch!=='.')dot(g,pal[ch],x+i,y+j)}});
}
const around=(v,n)=>((v%n)+n)%n;
const FALLING={rain:{day:120,night:400},storm:{day:120,night:400},snow:{day:220,night:700}};
function outsideStep(t,night){ // changes only when something outside should move
  const f=FALLING[outside.kind];
  if(f)return Math.floor(t/(night?f.night:f.day));
  if(night)return 0;
  return Math.floor(t/((outside.season==='spring'||outside.season==='autumn')?250:3000));
}
const SAILBOAT=['.....K.......','....KWK......','....KWWK.....','...PKWWK.....','..PPKWWWK....','..PPKWWWWK...','.PPPKWWWWK...','....K........','KKKKKKKKKKKK.','.KBBBBBBBBK..','..KKKKKKKK...'];
const SEA_PAL={K:'#1a1f52',W:'#fbf7ff',P:'#e9a7d9',B:'#d6409a',N:'#5a68c3',L:'#8a97e0',S:'#c6e4ff',Y:'#ffc94d',G:'#c9cdf5'};
function drawFalling(g,t,name){
  const {kind,season}=outside,night=name==='night',pale=name==='day'||name==='morning',step=outsideStep(t,night),r=rng(90);
  if(kind==='rain'||kind==='storm'){
    const c=night?'#9aa6ea':kind==='rain'&&pale?'#7384d6':'#e6ebff',slant=kind==='storm'?1:0;
    for(let i=0;i<(kind==='storm'?110:75);i++){
      const x0=r()*170,y0=r()*126,speed=6+Math.floor(r()*4),y=around(y0+step*speed,126)-4,x=WIN.x+around(x0-slant*step*speed/3,166)-4;
      for(let k=0;k<4;k++)dot(g,c,Math.round(x-slant*k/3),WIN.y+Math.round(y)+k);
    }
  }else if(kind==='snow'){
    for(let i=0;i<95;i++){
      const x0=r()*160,y0=r()*122,speed=.7+r()*.8,big=r()>.7,y=Math.round(around(y0+step*speed,122)),x=Math.round(around(x0+Math.sin(step/9+i)*4,160));
      dot(g,'#ffffff',WIN.x+x,WIN.y+y);if(big){dot(g,'#ffffff',WIN.x+x+1,WIN.y+y);dot(g,'#ffffff',WIN.x+x,WIN.y+y+1);dot(g,'#ffffff',WIN.x+x+1,WIN.y+y+1)}
    }
  }else if(!night&&(season==='spring'||season==='autumn')){
    const colors=season==='spring'?['#f2a6cf','#fbd0e6']:['#f79a4d','#d9713a','#ffc94d'];
    for(let i=0;i<8;i++){
      const y=around(r()*122+step*(.5+r()*.5),122),x=around(r()*170+step*.7+Math.sin(step/6+i*2)*5,170),c=colors[i%colors.length],px=WIN.x+Math.round(x),py=WIN.y+Math.round(y);
      dot(g,c,px,py);dot(g,c,px+1,py);dot(g,c,px+((step+i)%4<2?0:1),py+1);if(season==='autumn'){dot(g,c,px+2,py);dot(g,shade(c,-.3),px+1,py+1)}
    }
  }
}
let nextFlash=0;
function flashing(t){ // far-off lightning: rare, soft and brief
  if(outside.kind!=='storm'){nextFlash=0;return false}
  if(!nextFlash)nextFlash=t+15000;
  if(t>nextFlash+300)nextFlash=t+25000+Math.random()*35000;
  return t>=nextFlash;
}
function drawFlash(g){for(let y=WIN.y;y<HORIZON;y++)for(let x=WIN.x;x<WIN.x+WIN.w;x++)if(dither(x,y)<.2)dot(g,'#f3e9ff',x,y)}

// ---- Surprises ----
const SURPRISE_STORE='pixel-bedside.surprise',HOUR=60*MIN;
const calm=()=>['clear','partly','cloudy'].includes(outside.kind);
const SURPRISES={ // how long each lasts, and when it can happen
  whale:{ms:9000,when:()=>calm()},
  gull:{ms:12000,when:()=>outside.kind!=='storm'},
  paperboat:{ms:15000,when:()=>calm()},
  butterfly:{ms:12000,when:(view,dusk)=>calm()&&outside.season!=='winter'&&!dusk},
  star:{ms:1500,when:(view,dusk)=>dusk>.3&&(outside.kind==='clear'||outside.kind==='partly')}
};
let surprise=null,surpriseNext=0,surpriseLast='';
try{const s=JSON.parse(localStorage.getItem(SURPRISE_STORE));if(s&&num(s.next,0,1e14)&&typeof s.last==='string'){surpriseNext=s.next;surpriseLast=s.last}}catch(e){console.warn('Saved surprises could not be read:',e)}
function planSurprise(at){surpriseNext=at;try{localStorage.setItem(SURPRISE_STORE,JSON.stringify({next:at,last:surpriseLast}))}catch(e){console.warn('Surprises could not be saved:',e)}}
function surpriseBeat(now){
  const view=document.body.dataset.view,busy=!view||view==='night'||opened||bedtime||said||react||alarm.state!=='idle'||timer.state!=='off';
  if(surprise){if(busy||performance.now()-surprise.start>=SURPRISES[surprise.name].ms)surprise=null;return}
  if(!surpriseNext||surpriseNext-now>6*HOUR)planSurprise(now+HOUR*(.3+Math.random()*.7));
  if(now-surpriseNext>HOUR)planSurprise(now+2*MIN); // came due while the page was closed or it was night
  if(busy||document.hidden||now<surpriseNext)return;
  const dusk=duskAt(new Date(now)),fits=Object.keys(SURPRISES).filter(n=>n!==surpriseLast&&SURPRISES[n].when(view,dusk));
  if(!fits.length){planSurprise(now+20*MIN);return}
  const name=fits.includes('star')&&Math.random()<.5?'star':fits[Math.floor(Math.random()*fits.length)];
  surprise={name,start:performance.now()};surpriseLast=name;
  planSurprise(now+HOUR*(2+Math.random()*2.5));
}
const WHALE=['....KKKKKKKK......','..KKNNNNNNNNKK..K.','.KNNNNNNNNNNNNKKNK','KNNKNNNNNNNNNNNNNK','KNNNNNNNNNNNNNNNK.','KLLLLLLNNNNNNNNK..','.KLLLLLLLNNNKKK...','..KKKKKKKKKK......'];
const GULL=[['...KKKK.....','..KWWWWK....','..KWKWWKYY..','..KWWWWKY...','.KWWWWWWK...','KGGGGWWWK...','KGGGGGWWK...','.KKKWWWWK...','....KYKY....','....Y.Y.....'],
  ['............','...KKKK.....','..KWWWWK....','..KWKWWKYY..','..KWWWWKY...','KGGGGWWWK...','KGGGGGWWK...','.KKKWWWWK...','....KYKY....','....Y.Y.....']];
const PAPERBOAT=['.....K.....','....KWK....','...KWWGK...','KKKKWWGKKKK','KWWWWGGGGWK','.KWWWGGGWK.','..KKKKKKK..'];
const BUTTERFLY=[['KK...KK','KPK.KPK','KPPKPPK','.KPKPK.','..K.K..'],['.......','.K...K.','.KPKPK.','.KPKPK.','..K.K..']];
function drawSurpriseOutside(g,t){
  if(!surprise)return;
  const a=t-surprise.start,p=Math.max(0,a/SURPRISES[surprise.name].ms);
  if(surprise.name==='whale'){
    const up=Math.round(Math.min(1,Math.sin(p*Math.PI)*1.6)*8),y=118-up;
    paneSprite(g,WHALE,104+Math.round(p*14),y,SEA_PAL,true,117);
    if(p>.3&&p<.7)for(const [dx,dy] of [[0,-2],[0,-3],[0,-4],[-1,-5],[1,-5],[-2,-6],[2,-6],[-3,-5],[3,-5]])dot(g,SEA_PAL.S,116+Math.round(p*14)+dx,y+dy+(Math.floor(t/200)%2));
  }
  if(surprise.name==='paperboat')paneSprite(g,PAPERBOAT,WIN.x-12+Math.round(p*180),117+(Math.floor(t/500)%2),SEA_PAL);
  if(surprise.name==='star')for(let i=0;i<14;i++){const q=p*1.3-i*.012;if(q>0&&q<1)dot(g,i<3?'#ffffff':'#c9d0ff',Math.round(160-q*80),Math.round(16+q*42))}
  if(surprise.name==='gull'){
    const y=p<.08?122-Math.round((1-p/.08)*60):p>.92?122-Math.round((p-.92)/.08*60):122,rows=GULL[Math.floor(t/700)%3===0?1:0];
    rows.forEach((row,j)=>{for(let i=0;i<row.length;i++)if(row[i]!=='.'&&(inPane(64+i,y+j)||y+j>=WIN.y+WIN.h))rect(g,SEA_PAL[row[i]],64+i,y+j,1,1)});
  }
}
function drawButterfly(g,t){
  if(!surprise||surprise.name!=='butterfly')return;
  const p=Math.max(0,(t-surprise.start)/SURPRISES.butterfly.ms),away=p<.3?1-p/.3:p>.8?(p-.8)/.2:0,side=p<.3?-1:1;
  const x=131+Math.round(side*away*70+Math.sin(t/200)*3*(away?1:0)),y=126-Math.round(away*50+Math.sin(t/260)*4*(away?1:0));
  blit(g,BUTTERFLY[Math.floor(t/(away?120:600))%2],x,y,null,{K:'#1a1f52',P:'#ffc94d'});
}
