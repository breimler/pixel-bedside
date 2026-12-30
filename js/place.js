// Choosing the city for the weather. It is kept only on this device, never in the website's files.
let placing=false,found=[],placeNote='',searches=0;
const PLACE_HELP='The search asks Open-Meteo. Your choice stays on this device.';
let units=place?place.units:'fahrenheit';

function readPlaces(j){ // keeps only usable results
  return (Array.isArray(j&&j.results)?j.results:[]).map(r=>{
    const p=readPlace({city:r&&r.name,latitude:r&&r.latitude,longitude:r&&r.longitude,units});
    return p&&p.city&&{place:p,label:[r.name,r.admin1,r.country_code].filter(t=>typeof t==='string'&&t).join(', ')};
  }).filter(Boolean).slice(0,4);
}
function searchPlace(name){
  const mine=++searches,say=(text,list)=>{if(mine!==searches)return;placeNote=text;found=list||[];showPanel()};
  if(name.length<2){say('Type the name of a city.');return Promise.resolve()}
  say('Searching...');
  const stop=new AbortController(),limit=setTimeout(()=>stop.abort(),15000);
  return fetch('https://geocoding-api.open-meteo.com/v1/search?count=4&language=en&format=json&name='+encodeURIComponent(name),{signal:stop.signal,credentials:'omit',referrerPolicy:'no-referrer'})
    .then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()})
    .then(j=>{const list=readPlaces(j);say(list.length?'Which one?':'Nothing found. Try only the city name.',list)})
    .catch(e=>{console.warn('The search did not work:',e.message);say('No answer. Check the connection.')})
    .then(()=>clearTimeout(limit));
}
function openPlace(on){placing=on;searches++;found=[];placeNote=PLACE_HELP;$('place-name').value=''}
$('place-form').addEventListener('submit',e=>{
  e.preventDefault();$('place-name').blur();searchPlace($('place-name').value.trim());
});
$('place-name').addEventListener('blur',()=>scrollTo(0,0)); // the iPad keyboard can leave the page shifted
click('w-change',()=>{openPlace(true);showPanel()});
for(const [id,u] of [['units-f','fahrenheit'],['units-c','celsius']])click(id,()=>{
  units=u;found.forEach(f=>{f.place.units=u});
  if(place&&place.units!==u)setPlace(Object.assign({},place,{units:u}));
  showPanel();
});
let listed=null;
function showPlace(){
  press($('units-f'),units==='fahrenheit');press($('units-c'),units==='celsius');
  $('place-note').textContent=placeNote;
  if(listed===found)return;
  listed=found;$('place-list').textContent='';
  for(const f of found)add('place-list',make('button','px',f.label),()=>{setPlace(f.place);openPlace(false);showPanel()});
}
