// Starts the page: sizing, clock, night brightness, and a slow draw loop that is easy on an old iPad.
const stage=document.getElementById('stage');
const bubble=document.getElementById('bubble');
const view=document.getElementById('scene').getContext('2d');

// One art pixel is always a whole number of screen pixels.
// Opened from its icon, the iPad can report its height without the strip for its own clock, which leaves a bar at the bottom.
function fullHeight(){
  if(!navigator.standalone)return innerHeight;
  const h=innerWidth>innerHeight?Math.min(screen.width,screen.height):Math.max(screen.width,screen.height);
  return h>innerHeight&&h-innerHeight<=40?h:innerHeight;
}
function fit(){
  const high=fullHeight();document.documentElement.style.height=document.body.style.height=high+'px';
  const dpr=window.devicePixelRatio||1;
  let n=Math.max(1,Math.floor(Math.min(innerWidth*dpr/256,high*dpr/192)+.001));
  // If the screen is only a little too short, fill the width and lose up to 6 rows of desk, instead of shrinking a whole size.
  if(256*(n+1)<=innerWidth*dpr+.5&&192-high*dpr/(n+1)<=6)n++;
  const s=n/dpr;
  stage.style.setProperty('--s',s+'px');
  stage.style.setProperty('--cut',Math.max(0,192*s-innerHeight)+'px');
  stage.style.left=Math.max(0,Math.round((innerWidth-256*s)/2*dpr)/dpr)+'px';
  stage.style.top=Math.max(0,Math.round((high-192*s)/2*dpr)/dpr)+'px';
}
addEventListener('resize',fit);addEventListener('pageshow',()=>{for(const ms of [0,500,2000])setTimeout(fit,ms)}); // an iPad app can report its size late
fit();

function timeText(){
  const now=clockNow(),h=now.getHours(),m=String(now.getMinutes()).padStart(2,'0');
  return (HOUR_24?String(h).padStart(2,'0'):h%12||12)+':'+m;
}

// Night brightness, dimmest first. A tap jumps to the brightest, then it steps back down.
const NIGHT_LEVELS=[.2,.32,.46,.64,.85],NIGHT_CLOCK=['#8a4c0c','#9c5a12','#b8701a','#d98c2a','#ffb347'];
const BRIGHT_MS=10000,FADE_MS=500;
let brightUntil=-1e9;
addEventListener('pointerdown',()=>{brightUntil=performance.now()+BRIGHT_MS});
function nightLevel(t){
  const top=NIGHT_LEVELS.length-1;
  return t<brightUntil?top:Math.max(0,top-1-Math.floor((t-brightUntil)/FADE_MS));
}

let nextBlink=3000;
function eyesAt(t,{base,closed,gap}){
  if(!gap)return base;
  const d=t-nextBlink,lid=130;
  if(d<0)return base;
  if(d<lid)return 'half';
  if(d<lid+closed)return 'closed';
  if(d<lid*2+closed)return 'half';
  nextBlink=t+gap+Math.random()*4000;
  return base;
}

