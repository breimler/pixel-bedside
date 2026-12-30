// Kitchen timer. It remembers when it ends, not how long it has run, so it survives view changes and reloads.
const TIMER_STORE='pixel-bedside.timer',MIN=60000;
const PRESETS=[1,3,5,10,15,30],TIMER_MAX=180,TIMER_RINGS=5*MIN,TIMER_LATE=60*MIN;
let timer={state:'off',end:0,left:0,custom:20}; // off, run, pause or done
try{
  const s=JSON.parse(localStorage.getItem(TIMER_STORE));
  if(s&&['off','run','pause','done'].includes(s.state)&&Number.isFinite(s.end)&&Number.isFinite(s.left)&&s.left>=0&&s.left<=(TIMER_MAX+1)*MIN
    &&Number.isInteger(s.custom)&&s.custom>=1&&s.custom<=TIMER_MAX)timer=s;
}catch(e){console.warn('The saved timer could not be read:',e)}
function setTimer(change){
  Object.assign(timer,change);
  try{localStorage.setItem(TIMER_STORE,JSON.stringify(timer))}catch(e){console.warn('The timer could not be saved:',e)}
}
const timeNow=()=>clockNow().getTime();
const startTimer=minutes=>setTimer({state:'run',end:timeNow()+minutes*MIN,left:0});
const stopTimer=()=>setTimer({state:'off',end:0,left:0});
function pauseTimer(){
  if(timer.state==='run')setTimer({state:'pause',left:Math.max(0,timer.end-timeNow())});
  else if(timer.state==='pause')setTimer({state:'run',end:timeNow()+timer.left,left:0});
}
function addMinute(){
  const left=timer.state==='pause'?timer.left:timer.end-timeNow(),more=Math.min(TIMER_MAX*MIN,left+MIN);
  setTimer(timer.state==='pause'?{left:more}:{end:timeNow()+more});
}
function timerBeat(now){
  if(timer.state==='run'&&now>=timer.end){
    if(now-timer.end>TIMER_LATE)stopTimer(); // the page slept far past it
    else{setTimer({state:'done',end:now});openPanel(null)}
  }
  else if(timer.state==='done'&&now-timer.end>=TIMER_RINGS)stopTimer();
}
function countText(ms){
  const s=Math.ceil(ms/1000),h=Math.floor(s/3600),m=Math.floor(s/60)%60,two=n=>String(n).padStart(2,'0');
  return (h?h+':'+two(m):m)+':'+two(s%60);
}
const timerText=now=>timer.state==='off'?'':timer.state==='done'?'0:00':countText(timer.state==='pause'?timer.left:Math.max(0,timer.end-now));
