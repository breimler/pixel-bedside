// The nightstand scene: a desk in front of a window on the sky and sea. 256 x 192 art pixels.
// Each view has its own sky; the room is painted once and then tinted by light().
const ROOM={wall:'#bda6e2',wallDark:'#ae95d8',wood:'#d79ac4',woodLight:'#e9b6d6',woodDark:'#b574a6',woodShadow:'#a56799'};
const LOOKS={
  morning:{
    sky:['#9aa4e6','#b9b3ee','#d8c0ee','#f0c8e2','#fbd0d2','#ffdcc0','#ffeaba'],sea:['#e6c3e4','#c3b0e6','#9fa0de','#7f8dd2'],
    cloud:'#fff0ea',cloudShade:'#f8c8d8',sun:'#fff6d0',sunSpot:'#ffe08a',glow1:'#ffe3a8',glow2:'#ffd2c0',
    shimmer:'#e6d3f4',glint:'#fff0b8',horizon:'#fff0d8',orb:{x:132,y:86,r:12},
    light:()=>[1,.95,.93],steam:true,eyes:{base:'half',closed:700,gap:3000}},
  day:{
    sky:['#8c9fe8','#a3aeee','#b9bcf2','#cfc6f3','#e4cdf0','#f3d3ea','#fbdfe9'],sea:['#b3bdf2','#98a9ea','#8295de','#6f82d2'],
    cloud:'#fbf0fa',cloudShade:'#ecd3ee',sun:'#fff3c4',sunSpot:'#ffe59a',glow1:'#ffe3c9',glow2:'#f8d6e2',
    shimmer:'#c9d2fa',glint:'#fff3c4',horizon:'#dcd9fa',orb:{x:132,y:62,r:11},
    light:null,steam:true,eyes:{base:'open',closed:140,gap:3500}},
  evening:{
    sky:['#4a4fa8','#6f5fbc','#9a70c4','#c983c0','#ec98b0','#fbb29a','#ffd08c'],sea:['#c98ab8','#9471ba','#6a5db0','#4a4a9c'],
    cloud:'#ffb9b0',cloudShade:'#c983c0',sun:'#fff0b0',sunSpot:'#ffc94d',glow1:'#ffcf8a',glow2:'#f9a8a4',
    shimmer:'#a884cc',glint:'#ffd9a0',horizon:'#ffd9a0',orb:{x:68,y:88,r:13},
    light:lampLight,lampOn:true,steam:true,eyes:{base:'open',closed:900,gap:4500}},
  night:{
    sky:['#1b2463','#222d72','#2a3682','#334093','#3d4ba4','#4a58b4','#5a68c3'],sea:['#3c4aa8','#33419a','#2b378a','#24307c'],
    cloud:'#7480d4',cloudShade:'#5f6dc8',sun:'#eef1ff',sunSpot:'#d3daf8',glow1:'#8a97e0',glow2:'#6575cf',
    shimmer:'#6f7dd6',glint:'#c6cdfa',horizon:'#8a97e0',orb:{x:52,y:62,r:13},moon:true,
    light:()=>[.36,.33,.33],eyes:{base:'closed',closed:0,gap:0}}
};
// Dusk is what the evening turns into during its last hour: the night sky, with the lamp still on.
LOOKS.dusk=Object.assign({},LOOKS.night,{light:duskLight,lampOn:true,steam:true});
LOOKS.unlit=Object.assign({},LOOKS.dusk,{light:()=>[.42,.36,.56],lampOn:false}); // after the lamp clicks off
const DUSK_STEPS=16,DUSK_EYES=[{base:'open',closed:1100,gap:4000},{base:'half',closed:1600,gap:3000}];
const INK='#1a1f52',WHITE='#fbf7ff';
const WIN={x:16,y:12,w:156,h:120},HORIZON=96,DESK_Y=138,DESK_FRONT=178;
const SHELF={x:186,y:20,w:64,bottom:146,planks:[60,102,143]};
const BUDDY={x:114,y:130,scale:2};
const MUG={x:164,y:148};

