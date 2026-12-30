const $=id=>document.getElementById(id), panel=$('panel'),look=$('look');
const paths={
 tray:'M3 13 6 5h12l3 8v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M3 13h5l1.5 3h5l1.5-3h5',
 info:'M21.4 12a9.4 9.4 0 1 1-18.8 0 9.4 9.4 0 0 1 18.8 0 M11 11h1.4v6m-1.5 0H14 M12 7.1v.25',
 plus:'M5 12h14M12 5v14',close:'m6 6 12 12M6 18 18 6',left:'m14.5 5-7 7 7 7',right:'m9.5 5 7 7-7 7',down:'m6 9 6 6 6-6',
 camera:'M3 7h4l2-3h6l2 3h4a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a1 1 0 0 1 1-1 M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 expand:'M14 4h6v6 M20 4l-7 7 M4 14v6h6 M4 20l7-7',calendar:'M3 8.5h18M7 3v4m10-4v4 M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2 M7 13h1m4 0h1m4 0h.1 M7 17h1m4 0h1',
 lock:'M6.5 10V7a5.5 5.5 0 0 1 11 0v3 M6 10h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2 M12 15v2',
 link:'m9 15 6-6 M10.5 6.5l2.5-2.4a5 5 0 1 1 7 7l-2.5 2.4 M6.5 10.5 4 13a5 5 0 0 0 7 7l2.5-2.5',
 download:'M12 2v13m-5-5 5 5 5-5M3.5 15v4a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-4',
 share:'M8 9H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V10a1 1 0 0 0-1-1h-3 M12 14V2m-4 4 4-4 4 4',
 check:'m4 12 5 5L20 6',file:'M5 2h9l5 5v15H5zM14 2v6h5M9 13h6M9 17h4',
 trash:'M3 6h18M8 6V3h8v3M5 6l1.5 15h11L19 6M10 10v7m4-7v7',copy:'M9 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2 M15 5V4a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2',
};
const icon=n=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[n]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(x=>x.insertAdjacentHTML('afterbegin',icon(x.dataset.icon)));
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const bytes=x=>{let n=0;while(x>=1000&&n<4){x/=1000;n++}return Number(x.toFixed(n?1:0))+' '+['B','KB','MB','GB','TB'][n]};
const size=files=>files.reduce((s,f)=>s+f.size,0);
const stats=files=>files.length+' file'+(files.length===1?'':'s')+' · '+bytes(size(files));
const date=x=>new Date(x).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
async function api(url,data,method=data?'POST':'GET'){
 const r=await fetch(url,{method,headers:{'X-Marti':'1','Content-Type':'application/json'},body:data?JSON.stringify(data):undefined});
 const o=await r.json();if(!r.ok)throw Error(o.error||'Please try again.');return o;
}
let timer;
function notify(text){clearTimeout(timer);$('notice').textContent=text;$('notice').hidden=false;timer=setTimeout(()=>$('notice').hidden=true,3500)}
async function copy(value){try{await navigator.clipboard.writeText(value);notify('Link copied')}catch{prompt('Copy link',value)}}
const circle=(label,symbol,extra='')=>'<button type="button" class="circle soft" aria-label="'+esc(label)+'" '+extra+'>'+icon(symbol)+'</button>';
function kind(f){return /^(image|video|audio)\//.test(f.type)&&!f.type.includes('svg')?f.type.split('/')[0]:''}
function thumb(f,src){
 const k=kind(f),u=esc(src);
 return '<span class="thumb">'+(k==='image'?'<img loading="lazy" alt="" src="'+u+'">':k==='video'?'<video muted playsinline preload="none" data-src="'+u+'#t=0.1"></video><b class="play"></b>':icon('file'))+'</span>';
}
function quick(files,i,src,get,art=false){
 const indices=files.map((f,j)=>kind(f)?j:-1).filter(j=>j>=0);
 let index=i;
 function render(){
  const f=files[index],kindOf=kind(f),u=esc(src(index)),multi=indices.length>1;
  const media=kindOf==='image'?'<img alt="'+esc(f.name)+'" src="'+u+'">':'<'+kindOf+' autoplay controls playsinline src="'+u+'"></'+kindOf+'>';
  look.innerHTML='<div class="tool">'+circle('Close preview','close','id="dismiss"')+'<strong>'+esc(f.name)+'</strong>'+(get?'<a download class="circle glass" aria-label="Download file" href="'+esc(get(index))+'">'+icon('download')+'</a>':'<span></span>')+'</div><div class="stage">'+media+'</div><div class="pager">'+(multi?circle('Previous','left','id="back"')+'<span>'+(indices.indexOf(index)+1)+' of '+indices.length+'</span>'+circle('Next','right','id="forward"'):'')+'</div>';
  look.querySelector('.stage').firstChild.onerror=()=>{look.querySelector('.stage').textContent='Preview unavailable in this browser.'+(get?' Download the original to open it.':'')};
  if(get&&typeof savable!=='undefined'&&savable.includes(index)){
    const link=look.querySelector('.tool a');
    link.outerHTML='<button id="saveCurrent" aria-label="Save" class="circle soft">'+icon('share')+'</button>';
    $('saveCurrent').onclick=()=>prepare([index]);
  }
  $('dismiss').onclick=()=>look.close();
  if(multi){$('back').onclick=()=>step(-1);$('forward').onclick=()=>step(1)}
 }
 function step(d){index=indices[(indices.indexOf(index)+d+indices.length)%indices.length];render()}
 look.onkeydown=e=>{if(e.target.matches('audio,video'))return;if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)};
 let swipe;
 look.ontouchstart=e=>{swipe=e.touches.length===1&&e.target.tagName!=='VIDEO'?e.touches[0]:null};
 look.ontouchend=e=>{if(!swipe||!indices.length)return;const dx=e.changedTouches[0].pageX-swipe.pageX,dy=e.changedTouches[0].pageY-swipe.pageY;if(dy>80&&dy>Math.abs(dx)*1.4){look.close();return}if(Math.abs(dx)>52&&Math.abs(dx)>Math.abs(dy)*1.5)step(dx>0?-1:1);swipe=null};
 look.onclose=()=>{look.replaceChildren();if(art)art(index)};
 render();look.showModal();
}
function rows(files,src,get,remove,client=false){
 return files.map((f,i)=>{
  const preview=kind(f),tag=preview?'button':'div',name=esc(f.name);
  const action=get?'<a href="'+esc(get(i))+'" aria-label="Download '+name+'" class="tile-action">'+icon('download')+'</a>':client?'':'<button type="button" class="tile-action" data-remove="'+i+'" aria-label="Remove '+name+'">'+icon('close')+'</button>';
  const ext=f.name.includes('.')?f.name.split('.').pop().slice(0,6).toUpperCase():'FILE';
  return '<div class="tile" title="'+name+' · '+bytes(f.size)+'"><'+tag+' class="details" '+(preview?'data-open="'+i+'" aria-label="Preview '+name+'"':'')+'>'+thumb(f,src(i))+(preview?'':'<span class="extension">'+esc(ext)+'</span>')+'<span class="caption">'+name+'</span></'+tag+'>'+action+'</div>';
 }).join('');
}
let observer;
function bindRows(files,src,get,remove,select){
 observer?.disconnect();
 panel.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{
  const i=Number(b.dataset.open);if(select)select(i);quick(files,i,src,get,select);
 });
 panel.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>remove(Number(b.dataset.remove)));
 observer=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting){
   const v=e.target;observer.unobserve(v);v.preload='metadata';v.src=v.dataset.src;
  }
 },{root:panel.querySelector('.tiles'),rootMargin:'100px'});
 panel.querySelectorAll('.thumb img,.thumb video').forEach(m=>{
  const parent=m.parentElement;
  m.onerror=()=>{parent.innerHTML=icon('file')};
  if(m.tagName==='VIDEO'){
   m.onloadedmetadata=()=>{
    if(!isFinite(m.duration))return;
    let seconds=Math.floor(m.duration);
    const badge=document.createElement('span');badge.className='duration';badge.textContent=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');parent.append(badge);
   };
   observer.observe(m);
  }
 });
}
