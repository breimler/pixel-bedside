// Keeps a copy of the whole site on the device, so it opens without a connection.
// make-publish.py copies the files listed here and fills in the version.
const VERSION='c0f94b9846',CACHE='pixel-bedside-'+VERSION;
const FILES=['index.html','style.css','manifest.webmanifest','books.json','icons/icon-152.png','icons/icon-532.png','fonts/PixelifySans.ttf','fonts/OFL.txt',
  'js/art.js','js/sprites.js','js/scene.js','js/views.js','js/timer.js','js/alarm.js','js/sound.js','js/weather.js','js/seasons.js','js/buddy.js','js/panel.js','js/place.js','js/greetings.js','js/main.js','js/offline.js'];
// Every file is fetched fresh, and all must arrive or the old version stays.
// A new version waits until the app is closed, so nothing changes in the middle of the night.
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./'].concat(FILES).map(f=>new Request(f,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(all=>Promise.all(all.filter(k=>k.startsWith('pixel-bedside-')&&k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return; // the forecast always comes from the network
  e.respondWith(caches.open(CACHE).then(c=>c.match(e.request,{ignoreSearch:true})).then(hit=>hit||fetch(e.request)));
});