const rect=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
const dither=(x,y)=>BAYER[(y&3)*4+(x&3)]/16;
// Navy box with a fill, a light top-left edge and a dark bottom-right edge.
function box(g,x,y,w,h,col){
  rect(g,INK,x,y,w,h);rect(g,col,x+1,y+1,w-2,h-2);
  rect(g,shade(col,.4),x+1,y+1,w-2,1);rect(g,shade(col,.4),x+1,y+1,1,h-2);
  rect(g,shade(col,-.2),x+1,y+h-2,w-2,1);rect(g,shade(col,-.2),x+w-2,y+1,1,h-2);
}

function drawView(g,p){
  const {w:W,h:H}=WIN,img=g.createImageData(W,H),d=img.data,r=rng(11);
  const put=(px,py,c)=>{if(px<0||py<0||px>=W||py>=H)return;const i=(py*W+px)*4;d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=255};
  const hor=HORIZON-WIN.y;
  const ramp=(c,t,th)=>{const i=Math.floor(t);return c[Math.min(c.length-1,t-i>th?i+1:i)]};
  const skyP=p.sky.map(hex),seaP=p.sea.map(hex);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const th=dither(x,y);
    put(x,y,y<hor?ramp(skyP,y/hor*(skyP.length-1),th):ramp(seaP,(y-hor)/(H-hor)*(seaP.length-1),th))}
  if(p.moon&&!p.covered){
    const st=['#ffffff','#c9d0ff','#ffe9b3'].map(hex);
    for(let i=0;i<W*H/150;i++)put(Math.floor(r()*W),Math.floor(r()*hor*.85),st[i%3]);
    for(let i=0;i<7;i++){const sx=Math.floor(r()*W),sy=Math.floor(r()*hor*.7);for(const [a,b] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])put(sx+a,sy+b,st[0])}
  }
  // Sun or moon with a dithered glow
  const mx=p.orb.x-WIN.x,my=p.orb.y-WIN.y,mr=p.orb.r,sun=hex(p.sun),spot=hex(p.sunSpot),g1=hex(p.glow1),g2=hex(p.glow2);
  const turn=Math.cos(2*Math.PI*p.phase),shine=p.moon?.35+.65*(1-turn)/2:1,unlit=hex('#3f4c9e');
  const lit=(dx,dy)=>{if(!p.moon)return true;const w=Math.sqrt(mr*mr-dy*dy),s=p.south?-dx:dx;return p.phase<.5?s>turn*w:s<-turn*w};
  if(!p.covered)for(let y=my-mr*3;y<my+mr*3;y++)for(let x=mx-mr*3;x<mx+mr*3;x++){if(y>=hor)continue;
    const dd=Math.hypot(x-mx,y-my),th=dither(x,y);
    if(dd<mr&&!lit(x-mx,y-my))put(x,y,unlit);
    else if(dd<mr)put(x,y,(p.moon?Math.hypot(x-mx+mr*.35,y-my-mr*.2)<mr*.28||Math.hypot(x-mx-mr*.3,y-my+mr*.35)<mr*.18:dd>mr-2&&x+y>mx+my)?spot:sun);
    else if(dd<mr*1.6){if((1-(dd-mr)/(mr*.6))*shine>th)put(x,y,g1)}
    else if(dd<mr*2.6&&(1-(dd-mr*1.6)/mr)*.8*shine>th)put(x,y,g2)}
  // Banded clouds along the horizon, then loose ones higher up
  const cl=hex(p.cloudShade),cl2=hex(p.cloud);
  for(let b=2;b>=0;b--){const cy=hor-1-b*6,amp=2+b,ph=r()*6;for(let x=0;x<W;x++){
    const h=Math.max(0,Math.round(2+amp*Math.sin(x/(14+b*5)+ph)+2*Math.sin(x/5+ph*2)));
    for(let k=0;k<h;k++)if(k<h-1||dither(x,cy-k)<.5)put(x,cy-k,k>=h-2?cl2:cl)}}
  for(const [cx,cy,cw,tall] of p.puffs)for(let x=0;x<cw;x++){
    const h=Math.round(Math.sin(x/(cw-1)*Math.PI)*tall+1.6*Math.sin(x/2.6));
    for(let k=0;k<h;k++)put(cx-(cw>>1)+x,cy-k,k===0?cl:cl2)}
  const hl=hex(p.horizon);for(let x=0;x<W;x+=2)put(x,hor,hl);
  if(p.fog){const f=hex(p.cloud);for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(.8-Math.abs(y-hor)/75>dither(x,y))put(x,y,f)}
  g.putImageData(img,WIN.x,WIN.y);
}

