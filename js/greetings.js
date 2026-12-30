// What the buddy says in the morning, in the evening and at goodnight. Edit the lines freely:
// plain text works any day; days: 0 is Sunday; buddy: only that buddy says it;
// clear:true is only said when the sky is mostly clear.
// Tip: write numbers as words, because 2 and 5 look alike in Pixelify Sans.
const MON=[1],FRI=[5],WEEKEND=[0,6];
const LINES={
  morning:[
    'Good morning! The sea says hi.',{text:'Oh, you\'re up! I saved you the sunny spot.',clear:true},'Morning! Shall we look at the clouds?',
    {text:'Hello, you. The sky is all peach today.',clear:true},'Good morning, sleepyhead.',{text:'The sun came back! It always does.',clear:true},
    'Morning! I already stretched. Twice.','Hi! The mug is warm and so am I.','A brand new day, still in its wrapper.',
    'Good morning! Take your time.','Hello! I had a dream about snacks.','The waves were quiet all night.',
    'Morning! Your hair looks wonderful.','You\'re my favorite part of the morning.','Wakey wakey, softly softly.',
    'Good morning from me and the lamp.',{text:'The light is so pretty right now.',clear:true},'Hello again! I missed your face.',
    'One big yawn, and then hello!','Morning! No rush at all.',
    {text:'It\'s Monday. We\'ll go gently.',days:MON},{text:'Monday again! I\'m on your side.',days:MON},
    {text:'Happy Friday! I can smell the weekend.',days:FRI},{text:'Friday! Even the clouds look pleased.',days:FRI},
    {text:'It\'s the weekend. Five more minutes?',days:WEEKEND},{text:'Weekend morning! The best kind.',days:WEEKEND},{text:'Nowhere to be? Me neither.',days:WEEKEND},
    {text:'I knocked nothing over. Good morning!',buddy:'cat'},{text:'The sunbeam is mine. We can share.',clear:true,buddy:'cat'},
    {text:'You\'re awake! You\'re awake! Hello!',buddy:'dog'},{text:'Best morning ever! Again!',buddy:'dog'},
    {text:'My ears woke up before I did.',buddy:'bunny'},{text:'Good morning! Clover for breakfast?',buddy:'bunny'},
    {text:'Fresh dew on the lily pads today.',buddy:'frog'},{text:'Ribbit! That means good morning.',buddy:'frog'},
    {text:'I stayed up all night. Your turn!',buddy:'owl'},{text:'Morning already? Whooo decided that?',buddy:'owl'}
  ],
  evening:[
    {text:'Good evening! The sky is showing off.',clear:true},'You\'re here! Come and sit down.','The lamp is on. All cozy.',
    {text:'Evening! Let\'s watch the sun go down.',clear:true},'Hello, you. The day is nearly done.','Time for soft socks, I think.',
    {text:'Good evening. The sea turned pink!',clear:true},'That was a whole day. Well done, us.','Shall we be slow for a while?',
    'The clouds are going home too.','Evening! I kept your seat warm.',{text:'The first star is always the bravest.',clear:true},
    'Something warm to drink, maybe?','Good evening from the cozy corner.',{text:'The light is all golden. Look!',clear:true},
    'I like this part of the day.','Hello! Tell me one nice thing.','Deep breath in. And out.',
    'The books look comfy tonight.','Evening! Nothing left to hurry for.',
    {text:'Monday is almost over. Hooray!',days:MON},{text:'We made it through Monday.',days:MON},
    {text:'It\'s Friday evening! Wiggle time.',days:FRI},{text:'Friday night, and we have a lamp.',days:FRI},
    {text:'Weekend evenings are extra soft.',days:WEEKEND},{text:'A lazy evening for a lazy day.',days:WEEKEND},{text:'Weekend sunsets taste like peach.',days:WEEKEND},
    {text:'Your lap or the windowsill? Hmm.',buddy:'cat'},{text:'I watched a bird all day. Busy!',buddy:'cat'},
    {text:'You\'re home! This is the best bit!',buddy:'dog'},{text:'I wagged at the sunset. It waved.',clear:true,buddy:'dog'},
    {text:'Time to flop my ears down.',buddy:'bunny'},{text:'The meadow smells lovely at dusk.',buddy:'bunny'},
    {text:'The pond choir starts soon.',buddy:'frog'},{text:'Lily pads are best at sunset.',buddy:'frog'},
    {text:'Good evening! I just woke up.',buddy:'owl'},{text:'Staying up late is my whole thing.',buddy:'owl'}
  ],
  goodnight:[
    'Goodnight. I\'ll keep watch.','Sleep tight. The sea will hum.','Sweet dreams, you.','Night night. Lamp off!',
    'See you when it\'s peach outside.','Snuggle in. All is well.',{text:'Goodnight, moon. Goodnight, you.',clear:true},{text:'The stars have got this now.',clear:true},
    'Close your eyes. Me too.','Goodnight! Dream of something silly.','Rest well. Tomorrow can wait.','Soft pillow, soft night.',
    {text:'I\'ll be the warm lump at your feet.',buddy:'cat'},{text:'Goodnight! I love you! Goodnight!',buddy:'dog'},
    {text:'Ears down, eyes closed. Night night.',buddy:'bunny'},{text:'Back to my lily pad. Sleep well.',buddy:'frog'},
    {text:'I\'ll take the night shift. Hoot!',buddy:'owl'}
  ]
};