function start(books){
  let layers={},poses={},sceneKey='',dusk={step:0,background:null};
  const get=name=>layers[name]||(layers[name]=buildLayers(name,books));
  function setDusk(step){ // keeps only the current step, to go easy on memory
    dusk={step,background:step?duskBackground(get('evening').background,get('dusk').background,step):null};
    poses={};
  }
  // Each expression is painted and lit once, the first time it is needed.
  function poseLayer(name,pose){
    const key=[name,bKey,pose.eyes,!!pose.blush,!!pose.yawn,pose.tall||0,pose.wave||0].join();
    return poses[key]||(poses[key]=layer(g=>drawPose(g,bKey,pose),name==='evening'&&dusk.step?duskMixLight(dusk.step):get(name).look.light));
  }
  const morning=layer(()=>{}); // the scene that comes through at sunrise
  let last=-1e3,drawn='',shown='';
  function frame(t){
    requestAnimationFrame(frame);
    if(t-last<100)return;
    last=t;
    const now=timeNow(),name=currentView(clockNow()),look=LOOKS[name],night=name==='night',time=timeText();
    if(name!==shown){
      if(night){brightUntil=t;signUntil=t+5*MIN} // dims in steps, then stays dim
      react=null;hearts=[];
      shown=name;nextBlink=t+2000;document.body.dataset.view=name;
      showPanel();
    }
    const sea=Math.floor(t/(night?1400:700)),slow=Math.floor(t/(night?1400:350)),done=timer.state==='done',busy=react||hearts.length,level=night?(done?NIGHT_LEVELS.length-1:nightLevel(t)):0;
    const stage=name==='evening'?Math.ceil(duskAt(clockNow())*DUSK_STEPS):0;
    if(outside.key!==sceneKey){sceneKey=outside.key;layers={};poses={};dusk.step=-1} // new weather, season or moon: paint it all again
    if(stage!==dusk.step)setDusk(stage);
    const bed=bedtime?now-bedtime.start:-1,dark=bed<0?0:bedDark(bed);
    let pose=poseAt(t,eyesAt(t,stage?DUSK_EYES[stage>DUSK_STEPS/2?1:0]:look.eyes));
    if(!react)pose=restPose(t,pose,stage);
    if(done)pose={eyes:'happy',dx:0,dy:Math.floor(t/250)%4===1?-3:0,word:''};
    const ringing=alarm.state==='ringing',count=timerText(now),rise=night?sunriseAt(now):0;
    const next=night&&alarmSoon(now)?clockText(alarm.time):'';
    document.body.classList.toggle('dim',dark>0); // the speech bubble dims with the room
    const falling=outsideStep(t,night),flash=!night&&!bedtime&&flashing(t);
    // Nothing changed since the last frame: leave the screen alone.
    const key=[name,time,sea,slow,bKey,pose.eyes,level,busy?t:0,done?Math.floor(t/250):0,ringing,count,timer.state,next,Math.floor(rise*200),stage,dark,pose.yawn,pose.tall,pose.wave,sceneKey,falling,flash,surprise?t:0].join();
    if(key===drawn)return;
    drawn=key;
    const unlit=bed>=BED_LAMP&&look.lampOn,l=get(unlit?'unlit':name);
    view.drawImage(stage&&!unlit?dusk.background:l.background,0,0);
    drawShimmer(view,unlit||stage>DUSK_STEPS/2?get('dusk').look:l.look,sea);
    if(!night&&outside.season==='summer'&&calm())paneSprite(view,SAILBOAT,WIN.x-14+Math.floor(t/3000)%184,HORIZON-6,SEA_PAL);
    drawSurpriseOutside(view,t);
    if(flash)drawFlash(view);
    drawFalling(view,t,name);
    if(outside.lights)drawLights(view,night?0:sea);
    view.drawImage(l.lamp,0,0); // stands in front of the moving sea
    if(!night&&!ringing)drawTime(view,time);
    if(look.steam)drawSteam(view,slow);
    view.drawImage(poseLayer(unlit?'unlit':name,pose),pose.dx,pose.dy);
    drawButterfly(view,t);
    if(done)drawSign(view,pose.dy);
    drawHearts(view,t);
    if(dark){view.fillStyle='rgba(5,2,0,'+dark+')';view.fillRect(0,0,256,192)}
    if(bubble.textContent!==pose.word){bubble.textContent=pose.word;bubble.hidden=!pose.word}
    if(night){
      warmDim(view,Math.max(NIGHT_LEVELS[level],rise&&.2+.65*Math.min(1,rise*2)));
      if(rise>.25){
        const m=get('morning'),g=morning.getContext('2d');
        g.drawImage(m.background,0,0);g.drawImage(m.lamp,0,0);g.drawImage(poseLayer('morning',pose),pose.dx,pose.dy);
        sunriseMix(view,morning,rise);
      }
      const amber=NIGHT_CLOCK[Math.max(level,Math.floor(rise*4.99))];
      drawBigTime(view,time,amber);
      if(next)drawNextAlarm(view,next,amber);
      if(!react&&!done)drawSnore(view,slow,amber);
      if(count)drawCount(view,count,NIGHT_CLOCK[Math.min(4,level+2)],'#050200'); // brighter than the clock below it
    }
    else if(ringing)drawBig(view,time,94,44,4,WHITE,INK);
    else if(count&&!(done&&Math.floor(t/500)%2))drawCount(view,count,timer.state==='pause'?'#c9cdf5':WHITE,INK);
  }
  requestAnimationFrame(frame);
  beat();setInterval(beat,250); // timer, alarm and sound keep time even if drawing slows down
}

fetch('books.json')
  .then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()})
  .then(j=>Array.isArray(j.books)?j.books:[])
  .catch(e=>{console.error('Could not read books.json, so the shelf is empty:',e);return []})
  .then(start);