function drawRoom(g){
  rect(g,ROOM.wall,0,0,256,DESK_Y);
  // Quiet striped wallpaper, dithered darker toward the desk
  for(let y=0;y<DESK_Y;y++)for(let x=0;x<256;x++)
    if((x%16<8&&dither(x,y)<.2)||(y/DESK_Y-.55)>dither(x,y))rect(g,ROOM.wallDark,x,y,1,1);
}

function drawWindowFrame(g){
  const {x,y,w,h}=WIN,mid=x+(w>>1),bar=y+26;
  const frame=(fx,fy,fw,fh)=>rect(g,WHITE,fx,fy,fw,fh);
  // Outer frame: navy line, white wood, navy line
  for(const [o,c] of [[6,INK],[5,WHITE],[1,INK]]){
    rect(g,c,x-o,y-o,w+o*2,o);rect(g,c,x-o,y,o,h+o);rect(g,c,x+w,y,o,h+o)}
  rect(g,'#c9cdf5',x-5,y-2,w+10,1);rect(g,'#c9cdf5',x+w+4,y-5,1,h+5);
  rect(g,INK,mid-3,y,6,h);rect(g,INK,x,bar-2,w,5);
  frame(mid-2,y,4,h);frame(x,bar-1,w,3);
  rect(g,'#c9cdf5',mid+1,y,1,h);rect(g,'#c9cdf5',x,bar+1,mid-2-x,1);rect(g,'#c9cdf5',mid+2,bar+1,x+w-mid-2,1);
  // Hard shadow on the wall, and the sill
  rect(g,'#8f76c0',x+w+6,y-3,2,h+6);
  box(g,x-10,y+h,w+20,7,WHITE);
}

function drawDesk(g){
  for(let y=DESK_Y;y<DESK_FRONT;y++)for(let x=0;x<256;x++)
    rect(g,1-(y-DESK_Y)/(DESK_FRONT-DESK_Y)>dither(x,y)+.35?ROOM.woodLight:ROOM.wood,x,y,1,1);
  rect(g,INK,0,DESK_Y,256,1);
  const r=rng(5);for(let i=0;i<22;i++)rect(g,ROOM.woodDark,Math.floor(r()*240),DESK_Y+5+Math.floor(r()*32),5+Math.floor(r()*14),1);
  rect(g,INK,0,DESK_FRONT,256,14);rect(g,ROOM.woodLight,0,DESK_FRONT+1,256,1);rect(g,ROOM.woodDark,0,DESK_FRONT+2,256,12);
  for(const x of [0,86,172]){rect(g,INK,x,DESK_FRONT+4,1,10);rect(g,INK,x+36,DESK_FRONT+6,14,5);rect(g,'#ffc94d',x+37,DESK_FRONT+7,12,3);rect(g,'#fff3c4',x+37,DESK_FRONT+7,12,1)}
}

