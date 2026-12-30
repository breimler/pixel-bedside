// Weather from Open-Meteo (free, no key). Only rounded coordinates are sent. The place is chosen in the app (js/place.js).
const WEATHER_STORE='pixel-bedside.weather',PLACE_STORE='pixel-bedside.place';
const WEATHER_EVERY=30*MIN,WEATHER_RETRY=5*MIN,WEATHER_KEEP=6*60*MIN;
const KINDS={clear:'Clear',partly:'Some clouds',cloudy:'Cloudy',fog:'Foggy',rain:'Rain',snow:'Snow',storm:'Storms'};
function kindOf(code){ // WMO weather codes
  if(code<=1)return 'clear';
  if(code===2)return 'partly';
  if(code===3)return 'cloudy';
  if(code===45||code===48)return 'fog';
  if((code>=71&&code<=77)||code===85||code===86)return 'snow';
  if(code>=95)return 'storm';
  if(code>=51)return 'rain';
  return 'cloudy';
}

let place=null,forecast=null,weatherNext=0,weatherBusy=false; // forecast = {at, place, now, days}
const num=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi;
const placeKey=p=>[p.latitude,p.longitude,p.units].join();
function readPlace(c){
  if(!c||!num(c.latitude,-90,90)||!num(c.longitude,-180,180))return null;
  const round=v=>Math.round(v*10)/10; // about six miles
  return {city:typeof c.city==='string'?c.city:'',latitude:round(c.latitude),longitude:round(c.longitude),units:c.units==='celsius'?'celsius':'fahrenheit'};
}
function readForecast(j,at){ // throws when anything is missing, so bad data is never shown
  const c=j.current,d=j.daily,temp=v=>{if(!num(v,-150,160))throw new Error('bad temperature');return Math.round(v)},code=v=>{if(!num(v,0,99))throw new Error('bad weather code');return kindOf(v)};
  if(!Array.isArray(d.time)||!d.time.length)throw new Error('bad forecast');
  return {at,place:placeKey(place),now:{temp:temp(c.temperature_2m),kind:code(c.weather_code)},
    days:d.time.map((date,i)=>({date:String(date),kind:code(d.weather_code[i]),high:temp(d.temperature_2m_max[i]),low:temp(d.temperature_2m_min[i])}))};
}
function fetchWeather(){
  weatherBusy=true;
  const asked=place; // an answer for a place that has since been changed is dropped
  const stop=new AbortController(),limit=setTimeout(()=>stop.abort(),15000);
  const url='https://api.open-meteo.com/v1/forecast?latitude='+place.latitude+'&longitude='+place.longitude+
    '&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&temperature_unit='+place.units+'&timezone=auto&forecast_days=3';
  return fetch(url,{signal:stop.signal,credentials:'omit',referrerPolicy:'no-referrer'})
    .then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()})
    .then(j=>{
      if(place!==asked)return;
      forecast=readForecast(j,timeNow());weatherNext=timeNow()+WEATHER_EVERY;
      try{localStorage.setItem(WEATHER_STORE,JSON.stringify(forecast))}catch(e){console.warn('The forecast could not be saved:',e)}
    })
    .catch(e=>{console.warn('No new forecast, trying again in five minutes:',e.message);if(place===asked)weatherNext=timeNow()+WEATHER_RETRY})
    .then(()=>{clearTimeout(limit);weatherBusy=false;if(opened==='weather')showPanel()});
}
function weatherBeat(now){
  if(!place)return;
  if(forecast&&(now-forecast.at>WEATHER_KEEP||now<forecast.at-WEATHER_KEEP))forecast=null; // too old to trust
  if(!weatherBusy&&(now>=weatherNext||weatherNext-now>WEATHER_EVERY))fetchWeather();
}
function dayForecast(now,ahead){ // by this device's own date, so it always agrees with the clock
  if(!forecast)return null;
  const d=new Date(now);d.setDate(d.getDate()+ahead);
  const date=[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-');
  return forecast.days.find(d=>d.date===date)||null;
}
function setPlace(p){ // a new place or new units: forget the old forecast and ask again
  place=p;forecast=null;weatherNext=0;
  try{localStorage.setItem(PLACE_STORE,JSON.stringify(place));localStorage.removeItem(WEATHER_STORE)}catch(e){console.warn('The place could not be saved:',e)}
}
try{place=readPlace(JSON.parse(localStorage.getItem(PLACE_STORE)))}catch(e){console.warn('The saved place could not be read:',e)}
if(place)try{
  const f=JSON.parse(localStorage.getItem(WEATHER_STORE));
  if(f&&f.place===placeKey(place)&&num(f.at,0,1e14)&&num(f.now.temp,-150,160)&&KINDS[f.now.kind]&&f.days.every(d=>KINDS[d.kind]&&num(d.high,-150,160)&&num(d.low,-150,160)))forecast=f;
}catch(e){console.warn('The saved forecast could not be read:',e)}

// ---- Moon phase from the date: 0 new, .25 first quarter, .5 full, .75 last quarter ----
function moonPhase(ms){
  const d=(ms-Date.UTC(2000,0,1,12))/864e5,sin=a=>Math.sin(a*Math.PI/180);
  const D=297.8502+12.19074912*d,M=357.5291+.98560028*d,A=134.9634+13.06499295*d; // elongation, sun and moon anomalies
  const angle=D+6.289*sin(A)-2.1*sin(M)+1.274*sin(2*D-A)+.658*sin(2*D)+.214*sin(2*A)+.11*sin(D);
  return ((angle/360)%1+1)%1;
}
const MOONS=['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent'];
function moonName(phase){ // the four main phases last about a day and a half
  const q=Math.round(phase*4);
  return Math.abs(phase*4-q)<.1?MOONS[(q%4)*2]:MOONS[Math.floor(phase*4)*2+1];
}

// ---- Pictures ----
const CLOUD_ROWS=['....KKKK.....','...KWWWWKK...','.KKWWWWWWWK..','KWWWWWWWWWWK.','KWWWWWWWWWWWK','KGGGGGGGGGGGK','.KKKKKKKKKKK.'],EMPTY='.............';
const ICONS={
  clear:['......Y......','..Y.......Y..','....KKKKK....','...KYYYYYK...','...KYYYYYK...','Y..KYYYYYK..Y','...KYYYYYK...','...KYYYYYK...','....KKKKK....','..Y.......Y..','......Y......'],
  partly:['........Y....','.....KKKK..Y.','....KYYYYK...','...KYYYYYYK.Y','....KKKKYYK..','...KWWWWKKK..','.KKWWWWWWWK..','KWWWWWWWWWWK.','KWWWWWWWWWWWK','KGGGGGGGGGGGK','.KKKKKKKKKKK.'],
  cloudy:[EMPTY,EMPTY].concat(CLOUD_ROWS,[EMPTY,EMPTY]),
  fog:[EMPTY,'..VVVVVVVV...',EMPTY,'VVVVVVVVVVV..',EMPTY,'..VVVVVVVVVVV',EMPTY,'VVVVVVVVVV...',EMPTY,'...VVVVVVVV..',EMPTY],
  rain:CLOUD_ROWS.concat([EMPTY,'..B...B...B..','.B...B...B...',EMPTY]),
  snow:CLOUD_ROWS.concat([EMPTY,'..V...V...V..',EMPTY,'....V...V....']),
  storm:CLOUD_ROWS.concat(['.....YYY.....','.B..YYY...B..','......YY.....','.....Y.......'])
};
const ICON_PAL={K:'#1a1f52',W:'#fbf7ff',G:'#c9cdf5',Y:'#ffc94d',B:'#4f9ff0',V:'#9b7ad8'};
function showIcon(canvas,kind){
  canvas.width=13;canvas.height=11;const g=canvas.getContext('2d');
  blit(g,ICONS[kind],0,0,null,ICON_PAL);
  if(document.body.dataset.view==='night'||document.body.classList.contains('dim'))warmDim(g,.75,13,11);
}
// Tiny digits for the high and low on the desk sign, with a clearly different 2 and 5.
const SMALL={0:'### #.# #.# #.# ###',1:'.#. ##. .#. .#. ###',2:'##. ..# .#. #.. ###',3:'### ..# .## ..# ###',4:'#.# #.# ### ..# ..#',5:'### #.. ##. ..# ##.',6:'#.. #.. ### #.# ###',7:'### ..# ..# .#. .#.',8:'### #.# ### #.# ###',9:'### #.# ### ..# ..#','-':'... ... ### ... ...'};
function drawSmall(g,text,x,y,color){[...text].forEach((ch,n)=>SMALL[ch].split(' ').forEach((row,j)=>{for(let i=0;i<3;i++)if(row[i]==='#')rect(g,color,x+n*4+i,y+j,1,1)}))}

// ---- The sign on the desk: now by day, tomorrow in the evening and as you go to bed ----
let signUntil=0,signShown='';
function signDay(now){
  const view=document.body.dataset.view,late=bedtime||view==='evening'||view==='night';
  if(!place)return bedtime||view==='night'?null:{label:'Weather',kind:'partly',setup:true};
  if(!late)return forecast&&{label:'Now',kind:forecast.now.kind,big:forecast.now.temp,day:dayForecast(now,0)};
  const early=new Date(now).getHours()<12,day=dayForecast(now,early?0:1); // after midnight, "tomorrow" has become today
  return day&&{label:early?'Today':'Tomorrow',kind:day.kind,big:day.high,low:day.low};
}
function showSign(now){
  const t=performance.now(),sign=$('t-weather'),night=document.body.dataset.view==='night';
  const s=signDay(now),hide=!s||!!opened||alarm.state==='ringing'||(night&&t>signUntil&&t>brightUntil+2000);
  sign.hidden=hide;
  if(hide)return;
  const dim=night||document.body.classList.contains('dim'),key=JSON.stringify(s)+dim;
  if(key===signShown)return;
  signShown=key;
  $('sign-setup').hidden=!s.setup;$('sign-numbers').hidden=!!s.setup;
  if(s.setup){showIcon($('sign-icon'),s.kind);$('sign-label').textContent=s.label;sign.setAttribute('aria-label','Choose a city for the weather');return}
  const big=s.big+'°',small=s.label==='Now'?(s.day?[String(s.day.high),String(s.day.low)]:[]):[String(s.low)];
  const w=textWidth(big),c=$('sign-numbers'),g=(c.width=w+2+(small.length?Math.max(...small.map(n=>n.length))*4-1:0),c.height=11,c.getContext('2d'));
  c.style.width='calc(var(--s)*'+c.width+')';c.style.height='calc(var(--s)*11)';
  drawDigits(g,big,0,0,1,dim?'#b8701a':INK);
  const warm=dim?'#b8701a':'#d6409a',cool=dim?'#8a4c0c':'#4a58b4';
  if(small.length===2){drawSmall(g,small[0],w+2,0,warm);drawSmall(g,small[1],w+2,6,cool)}
  else if(small.length)drawSmall(g,small[0],w+2,6,cool);
  showIcon($('sign-icon'),s.kind);$('sign-label').textContent=s.label;
  sign.setAttribute('aria-label',s.label+': '+KINDS[s.kind]+', '+s.big+' degrees. Open the forecast.');
}
function showForecast(){
  $('w-forecast').hidden=placing;$('w-place').hidden=!placing;
  if(placing){showPlace();return}
  const now=timeNow(),phase=moonPhase(now);
  $('w-city').textContent=place&&place.city||'Weather';
  [0,1].forEach(n=>{
    const day=dayForecast(now,n),box=$('w-day'+n);
    box.querySelector('.w-word').textContent=day?KINDS[day.kind]:weatherBusy||!weatherNext?'Loading...':'No forecast';
    box.querySelector('.w-numbers').hidden=!day;box.querySelector('.w-icon').hidden=!day;
    if(!day)return;
    showIcon(box.querySelector('.w-icon'),day.kind);
    showDigits(box.querySelector('.w-high'),day.high+'°',1);showDigits(box.querySelector('.w-low'),day.low+'°',1);
  });
  $('w-moon').textContent=moonName(phase)+' tonight';
}
