// Alarm clock: one time, chosen weekdays, sunrise before it, snooze, and the Goodnight button.
// It can only ring while this page is open and the screen is on.
const ALARM_STORE='pixel-bedside.alarm';
const SNOOZE_MS=9*MIN,UNANSWERED_MS=10*MIN,LATE_MS=30*MIN,RISE_CHOICES=[0,10,20,30];
let alarm={on:false,time:7*60,days:[1,2,3,4,5],rise:20, // days: 0 is Sunday
  next:0,state:'idle',first:0,since:0,ignored:0,asleep:0,missed:false}; // state: idle, ringing or snoozed
try{
  const s=JSON.parse(localStorage.getItem(ALARM_STORE));
  const nums=s&&['next','first','since','ignored','asleep'].every(k=>Number.isFinite(s[k]));
  if(nums&&Number.isInteger(s.time)&&s.time>=0&&s.time<1440&&Array.isArray(s.days)&&s.days.every(d=>Number.isInteger(d)&&d>=0&&d<7)
    &&RISE_CHOICES.includes(s.rise)&&['idle','ringing','snoozed'].includes(s.state))alarm=Object.assign(alarm,s,{on:s.on===true,missed:s.missed===true});
}catch(e){console.warn('The saved alarm could not be read:',e)}
function setAlarm(change){
  Object.assign(alarm,change);
  try{localStorage.setItem(ALARM_STORE,JSON.stringify(alarm))}catch(e){console.warn('The alarm could not be saved:',e)}
}

function nextAlarm(after){ // 0 when it will not ring
  if(alarm.on)for(let d=0;d<8;d++){
    const at=new Date(after);at.setDate(at.getDate()+d);at.setHours(0,alarm.time,0,0);
    if(at.getTime()>after&&alarm.days.includes(at.getDay()))return at.getTime();
  }
  return 0;
}
const alarmSoon=now=>alarm.next>0&&alarm.next-now<=24*60*MIN;
function sleepUntil(now){ // stay dark until the alarm, or until morning when there is none tonight
  if(alarm.next&&alarm.next-now<16*60*MIN)return alarm.next;
  const at=new Date(now);at.setHours(0,starts.morning,0,0);
  if(at.getTime()<=now){at.setDate(at.getDate()+1);at.setHours(0,starts.morning,0,0)}
  return at.getTime();
}
function changeAlarm(change){ // a new setting also ends any snooze
  const now=timeNow();
  setAlarm(Object.assign({state:'idle',missed:false},change));
  setAlarm({next:nextAlarm(now)});
  if(alarm.asleep)setAlarm({asleep:sleepUntil(now)});
}
function goodnight(){
  if(bedtime)return;
  const from=currentView(clockNow());
  pickView(null);setAlarm({asleep:sleepUntil(timeNow()),missed:false});openPanel(null);
  startBedtime(from);
}
function startRinging(now,first){
  setAlarm({state:'ringing',since:now,first:first?now:alarm.first,missed:false});
  stopRain();openPanel(null);
}
function snoozeAlarm(byHand){
  const now=timeNow();setAlarm({state:'snoozed',since:now+SNOOZE_MS,first:now+SNOOZE_MS,ignored:byHand?0:alarm.ignored+1});
}
function stopAlarm(missed){
  setAlarm({state:'idle',asleep:0,ignored:0,missed:missed===true});
  justUp=missed!==true;
  pickView(scheduledView(clockNow())==='night'?'morning':null); // up before the morning view starts
}
function alarmBeat(now){
  if(alarm.next&&now>=alarm.next){
    const late=now-alarm.next;setAlarm({next:nextAlarm(now)});
    if(alarm.state==='idle'){if(late<=LATE_MS){setAlarm({ignored:0});startRinging(now,true)}else setAlarm({missed:true,asleep:0})}
  }
  const waited=now-alarm.since;
  if(alarm.state==='ringing'&&waited>=UNANSWERED_MS){if(waited>LATE_MS||alarm.ignored>=3)stopAlarm(true);else snoozeAlarm(false)}
  else if(alarm.state==='snoozed'&&waited>=0){if(waited>LATE_MS)stopAlarm(true);else startRinging(now,true)}
}
// How far the sunrise is, 0 to 1.
function sunriseAt(now){
  if(!alarm.next||!alarm.rise||alarm.state!=='idle')return 0;
  return Math.max(0,1-(alarm.next-now)/(alarm.rise*MIN));
}