function drawLamp(g,on){
  const cx=30,[mid,light,dark]=on?['#ffdf9c','#fff3c4','#f7b98f']:['#e9a7d9','#f7cdea','#c97fbb'];
  rect(g,ROOM.woodShadow,cx-10,166,26,4);
  // Shade
  for(let y=0;y<22;y++){const hw=8+Math.floor(y*.4);rect(g,INK,cx-hw-1,98+y,hw*2+2,1);
    if(y>0&&y<21){rect(g,mid,cx-hw,98+y,hw*2,1);rect(g,light,cx-hw+1,98+y,3,1);rect(g,dark,cx+hw-3,98+y,3,1)}}
  rect(g,'#d6409a',cx-15,115,30,2);
  // Stem, base and pull chain
  rect(g,INK,cx-3,120,6,42);rect(g,'#ffc94d',cx-2,120,4,42);rect(g,'#fff3c4',cx-2,120,1,42);
  box(g,cx-12,160,24,8,'#ffc94d');
  rect(g,INK,cx+8,120,1,9);rect(g,'#d6409a',cx+7,129,3,3);
}

function drawClock(g){
  rect(g,ROOM.woodShadow,58,163,54,5);
  rect(g,INK,60,164,6,3);rect(g,INK,96,164,6,3);
  box(g,53,140,56,25,'#9b7ad8');
  rect(g,INK,56,143,50,19);rect(g,'#24307c',57,144,48,17);
}

// Clock digits, drawn by hand so that 2 and 5 cannot be mistaken for each other.
const DIGITS={
  '0':['..###..','.##.##.','##...##','##...##','##...##','##...##','##...##','##...##','##...##','.##.##.','..###..'],
  '1':['...##..','..###..','.####..','...##..','...##..','...##..','...##..','...##..','...##..','.######','.######'],
  '2':['.#####.','#######','##...##','.....##','....##.','...##..','..##...','.##....','##.....','#######','#######'],
  '3':['.#####.','#######','##...##','.....##','..####.','..####.','.....##','.....##','##...##','#######','.#####.'],
  '4':['....##.','...###.','..####.','.##.##.','##..##.','##..##.','#######','#######','....##.','....##.','....##.'],
  '5':['#######','#######','##.....','##.....','######.','#######','.....##','.....##','##...##','#######','.#####.'],
  '6':['..####.','.#####.','##.....','##.....','######.','#######','##...##','##...##','##...##','#######','.#####.'],
  '7':['#######','#######','.....##','.....##','....##.','....##.','...##..','...##..','..##...','..##...','..##...'],
  '8':['.#####.','#######','##...##','##...##','.#####.','.#####.','##...##','##...##','##...##','#######','.#####.'],
  '9':['.#####.','#######','##...##','##...##','##...##','#######','.######','.....##','.....##','.#####.','.####..'],
  ':':['..','..','##','##','..','..','..','##','##','..','..'],
  '°':['.##.','#..#','#..#','.##.','....','....','....','....','....','....','....'],
  '-':['.....','.....','.....','.....','#####','#####','.....','.....','.....','.....','.....'],
  D:['#####..','######.','##..###','##...##','##...##','##...##','##...##','##...##','##..###','######.','#####..'],
  O:['..###..','.##.##.','##...##','##...##','##...##','##...##','##...##','##...##','##...##','.##.##.','..###..'],
  N:['##...##','###..##','###..##','####.##','####.##','##.####','##.####','##..###','##..###','##...##','##...##'],
  E:['#######','#######','##.....','##.....','######.','######.','##.....','##.....','##.....','#######','#######'],
  '!':['##','##','##','##','##','##','##','..','..','##','##']
};
const textWidth=text=>[...text].reduce((w,ch)=>w+DIGITS[ch][0].length+2,-2);
function drawDigits(g,text,x,y,scale,color){
  for(const ch of text){const d=DIGITS[ch];
    d.forEach((row,j)=>{for(let i=0;i<row.length;i++)if(row[i]==='#')rect(g,color,x+i*scale,y+j*scale,scale,scale)});
    x+=(d[0].length+2)*scale;
  }
}
const drawTime=(g,text)=>drawDigits(g,text,57+Math.floor((48-textWidth(text))/2),147,1,'#ffc94d');
// Large numbers over the window, with a dark edge to lift them off the sky.
function drawBig(g,text,middle,y,scale,color,edge){
  const x=middle-Math.floor(textWidth(text)*scale/2);
  for(const [dx,dy] of [[-2,0],[2,0],[0,-2],[0,2],[-1,-1],[1,-1],[-1,1],[1,1]])drawDigits(g,text,x+dx,y+dy,scale,edge);
  drawDigits(g,text,x,y,scale,color);
}
const drawBigTime=(g,text,color)=>drawBig(g,text,100,90,3,color,'#050200');
const drawCount=(g,text,color,edge)=>textWidth(text)>42?drawBig(g,text,94,50,3,color,edge):drawBig(g,text,94,44,4,color,edge);

