// All sounds are generated here, so there are no files to load. Browsers allow sound only after a tap.
const SOUND_STORE='pixel-bedside.sound';
const SLEEP_CHOICES=[0,15,30,60],FADE_OUT_MS=60000;
const sound={rainVol:4,sleep:30,pets:true};
try{
  const s=JSON.parse(localStorage.getItem(SOUND_STORE))||{};
  if(Number.isInteger(s.rainVol)&&s.rainVol>=1&&s.rainVol<=10)sound.rainVol=s.rainVol;
  if(SLEEP_CHOICES.includes(s.sleep))sound.sleep=s.sleep;
  if(typeof s.pets==='boolean')sound.pets=s.pets;
}catch(e){console.warn('Saved sound settings could not be read:',e)}
function saveSound(){try{localStorage.setItem(SOUND_STORE,JSON.stringify(sound))}catch(e){console.warn('Sound settings could not be saved:',e)}}

let audio=null,out=null,noise=null; // context, main output, shared noise recording
const soundReady=()=>!!audio&&audio.state==='running';

function noiseBuffer(ctx){ // eight seconds of soft hiss with drops, blended so the loop has no seam
  const rate=ctx.sampleRate,n=rate*8,over=rate>>1,raw=new Float32Array(n+over),r=rng(42);
  let low=0;
  for(let i=0;i<raw.length;i++){const w=r()*2-1;low+=(w-low)*.12;raw[i]=low*.55+w*.07}
  for(let k=0;k<420;k++){let i=Math.floor(r()*(raw.length-900)),a=.08+r()*.22;const decay=.985+r()*.01;for(let j=0;j<800;j++){raw[i+j]+=(r()*2-1)*a;a*=decay}}
  const buf=ctx.createBuffer(1,n,rate),d=buf.getChannelData(0);
  for(let i=0;i<n;i++){const f=i<over?i/over:1;d[i]=raw[i]*Math.sqrt(f)+(f<1?raw[n+i]*Math.sqrt(1-f):0)}
  return buf;
}
function mainOutput(ctx){const c=ctx.createDynamicsCompressor();c.connect(ctx.destination);return c}
function loopNoise(ctx,buf){const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;return s}
function filter(ctx,type,freq){const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=freq;return f}
const chain=(...nodes)=>{nodes.reduce((a,b)=>(a.connect(b),b));return nodes[nodes.length-1]};

// An iPad in silent mode mutes generated sound unless the page is also playing a media file, so play a silent one in a loop.
let silence=null;
function silentFile(){ // half a second of nothing, as a WAV file
  const n=4000,v=new DataView(new ArrayBuffer(44+n)),text=(at,s)=>[...s].forEach((c,i)=>v.setUint8(at+i,c.charCodeAt(0)));
  text(0,'RIFF');v.setUint32(4,36+n,true);text(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,8000,true);v.setUint32(28,8000,true);v.setUint16(32,1,true);v.setUint16(34,8,true);text(36,'data');v.setUint32(40,n,true);
  for(let i=0;i<n;i++)v.setUint8(44+i,128);
  return new Blob([v],{type:'audio/wav'});
}
function beatSilentMode(){
  if(!('standalone' in navigator)||!(navigator.maxTouchPoints>1))return; // iPads and iPhones only
  if(!silence){silence=document.createElement('audio');silence.setAttribute('x-webkit-airplay','deny');silence.loop=true;silence.src=URL.createObjectURL(silentFile())}
  if(silence.paused){const p=silence.play();if(p&&p.catch)p.catch(()=>{})}
}

function unlockSound(){
  beatSilentMode();
  const C=window.AudioContext||window.webkitAudioContext;
  if(!C)return;
  if(!audio){
    audio=new C();out=mainOutput(audio);noise=noiseBuffer(audio);
    // A sound far too quiet to hear keeps the tablet from closing the audio overnight.
    const quiet=audio.createGain(),s=loopNoise(audio,noise);quiet.gain.value=.0003;chain(s,quiet,out);s.start();
  }
  if(audio.state!=='running'){const p=audio.resume();if(p&&p.catch)p.catch(()=>{})}
}
for(const n of ['touchend','pointerup','click','keydown'])addEventListener(n,unlockSound,true);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&audio)unlockSound()});

// ---- Notes ----
function note(ctx,dest,freq,at,len,vol,type){
  const o=ctx.createOscillator(),g=ctx.createGain();
  o.type=type||'sine';o.frequency.value=freq;
  g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+.02);g.gain.exponentialRampToValueAtTime(.0001,at+len);
  chain(o,g,dest);o.start(at);o.stop(at+len+.05);
}
const CHIME_EVERY=2.2,TUNE_EVERY=3.2;
function timerChime(ctx,dest,at){
  [[880,0],[1174.7,.16],[1568,.32],[1174.7,.75],[1568,.91]].forEach(([f,d])=>{note(ctx,dest,f,at+d,.7,.32,'triangle');note(ctx,dest,f*2,at+d,.35,.09)});
}
function alarmTune(ctx,dest,at,vol){
  [[392,0],[523.3,.4],[659.3,.8],[784,1.2],[659.3,1.8],[784,2.2]].forEach(([f,d])=>{note(ctx,dest,f,at+d,1.3,.42*vol,'triangle');note(ctx,dest,f*2,at+d,.7,.12*vol)});
}
// The alarm starts soft and reaches full strength after a minute.
const alarmVolume=ms=>.08+.92*Math.pow(Math.max(0,Math.min(1,ms/60000)),1.5);

