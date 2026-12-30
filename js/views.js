// Which view to show: the daily schedule, a view picked by hand, and saving both on this device.
const VIEWS=['morning','day','evening','night'];
const DEFAULT_STARTS={morning:6*60,day:10*60,evening:18*60,night:22*60}; // minutes after midnight
const HOUR_24=false; // true shows 18:00 instead of 6:00
const STORE='pixel-bedside.views';
let clockNow=()=>new Date();

// Valid when the four starts are all different and follow each other around the clock.
function startsOk(s){
  if(!s||VIEWS.some(v=>!Number.isInteger(s[v])||s[v]<0||s[v]>1439))return false;
  let total=0;
  VIEWS.forEach((v,i)=>{total+=((s[VIEWS[(i+1)%4]]-s[v]+1440)%1440)||1440});
  return total===1440;
}

let starts=Object.assign({},DEFAULT_STARTS),picked=null; // picked = {view, until (ms)}
try{
  const saved=JSON.parse(localStorage.getItem(STORE))||{};
  if(startsOk(saved.starts))starts=saved.starts;
  if(saved.picked&&VIEWS.includes(saved.picked.view)&&Number.isFinite(saved.picked.until))picked=saved.picked;
}catch(e){console.warn('Saved views could not be read, using the defaults:',e)}
function saveViews(){
  try{localStorage.setItem(STORE,JSON.stringify({starts,picked}))}catch(e){console.warn('Views could not be saved:',e)}
}

function scheduledView(now){
  const m=now.getHours()*60+now.getMinutes(),order=VIEWS.slice().sort((a,b)=>starts[a]-starts[b]);
  return order.filter(v=>starts[v]<=m).pop()||order[3]; // before the first start it is still last night
}
function nextChange(now){
  return VIEWS.map(view=>{
    const at=new Date(now);at.setHours(0,starts[view],0,0);
    if(at<=now){at.setDate(at.getDate()+1);at.setHours(0,starts[view],0,0)}
    return {view,at:at.getTime()};
  }).sort((a,b)=>a.at-b.at)[0];
}
// How far the last hour before Night is, 0 to 1. Only in a real evening, not one picked by hand.
function duskAt(now){
  if(scheduledView(now)!=='evening')return 0;
  const long=Math.min(60,(starts.night-starts.evening+1440)%1440)*60000;
  return Math.max(0,1-(nextChange(now).at-now.getTime())/long);
}
function currentView(now){
  if(alarm.state!=='idle')return 'morning';
  if(bedtime)return bedtime.from;
  if(alarm.asleep){if(now.getTime()<alarm.asleep)return 'night';setAlarm({asleep:0})}
  if(picked&&now.getTime()>=picked.until){picked=null;saveViews()}
  return picked?picked.view:scheduledView(now);
}
function pickView(view){ // null means Auto
  picked=view&&{view,until:nextChange(clockNow()).at};
  if(alarm.asleep)setAlarm({asleep:0});
  saveViews();
}
function movedStarts(view,minutes){
  const s=Object.assign({},starts,{[view]:(starts[view]+minutes+1440)%1440});
  return startsOk(s)?s:null;
}
function moveStart(view,minutes){
  const s=movedStarts(view,minutes);if(!s)return;
  starts=s;
  if(picked)picked.until=nextChange(clockNow()).at;
  saveViews();
}