// The next alarm, on the face of the desk clock at night, with a bell on top.
const BELL=['...#...','..###..','.#####.','.#####.','#######','...#...'];
function drawNextAlarm(g,text,color){
  BELL.forEach((row,y)=>{for(let i=0;i<7;i++)if(row[i]==='#')rect(g,color,77+i,133+y,1,1)});
  drawDigits(g,text,57+Math.floor((48-textWidth(text))/2),147,1,color);
}
// The sign the buddy holds when the timer is done.
function drawSign(g,dy){
  const b=buddy(),paw=b.pal[b.face]||COL[b.face];
  box(g,108,149+dy,52,19,'#ffc94d');drawDigits(g,'DONE!',115,153+dy,1,INK);
  for(const x of [111,151]){rect(g,INK,x,146+dy,7,6);rect(g,paw,x+1,147+dy,5,4)}
}

function drawMug(g){
  const {x,y}=MUG;
  rect(g,ROOM.woodShadow,x+3,y+15,19,4);
  rect(g,INK,x+13,y+3,7,9);rect(g,ROOM.wood,x+15,y+5,3,5);
  rect(g,'#7fc4ff',x+14,y+4,5,1);rect(g,'#7fc4ff',x+18,y+4,1,7);rect(g,'#7fc4ff',x+14,y+10,5,1);
  box(g,x,y,15,17,'#7fc4ff');
  rect(g,'#a8683f',x+2,y+1,11,2);rect(g,INK,x+1,y+3,13,1);
  // Heart
  for(const [hx,hy,hw] of [[4,7,2],[8,7,2],[3,8,8],[4,9,6],[5,10,4],[6,11,2]])rect(g,WHITE,x+hx,y+hy,hw,1);
}

// Turn books.json entries into spine positions, left to right, top shelf first.
function layoutBooks(books){
  const inner=SHELF.w-6,left=SHELF.x+3,limits=[inner,inner-17,inner-15];
  let row=0,x=0;const out=[];
  for(const d of books){
    const h=hash(d.title),w=Math.max(5,Math.min(13,Math.round((d.pages||250)/55)));
    if(x+w>limits[row]){row++;x=0;if(row>=SHELF.planks.length)break}
    out.push({x:left+x,w,h:24+h%8,plank:SHELF.planks[row],style:(h>>>4)%3===0?'tape':'band',d});
    x+=w;
  }
  return out;
}

function drawBook(g,b){
  const okHex=c=>/^#[0-9a-f]{6}$/i.test(c),col=okHex(b.d.color)?b.d.color:'#9b7ad8',ac=okHex(b.d.accent)?b.d.accent:'#ffc94d';
  const top=b.plank-b.h,lt=shade(col,.35),dk=shade(col,-.3);
  rect(g,INK,b.x,top,b.w,b.h);
  rect(g,col,b.x+1,top+1,b.w-2,b.h-1);
  rect(g,lt,b.x+1,top+1,1,b.h-1);
  rect(g,dk,b.x+b.w-2,top+1,1,b.h-1);
  if(b.style==='tape'){
    rect(g,WHITE,b.x+1,top+3,b.w-2,b.h-7);rect(g,ac,b.x+2,top+5,b.w-4,1);rect(g,col,b.x+2,top+8,Math.max(1,b.w-5),1);
  }else{
    rect(g,ac,b.x+1,top+3,b.w-2,1);rect(g,ac,b.x+1,b.plank-3,b.w-2,1);
    rect(g,lum(ac)>lum(col)?ac:lt,b.x+2,top+6,b.w-4,3);rect(g,col,b.x+2,top+7,b.w-4,1);
  }
}