let nextNote=0;
function playRinging(now){
  if(!soundReady())return;
  const alarmOn=alarm.state==='ringing';
  if(!alarmOn&&timer.state!=='done'){nextNote=0;return}
  if(audio.currentTime<nextNote-.4)return;
  const at=Math.max(audio.currentTime+.05,nextNote);
  if(alarmOn)alarmTune(audio,out,at,alarmVolume(now-alarm.first));else timerChime(audio,out,at);
  nextNote=at+(alarmOn?TUNE_EVERY:CHIME_EVERY);
}

// ---- Rain ----
let rain=null,rainUntil=0; // rain = {source, gain} while it plays
function rainLevel(now){
  const fade=rainUntil?Math.max(0,Math.min(1,(rainUntil-now)/FADE_OUT_MS)):1;
  return Math.pow(sound.rainVol/10,1.6)*1.4*fade*(timer.state==='done'?.25:1);
}
function rainNodes(ctx,dest,buf){
  const source=loopNoise(ctx,buf),gain=ctx.createGain();
  gain.gain.value=0;chain(source,filter(ctx,'highpass',250),filter(ctx,'lowpass',5200),gain,dest);
  source.start();return {source,gain};
}
function setSleep(){rainUntil=rain&&sound.sleep?clockNow().getTime()+sound.sleep*60000:0}
function startRain(){
  unlockSound();
  if(!audio||rain)return;
  rain=rainNodes(audio,out,noise);setSleep();
}
function stopRain(){
  if(!rain)return;
  const r=rain,t=audio.currentTime;rain=null;rainUntil=0;
  r.gain.gain.cancelScheduledValues(t);r.gain.gain.setTargetAtTime(0,t,.3);r.source.stop(t+2);
}
function soundBeat(now){
  if(rain&&rainUntil&&now>=rainUntil){stopRain();showPanel()}
  if(rain)rain.gain.gain.setTargetAtTime(rainLevel(now),audio.currentTime,.4);
  playRinging(now);
}

// ---- The buddy's voice ----
const VOICES={
  cat(ctx,dest,buf,t){ // purr
    const s=loopNoise(ctx,buf),g=ctx.createGain(),pulse=ctx.createGain(),wave=ctx.createOscillator(),depth=ctx.createGain();
    pulse.gain.value=.5;wave.frequency.value=24;depth.gain.value=.5;chain(wave,depth);depth.connect(pulse.gain);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1.6,t+.2);g.gain.setValueAtTime(1.6,t+1);g.gain.linearRampToValueAtTime(0,t+1.5);
    chain(s,filter(ctx,'lowpass',420),pulse,g,dest);s.start(t);s.stop(t+1.6);wave.start(t);wave.stop(t+1.6);
  },
  dog(ctx,dest,buf,t){for(const d of [0,.24])slide(ctx,dest,'triangle',400,170,t+d,.14,.3)},
  bunny(ctx,dest,buf,t){
    for(const d of [0,.15,.3]){const s=loopNoise(ctx,buf),g=ctx.createGain();g.gain.setValueAtTime(0,t+d);g.gain.linearRampToValueAtTime(1.3,t+d+.03);g.gain.linearRampToValueAtTime(0,t+d+.09);
      chain(s,filter(ctx,'highpass',2200),g,dest);s.start(t+d,d*7);s.stop(t+d+.1)}
  },
  frog(ctx,dest,buf,t){for(let i=0;i<11;i++)if(i!==5)slide(ctx,dest,'square',i<5?190:260,i<5?170:300,t+i*.032,.026,.09)},
  owl(ctx,dest,buf,t){slide(ctx,dest,'sine',400,370,t,.2,.28);slide(ctx,dest,'sine',380,330,t+.32,.5,.3)}
};
function slide(ctx,dest,type,from,to,at,len,vol){
  const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;
  o.frequency.setValueAtTime(from,at);o.frequency.exponentialRampToValueAtTime(to,at+len);
  g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+len*.2);g.gain.linearRampToValueAtTime(0,at+len);
  chain(o,g,dest);o.start(at);o.stop(at+len+.02);
}
let lastVoice=-1e9;
function buddyVoice(mood,now){ // always silent at night
  if(mood==='night'||!sound.pets||!soundReady()||now-lastVoice<1400)return;
  lastVoice=now;VOICES[bKey](audio,out,noise,audio.currentTime+.02);
}
