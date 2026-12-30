// The corner buttons and their panels, plus the buttons that appear on the scene.
const $=id=>document.getElementById(id);
const title=v=>v[0].toUpperCase()+v.slice(1);
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e};
const press=(b,on)=>b.setAttribute('aria-pressed',String(on));
const add=(parent,b,run)=>{b.addEventListener('click',run);$(parent).append(b);return b};
const click=(id,run)=>$(id).addEventListener('click',run);
// Numbers are drawn with the clock digits, because 2 and 5 look alike in Pixelify Sans.
function showDigits(canvas,text,scale){
  const w=textWidth(text);canvas.width=w;canvas.height=11;
  canvas.style.width='calc(var(--s)*'+w*scale+')';canvas.style.height='calc(var(--s)*'+11*scale+')';
  drawDigits(canvas.getContext('2d'),text,0,0,1,document.body.dataset.view==='night'?'#b8701a':INK);
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label',text);
}
const clockText=min=>{const h=Math.floor(min/60);return (HOUR_24?String(h).padStart(2,'0'):h%12||12)+':'+String(min%60).padStart(2,'0')};
const halfText=min=>HOUR_24?'':min<720?'AM':'PM';
function numberButton(parent,n,scale,label,run){
  const b=make('button','px'),c=make('canvas');
  if(n)b.append(c);else b.textContent='Off';
  if(label)b.append(make('span','',label));
  b.setAttribute('aria-label',n?n+' minutes':'Off');
  add(parent,b,run);return {n,b,paint(){if(n)showDigits(c,String(n),scale)}};
}

// ---- Opening and closing ----
const PANELS={timer:$('p-timer'),alarm:$('p-alarm'),sounds:$('p-sounds'),views:$('p-views'),weather:$('p-weather')};
let opened=null;
function openPanel(name){
  opened=name;$('tools').hidden=!!name;
  if(name==='weather')openPlace(!place);
  for(const k of Object.keys(PANELS)){PANELS[k].hidden=k!==name;$('t-'+k).setAttribute('aria-expanded',String(k===name))}
  showPanel();
}
for(const k of Object.keys(PANELS)){
  click('t-'+k,()=>openPanel(opened===k?null:k));
  PANELS[k].querySelector('.done').addEventListener('click',()=>openPanel(null));
}
$('scene').addEventListener('click',()=>openPanel(null));
function showPanel(){if(opened)SHOW[opened]()}

// ---- Timer ----
const presets=PRESETS.map(n=>numberButton('presets',n,2,'min',()=>{startTimer(n);openPanel(null)}));
for(const n of [-10,-1])add('custom-less',make('button','px',String(n)),()=>changeCustom(n));
for(const n of [1,10])add('custom-more',make('button','px','+'+n),()=>changeCustom(n));
function changeCustom(n){setTimer({custom:Math.max(1,Math.min(TIMER_MAX,timer.custom+n))});showPanel()}
click('custom-start',()=>{startTimer(timer.custom);openPanel(null)});
click('timer-pause',pauseTimer);click('timer-more',addMinute);click('timer-cancel',stopTimer);

// ---- Alarm ----
const DAYS=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const moveAlarm=m=>{changeAlarm({time:(alarm.time+m+1440)%1440});showPanel()};
click('hour-less',()=>moveAlarm(-60));click('hour-more',()=>moveAlarm(60));
click('min-less',()=>moveAlarm(-5));click('min-more',()=>moveAlarm(5));
click('alarm-on',()=>{changeAlarm({on:!alarm.on});showPanel()});
const days=DAYS.map((name,d)=>{
  const b=make('button','px',name[0]);b.setAttribute('aria-label',name);
  return add('days',b,()=>{changeAlarm({days:alarm.days.includes(d)?alarm.days.filter(x=>x!==d):alarm.days.concat(d)});showPanel()});
});
const rises=RISE_CHOICES.map(n=>numberButton('rises',n,1,'',()=>{changeAlarm({rise:n});showPanel()}));
click('goodnight',goodnight);
click('snooze',()=>snoozeAlarm(true));click('alarm-stop',()=>stopAlarm());

// ---- Sounds ----
click('rain-on',()=>{if(rain)stopRain();else startRain();showPanel()});
const changeRain=n=>{sound.rainVol=Math.max(1,Math.min(10,sound.rainVol+n));saveSound();showPanel()};
click('rain-less',()=>changeRain(-1));click('rain-more',()=>changeRain(1));
const sleeps=SLEEP_CHOICES.map(n=>numberButton('sleeps',n,1,'',()=>{sound.sleep=n;saveSound();setSleep();showPanel()}));
click('rain-offer',()=>{startRain();showButtons(timeNow())});
click('pets-on',()=>{sound.pets=!sound.pets;saveSound();showPanel()});

// ---- Views and buddy ----
const choices=[null].concat(VIEWS).map(view=>({view,b:add('choices',make('button','px',view?title(view):'Auto'),()=>{pickView(view);openPanel(null)})}));
const portraits=Object.keys(BUDDIES).map(key=>{
  const b=make('button','px'),pic=make('canvas');pic.width=20;pic.height=18;
  b.setAttribute('aria-label',BUDDIES[key].name+' the '+BUDDIES[key].kind.toLowerCase());
  b.append(pic,make('span','',BUDDIES[key].name));
  add('buddies',b,()=>{chooseBuddy(key);describeScene();openPanel(null)});
  return {key,b,pic};
});
function describeScene(){
  const b=buddy();
  $('scene').setAttribute('aria-label','A desk by a window over the sea, with a lamp, a clock, a mug, a bookshelf and '+b.name+' the '+b.kind.toLowerCase());
}
describeScene();
const rows=VIEWS.map(view=>{
  const row=make('div','row'),less=make('button','px','-'),box=make('span','time'),time=make('canvas'),half=make('span','half'),more=make('button','px','+');
  less.setAttribute('aria-label',title(view)+' starts 15 minutes earlier');
  more.setAttribute('aria-label',title(view)+' starts 15 minutes later');
  less.addEventListener('click',()=>{moveStart(view,-15);showPanel()});
  more.addEventListener('click',()=>{moveStart(view,15);showPanel()});
  box.append(time);row.append(make('span','name',title(view)+' from'),less,box,half,more);
  $('times').append(row);
  return {view,less,more,time,half};
});