function drawShelf(g,books,season){
  const {x,y,w,bottom,planks}=SHELF;
  rect(g,'#8f76c0',x+w,y+3,3,DESK_Y-y-3);rect(g,ROOM.woodShadow,x+3,bottom,w,3);
  box(g,x,y,w,bottom-y,ROOM.wood);
  let top=y+3;
  for(const p of planks){
    rect(g,INK,x+2,top-1,w-4,p-top+1);rect(g,'#6a4a94',x+3,top,w-6,p-top);rect(g,'#553a80',x+3,top,w-6,3);
    rect(g,ROOM.woodLight,x+3,p,w-6,1);top=p+4;
  }
  for(const b of layoutBooks(books))drawBook(g,b);
  // Plant on the middle shelf, shell on the bottom one
  const px=x+w-17,py=planks[1];
  for(const [lx,ly,lw,lh] of [[5,-22,4,12],[1,-18,4,6],[9,-19,4,7],[3,-14,8,5]]){rect(g,INK,px+lx-1,py+ly-1,lw+2,lh+2)}
  for(const [lx,ly,lw,lh] of [[5,-22,4,12],[1,-18,4,6],[9,-19,4,7],[3,-14,8,5]]){rect(g,'#7dcf6a',px+lx,py+ly,lw,lh);rect(g,'#c8efa8',px+lx,py+ly,1,lh-1)}
  box(g,px+1,py-10,12,10,'#d6409a');
  if(drawSeasonShelf(g,season,x+w,planks[2]))return;
  const sx=x+w-16,sy=planks[2];
  for(const [o,c] of [[0,INK],[1,'#f2a6cf']])for(let i=0;i<9-o;i++){const hw=Math.round(Math.sqrt(1-((8-i)/9)**2)*6)-o;if(hw>0)rect(g,c,sx+6-hw,sy-9+i+(o&&i<8?0:0),hw*2,1)}
  for(const i of [3,6,9])rect(g,WHITE,sx+i-1,sy-6,1,5);
}

// Evening light: warm by the lamp, dithered down to dusky violet across the room.
function lampLight(x,y){return glow(x,y,[[1.04,.99,.88],[.9,.8,.8],[.74,.64,.8],[.6,.52,.75]])}
function duskLight(x,y){return glow(x,y,[[1.02,.94,.8],[.78,.68,.7],[.52,.44,.62],[.37,.31,.52]])}
function glow(x,y,steps){
  const t=Math.hypot(x-30,y-116)/42,i=Math.floor(t);
  return steps[Math.min(steps.length-1,t-i>dither(x,y)?i+1:i)];
}
function layer(paint,light){
  const c=document.createElement('canvas');c.width=256;c.height=192;const g=c.getContext('2d');
  paint(g);
  if(light){
    const img=g.getImageData(0,0,256,192),d=img.data;
    for(let y=0,i=0;y<192;y++)for(let x=0;x<256;x++,i+=4){if(!d[i+3])continue;const m=light(x,y);d[i]*=m[0];d[i+1]*=m[1];d[i+2]*=m[2]}
    g.putImageData(img,0,0);
  }
  return c;
}
// Everything that never moves is painted once per view.
function buildLayers(name,books){
  const p=dressLook(name);
  const room=layer(g=>{drawRoom(g);g.clearRect(WIN.x,WIN.y,WIN.w,WIN.h);drawWindowFrame(g);if(p.snowy)drawSnowySill(g);drawDesk(g);drawShelf(g,books,p.season);drawClock(g);drawMug(g);rect(g,ROOM.woodShadow,BUDDY.x+6,BUDDY.y+18*BUDDY.scale-3,17*BUDDY.scale,5)},p.light);
  return {look:p,background:layer(g=>{drawView(g,p);g.drawImage(room,0,0);if(p.season==='winter')drawFrost(g)}),lamp:layer(g=>drawLamp(g,p.lampOn),p.lampOn?null:p.light)};
}

