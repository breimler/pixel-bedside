// Saves the site on this device once it is hosted over HTTPS. Not used at http://localhost, so edits show up at once there.
// (Add #offline to the address to try it on localhost.)
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hash==='#offline')){
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{
    setInterval(()=>reg.update().catch(()=>{}),6*60*MIN); // looks for a new version; it is used the next time the app opens
  }).catch(e=>console.warn('The offline copy could not be saved:',e));
}