const SHOW={
  weather:()=>showForecast(),
  timer(){
    presets.forEach(p=>p.paint());
    showDigits($('custom-time'),countText(timer.custom*MIN),1);
  },
  alarm(){
    press($('alarm-on'),alarm.on);$('alarm-on').textContent=alarm.on?'On':'Off';
    showDigits($('alarm-time'),clockText(alarm.time),2);$('alarm-half').textContent=halfText(alarm.time);
    days.forEach((b,d)=>press(b,alarm.days.includes(d)));
    rises.forEach(r=>{r.paint();press(r.b,r.n===alarm.rise)});
    const day=alarm.next&&DAYS[new Date(alarm.next).getDay()];
    $('alarm-status').textContent=!alarm.on?'The alarm is off.':!day?'Pick at least one day.':
      'Rings '+day+', only if this page stays open and the screen stays on.';
  },
  sounds(){
    press($('rain-on'),!!rain);$('rain-on').textContent=rain?'On':'Off';
    showDigits($('rain-vol'),String(sound.rainVol),1);
    $('rain-less').disabled=sound.rainVol<=1;$('rain-more').disabled=sound.rainVol>=10;
    sleeps.forEach(s=>{s.paint();press(s.b,s.n===sound.sleep)});
    press($('pets-on'),sound.pets);$('pets-on').textContent=sound.pets?'On':'Off';
  },
  views(){
    const now=clockNow(),view=currentView(now),next=nextChange(now);
    for(const c of choices)press(c.b,(picked?picked.view:null)===c.view);
    $('status').textContent=alarm.asleep?'Goodnight: dark until '+(alarm.asleep===alarm.next?'the alarm.':'morning.'):
      picked?title(view)+' picked, until the next start time.':'Auto: '+title(view)+' now, '+title(next.view)+' next.';
    for(const p of portraits){
      press(p.b,p.key===bKey);
      const g=p.pic.getContext('2d');g.clearRect(0,0,20,18);
      blit(g,spriteRows(BUDDIES[p.key],'open'),0,0,null,BUDDIES[p.key].pal);
      if(view==='night')warmDim(g,.5,20,18);
    }
    for(const r of rows){
      showDigits(r.time,clockText(starts[r.view]),1);r.half.textContent=halfText(starts[r.view]);
      r.less.disabled=!movedStarts(r.view,-15);r.more.disabled=!movedStarts(r.view,15);
    }
  }
};

// ---- Buttons on the scene ----
// One button in the corner of the desk shows whatever matters most right now.
function deskMessage(now){
  if(alarm.state==='ringing')return soundReady()?null:['sound','Sound is off. Tap here.'];
  if(alarm.missed)return ['missed','Missed alarm: the page was asleep'];
  if(!soundReady()&&(alarmSoon(now)||alarm.state==='snoozed'||timer.state==='run'||timer.state==='done'))return ['sound','Sound is off. Tap here.'];
  if(alarm.state==='snoozed')return ['snooze','End snooze'];
  if(!alarm.asleep&&['evening','night'].includes(currentView(new Date(now))))return ['goodnight','Goodnight'];
  return null;
}
let deskKind='';
click('desk',()=>{
  if(deskKind==='goodnight')goodnight();
  else if(deskKind==='snooze')stopAlarm();
  else if(deskKind==='missed')setAlarm({missed:false});
  showButtons(timeNow());
});
function showButtons(now){
  const message=opened||bedtime?null:deskMessage(now),desk=$('desk');
  deskKind=message?message[0]:'';desk.hidden=!message;
  if(message&&desk.textContent!==message[1])desk.textContent=message[1];
  $('tools').hidden=!!opened||!!bedtime;
  $('rain-offer').hidden=!!opened||!!bedtime||!!rain||alarm.state!=='idle'||currentView(new Date(now))!=='evening'||!duskAt(new Date(now));
  $('timerbar').hidden=!!opened||!!bedtime||!['run','pause'].includes(timer.state);
  const label=timer.state==='pause'?'Go on':'Pause';if($('timer-pause').textContent!==label)$('timer-pause').textContent=label;
  $('ring').hidden=alarm.state!=='ringing';
}
// When the timer is done, a tap anywhere stops it and does nothing else. The alarm has its own buttons.
$('stage').addEventListener('click',e=>{
  if(bedtime&&timeNow()-bedtime.start>400){e.stopPropagation();e.preventDefault();endBedtime();return} // a tap skips the goodnight sequence
  if(timer.state!=='done'||timeNow()-timer.end<600||e.target.closest('#ring'))return;
  e.stopPropagation();e.preventDefault();stopTimer();showButtons(timeNow());
},true);

function beat(){
  const now=timeNow();
  timerBeat(now);alarmBeat(now);soundBeat(now);bedBeat(now);greetBeat();weatherBeat(now);outsideBeat(now);surpriseBeat(now);showButtons(now);showSign(now);
}