// Evening turning to dusk, pixel by pixel in a dither. step runs from 0 to DUSK_STEPS.
const turned=(x,y,step)=>dither(x,y)*DUSK_STEPS<step;
const duskMixLight=step=>(x,y)=>turned(x,y,step)?duskLight(x,y):lampLight(x,y);
function duskBackground(evening,dusk,step){
  return layer(g=>{
    g.drawImage(evening,0,0);
    const img=g.getImageData(0,0,256,192),d=img.data,m=dusk.getContext('2d').getImageData(0,0,256,192).data;
    for(let y=0,i=0;y<192;y++)for(let x=0;x<256;x++,i+=4)if(turned(x,y,step)){d[i]=m[i];d[i+1]=m[i+1];d[i+2]=m[i+2]}
    g.putImageData(img,0,0);
  });
}

// Night filter: turns a finished frame into dim, warm light with almost no blue.
function warmDim(g,level,w=256,h=192){
  const img=g.getImageData(0,0,w,h),d=img.data;
  for(let i=0;i<d.length;i+=4){const l=(d[i]*299+d[i+1]*587+d[i+2]*114)/1000;
    d[i]=(l*.8+d[i]*.2)*level;d[i+1]=(l*.8+d[i+1]*.2)*level*.6;d[i+2]=l*level*.2}
  g.putImageData(img,0,0);
}
// Sunrise: the morning scene comes through the night scene in a dither, a few pixels at a time.
function sunriseMix(g,morning,p){
  const img=g.getImageData(0,0,256,192),d=img.data,m=morning.getContext('2d').getImageData(0,0,256,192).data;
  const through=Math.max(0,(p-.25)/.75),light=.3+.7*p;
  for(let y=0,i=0;y<192;y++)for(let x=0;x<256;x++,i+=4)if(dither(x,y)<through){d[i]=m[i]*light;d[i+1]=m[i+1]*light;d[i+2]=m[i+2]*light}
  g.putImageData(img,0,0);
}
const Z=['###','..#','.#.','#..','###'];
function drawSnore(g,step,color){
  for(let n=0;n<=step%4-1;n++)Z.forEach((row,y)=>{for(let i=0;i<3;i++)if(row[i]==='#')rect(g,color,154+n*5+i,136-n*6+y,1,1)});
}

function drawShimmer(g,p,step){
  const r=rng(400+step%6),mid=WIN.x+(WIN.w>>1);
  const dash=(c,x,y,len)=>{for(let k=0;k<len;k++){const px=x+k;if(px>=WIN.x&&px<WIN.x+WIN.w&&(px<mid-3||px>=mid+3))rect(g,c,px,y,1,1)}};
  const still=rng(77);
  for(let y=HORIZON+2;y<WIN.y+WIN.h;y+=2){
    for(let i=0;i<9;i++){const sx=WIN.x+Math.floor(still()*WIN.w),len=2+Math.floor(still()*5),on=still();if(on>.5)dash(p.shimmer,sx+((step+i)%4<2?0:1),y,len)}
    if(p.covered||(p.moon&&(p.phase<.1||p.phase>.9)))continue; // no sun or moon to reflect
    const spread=p.orb.r*(.5+(y-HORIZON)/36*1.2);
    for(let k=0;k<4;k++){const sx=Math.floor(p.orb.x-spread+r()*spread*2),len=1+Math.floor(r()*4);if(r()>.35)dash(p.glint,sx,y,len)}
  }
}

function drawSteam(g,step){
  for(let i=0;i<14;i++){if(dither(i*3,i+step)<i/20)continue;
    rect(g,WHITE,MUG.x+5+Math.round(Math.sin((i+step)/2.2)*1.4),MUG.y-2-i,1,1);
    if(i<10)rect(g,WHITE,MUG.x+9+Math.round(Math.sin((i+step)/2.2+2)*1.4),MUG.y-2-i,1,1)}
}
