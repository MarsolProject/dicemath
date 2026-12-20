(() => {
 if(location.protocol==='file:') return
 const tools=document.querySelector('#appTools'),status=document.querySelector('#availability')
 const install=document.querySelector('#installApp'),help=document.querySelector('#installHelp')
 let pending
 tools.hidden=false
 function installed(){return navigator.standalone || matchMedia('(display-mode: standalone)').matches}
 window.addEventListener('beforeinstallprompt',e=>{
   e.preventDefault(); pending=e
 })
 window.addEventListener('appinstalled',()=>{install.hidden=help.hidden=true})
 install.onclick=async()=>{
   if(!pending){help.hidden=!help.hidden;return}
   const prompt=pending;pending=null
   await prompt.prompt()
 }
 if(!('serviceWorker' in navigator)){status.textContent='Offline play unavailable';return}
 status.textContent='Preparing offline play…'
 const previous=navigator.serviceWorker.controller
 navigator.serviceWorker.addEventListener('controllerchange',()=>{
   if(!previous)return
   if(document.querySelector('#hud').hidden)location.reload()
   else status.textContent='New version ready · reload after pausing'
 })
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
   reg.update().catch(()=>{})
   if(reg.installing)reg.installing.addEventListener('statechange',e=>{
     if(e.target.state==='redundant'&&!reg.active)status.textContent='Offline setup failed. Reload while online.'
   })
   return navigator.serviceWorker.ready
 }).then(()=>{
   status.textContent='✓ Offline ready · Bonus 4'
   install.hidden=!!installed()
 }).catch(()=>{status.textContent='Offline setup failed. Reload while online.'})
})()