const GREET_STORE='pixel-bedside.greetings',GREET_MS=12000,WAVE_MS=2400;
let told={used:{morning:[],evening:[],goodnight:[]},last:{morning:'',evening:''}}; // lines already used, and the day of the last greeting
try{
  const s=JSON.parse(localStorage.getItem(GREET_STORE));
  if(s&&s.used&&s.last){
    for(const k of Object.keys(LINES))if(Array.isArray(s.used[k]))told.used[k]=s.used[k].filter(t=>typeof t==='string');
    for(const k of ['morning','evening'])if(typeof s.last[k]==='string')told.last[k]=s.last[k];
  }
}catch(e){console.warn('Saved greetings could not be read:',e)}
function saveTold(){try{localStorage.setItem(GREET_STORE,JSON.stringify(told))}catch(e){console.warn('Greetings could not be saved:',e)}}

// A line that fits the day and buddy. Nothing repeats until every other fitting line has had its turn.
function pickLine(kind,day){
  const fits=LINES[kind].filter(l=>typeof l==='string'||((!l.days||l.days.includes(day))&&(!l.buddy||l.buddy===bKey)&&(!l.clear||outside.kind==='clear'||outside.kind==='partly'))).map(l=>l.text||l);
  // used is in the order the lines were said: new lines first, in random order, then the one heard longest ago.
  const fresh=fits.filter(t=>!told.used[kind].includes(t));
  const text=fresh.length?fresh[Math.floor(Math.random()*fresh.length)]:told.used[kind].find(t=>fits.includes(t));
  told.used[kind]=told.used[kind].filter(t=>t!==text).concat(text);saveTold();
  return text;
}

let said=null; // {text, born, wave} while the bubble shows; born is performance time
function say(kind,wave){
  said={text:pickLine(kind,clockNow().getDay()),born:performance.now(),wave};
  $('greet').textContent=said.text;$('greet').hidden=false;
}
function hush(){said=null;$('greet').hidden=true}
click('greet',hush);

let justUp=false; // set when the alarm is stopped, so an early riser is greeted too
const dayOf=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');
function greetBeat(){
  const date=clockNow(),busy=opened||bedtime||alarm.state!=='idle'||timer.state==='done';
  if(said&&!bedtime&&(busy||performance.now()-said.born>=GREET_MS))hush();
  const view=currentView(date);
  if(busy||said||document.hidden||(view!=='morning'&&view!=='evening'))return;
  if(scheduledView(date)!==view&&!(justUp&&view==='morning'))return; // picked by hand at another time of day
  // An evening that runs past midnight still belongs to the day it began.
  const day=dayOf(view==='evening'?new Date(date.getTime()-starts.evening*MIN):date);
  justUp=false;
  if(told.last[view]===day)return;
  told.last[view]=day;say(view,true);
}

// ---- Goodnight: a yawn and a wish, lamp off, then the room dims. The alarm is already set when it begins. ----
const BED_LAMP=3000,BED_DARK=[[3000,.3],[4000,.48],[4700,.64],[5400,.78]],BED_MS=6000;
let bedtime=null; // {from: the view it began in, start}
function startBedtime(from){
  if(from==='night'){hush();return}
  bedtime={from,start:timeNow()};say('goodnight',false);
}
function endBedtime(){bedtime=null;hush()}
function bedBeat(now){
  if(bedtime&&(now-bedtime.start>=BED_MS||now<bedtime.start||alarm.state!=='idle'||timer.state==='done'))endBedtime();
}
const bedDark=ms=>BED_DARK.reduce((a,[at,dark])=>ms>=at?dark:a,0);

// What the buddy does on its own: waves hello, yawns at bedtime, and now and then at dusk.
let nextYawn=0;
function restPose(t,pose,stage){
  if(bedtime){
    const ms=timeNow()-bedtime.start,yawn=ms>250&&ms<1700;
    return Object.assign(pose,{eyes:ms<250?'half':yawn?'closed':ms<BED_LAMP?'half':'closed',yawn,tall:yawn?(ms<500||ms>1400?1:2):0});
  }
  if(said&&said.wave&&t-said.born<WAVE_MS)return Object.assign(pose,{eyes:'happy',wave:1+Math.floor(Math.max(0,t-said.born)/300)%2});
  if(!stage){nextYawn=0;return pose}
  if(!nextYawn)nextYawn=t+8000;
  if(t>=nextYawn+1500)nextYawn=t+35000+Math.random()*30000;
  else if(t>=nextYawn)return Object.assign(pose,{eyes:'closed',yawn:true,tall:1});
  return pose;
}
