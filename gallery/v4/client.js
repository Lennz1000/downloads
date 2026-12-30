'use strict';
const base=location.pathname,src=i=>base+'/preview/'+i,get=i=>base+'/download/'+i;
const touch=/iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const apple=/iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const sheet=$('saveSheet'), chosen=new Set(), savable=[];
let files=[], allUrl, batch=[], index=0, request;
const max=150*1000*1000;
function canSave(f){
 if(!touch||!navigator.canShare||!navigator.share||!/^image\/|^video\//.test(f.type)||f.size>max)return false;
 try{return navigator.canShare({files:[new File(['x'],f.name,{type:f.type})]})}catch{return false}
}
let selecting=false;
function updateActions(){
 const list=Array.from(chosen);
 const selection=list.length?list:files.map((_,i)=>i);
 const save=touch&&selection.every(i=>savable.includes(i));
 const word=save?'Save':'Download';
 const label=word+(list.length?' '+list.length:files.length>1?' All':'');
 const target=selection.length===1?get(selection[0]):list.length?base+'/zip?files='+list.join(','):allUrl;
 const control=$('selectFiles');
 const action=$('primaryAction');
 const narrow=matchMedia('(max-width:710px)').matches;
 if(control)(narrow?$('bar'):$('tools')).append(control);
 const count=list.length;
 $('pickedCount').textContent=selecting?(count?count+' selected':'Select items'):'';
 action.innerHTML=(save?'<button class="cream" id="save">'+label+'</button>':'<a class="cream" href="'+target+'">'+label+'</a>');
 const button=action.firstChild;
 button.setAttribute('aria-label',label);
 if(narrow)button.innerHTML=icon(save?'share':'download')+(save?'':'<span>'+label+'</span>');
 if(selecting&&!count){
  button.setAttribute('aria-disabled','true');
  button.onclick=e=>e.preventDefault();
 }else if(save)button.onclick=()=>prepare(selection);
}
function toggle(i){
 if(chosen.has(i))chosen.delete(i);else chosen.add(i);
 const btn=$('pick'+i);btn.setAttribute('aria-pressed',String(chosen.has(i)));btn.innerHTML=chosen.has(i)?icon('check'):'';
 updateActions();
}
function prepare(indices){
 batch=[];index=0;let sum=0;
 for(const i of indices){
  if(!batch.length||batch.at(-1).length>=10||sum+files[i].size>max){batch.push([]);sum=0}
  batch.at(-1).push(i);sum+=files[i].size;
 }
 sheet.showModal();loadBatch();
}
sheet.onclose=()=>{request?.abort();sheet.replaceChildren();batch=[]};
function alternatives(group,why){
 sheet.innerHTML='<h2 id="saveHeading">Download originals</h2><p>'+esc(why)+'</p>'+group.map(i=>'<a class="plain" href="'+get(i)+'">'+icon('download')+esc(files[i].name)+'</a>').join('')+'<button id="dismissSave">Close</button>';
 $('dismissSave').onclick=()=>sheet.close();
}
async function loadBatch(){
 const group=batch[index],loaded=[];
 const controller=request=new AbortController();
 sheet.innerHTML='<h2 id="saveHeading">Preparing files</h2><p id="saving" role="status"></p><progress id="meter" value="0" max="'+group.length+'"></progress><button id="dismissSave">Cancel</button>';
 $('dismissSave').onclick=()=>sheet.close();
 try{
  for(const i of group){
   const f=files[i];$('saving').textContent='Preparing '+(loaded.length+1)+' of '+group.length;
   const r=await fetch(get(i),{signal:controller.signal});
   if(!r.ok)throw Error();
   const blob=await r.blob();if(blob.size!==f.size||controller.signal.aborted)throw Error();
   loaded.push(new File([blob],f.name,{type:f.type}));$('meter').value=loaded.length;
  }
  if(!navigator.canShare({files:loaded}))return alternatives(group,'Your browser can’t share this selection. Try one file at a time.');
  const photo=group.every(i=>kind(files[i])==='image'),movie=group.every(i=>kind(files[i])==='video');
  const option=(movie?'Video':photo?'Image':'Item')+(loaded.length>1?'s':'');
  sheet.innerHTML='<h2 id="saveHeading">'+(batch.length>1?'Batch '+(index+1)+' of '+batch.length:loaded.length===1?'Ready to save':loaded.length+' files ready')+'</h2><p>'+(apple?'In the share sheet, choose Save '+option+' to add '+(loaded.length===1?'it':'them')+' to Photos.':'Choose your photos app or another destination in the share sheet.')+'</p><button class="cream" id="shareFiles">'+icon('share')+(apple?'Save to Photos':'Share files')+'</button><a class="toFiles" href="'+(group.length===1?get(group[0]):base+'/zip?files='+group.join(','))+'">Download to Files</a><button id="dismissSave">Cancel</button>';
  $('dismissSave').onclick=()=>sheet.close();
  $('shareFiles').onclick=async()=>{
   try{
    await navigator.share({files:loaded});
    if(controller.signal.aborted)return;
    if(++index<batch.length){loaded.length=0;loadBatch()}else sheet.close();
   }catch(e){if(e.name!=='AbortError'&&!controller.signal.aborted)alternatives(group,'Sharing is unavailable here. Open the link in your browser or download the original.')}
  };
 }catch{if(!controller.signal.aborted)alternatives(group,'The files could not be prepared. Try downloading them individually.')}
}

function selectMode(on){
 selecting=on;
 $('selectFiles').textContent=on?'Cancel':'Select';
 if(!on)for(const n of [...chosen])toggle(n);
 panel.classList.toggle('selecting',on);updateActions();
 panel.querySelectorAll('.pick').forEach(el=>el.hidden=!on);
}
function show(i){
 if(selecting){toggle(i);return}
 if(!kind(files[i])){location.href=get(i);return}
 document.querySelectorAll('.film video').forEach(v=>v.pause());
 quick(files,i,src,get);
}
function present(t){
 files=t.files;allUrl=files.length>1?base+'/zip':get(0);
 files.forEach((f,i)=>{if(canSave(f))savable.push(i)});
 document.title=t.title+' · Marti Studios';
 document.body.classList.toggle('handheld',touch);
 if(files.length>1){
  $('tools').innerHTML='<button id="selectFiles">Select</button>';
  $('selectFiles').onclick=()=>selectMode(!selecting);
 }
 const heading=t.title&&t.title!=='Files from Marti Studios'&&!(files.length===1&&t.title===files[0].name);
 panel.innerHTML=(heading||t.message?'<div class="slate">'+(heading?'<h1>'+esc(t.title)+'</h1>':'')+(t.message?'<div class="message">'+esc(t.message)+'</div>':'')+'</div>':'')+
 '<div class="film">'+files.map((f,i)=>{
  const name=esc(f.name), k=kind(f);
  const content=k==='image'?'<img alt="'+name+'" '+(i?'loading="lazy"':'')+' src="'+src(i)+'">':k==='video'?'<video muted playsinline preload="none" data-video="'+src(i)+'#t=0.1"></video><span class="movie"><b class="play"></b></span><span class="filmTime"></span>':'<span class="fileName">'+icon('file')+name+'</span>';
  return '<figure id="frame'+i+'"><button data-open="'+i+'" aria-label="'+(k?'Preview ':'Download ')+name+'">'+content+'</button><button hidden class="pick" id="pick'+i+'" data-pick="'+i+'" aria-label="Select '+name+'" aria-pressed="false"></button></figure>'
 }).join('')+'</div><div id="bar"><div id="primaryAction"></div><span id="pickedCount" role="status"></span></div>';
 updateActions();
 matchMedia('(max-width:710px)').addEventListener('change',updateActions);
 panel.querySelectorAll('[data-open]').forEach(el=>el.onclick=()=>show(+el.dataset.open));
 panel.querySelectorAll('[data-pick]').forEach(el=>el.onclick=()=>toggle(+el.dataset.pick));
 const observer=new IntersectionObserver(entries=>entries.forEach(e=>{
  const v=e.target;
  if(e.isIntersecting&&!v.src){v.preload='metadata';v.src=v.dataset.video;observer.unobserve(v)}
 }),{rootMargin:'250px'});
 panel.querySelectorAll('video').forEach(v=>observer.observe(v));
 const resize=()=>{
  const elements=Array.from(panel.querySelectorAll('figure'));
  const width=$('panel').clientWidth;
  let i=0;
  while(i<elements.length){
   const mobile=matchMedia('(max-width:710px)').matches;
   let n=i===0||mobile&&elements.length<=3?1:Math.min(elements.length-i,width<760?2:3);
   const row=elements.slice(i,i+n);
   let ratios=row.map(el=>Number(el.dataset.ratio||1.5));
   if(n>1&&ratios.some(x=>x>3.5||x<.35)){n=1;ratios=ratios.slice(0,1)}
   const h=Math.min((width-(n-1)*(mobile?8:14))/ratios.reduce((a,b)=>a+b,0),n===1?window.innerHeight*.79:window.innerHeight*.68);
   row.slice(0,n).forEach((el,j)=>{el.style.width=(h*ratios[j]-.08)+'px';el.style.height=h+'px'});
   i+=n;
  }
 };
 panel.querySelectorAll('.film img,.film video').forEach(m=>{
  const el=m.closest('figure');
  const loaded=()=>{
   if(m.tagName==='VIDEO'&&Number.isFinite(m.duration)){
    const seconds=Math.round(m.duration),hours=Math.floor(seconds/3600),minutes=Math.floor(seconds/60)%60;
    el.querySelector('.filmTime').textContent=(hours?hours+':'+String(minutes).padStart(2,'0'):minutes)+':'+String(seconds%60).padStart(2,'0');
   }
   el.dataset.ratio=(m.naturalWidth||m.videoWidth)/(m.naturalHeight||m.videoHeight)||1.5;resize()};
  m.onload=loaded;m.onloadedmetadata=loaded;
  if(m.naturalWidth||m.videoWidth)loaded();
  m.onerror=()=>{m.parentElement.innerHTML='<span class="fileName">'+icon('file')+esc(files[Number(m.parentElement.dataset.open)].name)+'</span>'};
 });
 resize();window.addEventListener('resize',resize);
}
async function client(){
 try{
  const t=await api(base+'/info');
  if(t.locked){
   panel.innerHTML='<form class="center" id="unlock">'+icon('lock')+'<h1>Private transfer</h1><p>Enter your password.</p><input type="password" id="pw" autocomplete="current-password" placeholder="Password" aria-label="Password" required><button class="cream">Unlock</button></form>';
   $('unlock').onsubmit=async e=>{e.preventDefault();try{await api(base+'/unlock',{password:$('pw').value});$('notice').hidden=true;client()}catch(err){notify(err.message);$('pw').select()}};
   return;
  }
  present(t);
 }catch{panel.innerHTML='<div class="center">'+icon('tray')+'<h1>Transfer unavailable</h1><p>Ask Marti Studios for a fresh link.</p></div>'}
}
client();
