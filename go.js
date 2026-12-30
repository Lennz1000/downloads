'use strict';
const title=document.getElementById('title'),text=document.getElementById('text'),retry=document.getElementById('retry');
const id=location.hash.slice(1);
async function openTransfer(){
 retry.hidden=true;
 title.textContent='Opening your transfer…';
 text.textContent='Connecting to Marti Studios.';
 try{
  const meta=await fetch('https://api.github.com/repos/Lennz1000/downloads/contents/route.json?ref=route',{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!meta.ok)throw Error();
  const route=JSON.parse(atob((await meta.json()).content));
  if(!/^https:\/\/[a-z0-9-]+\.(?:app\.)?lhr\.life$/.test(route.origin)||!(/^[\w-]{32}$/).test(route.probe))throw Error();
  const check=await fetch(route.origin+'/check',{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!check.ok||await check.text()!==route.probe)throw Error();
  location.replace(route.origin+'/t/'+id);
 }catch{
  title.textContent='The studio is offline';
  text.textContent='Your files couldn’t be reached. Try again shortly or contact Marti Studios.';
  retry.hidden=false;retry.onclick=openTransfer;
 }
}
if(location.protocol==='https:'&&/^[\w-]{32}$/.test(id))openTransfer();
else if(id){title.textContent='Check your link';text.textContent='Open the complete HTTPS link you received from Marti Studios.'}
