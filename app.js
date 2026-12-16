'use strict';
const $=id=>document.getElementById(id), core=window.SahneCore;
const media=[], results=[], keys=new Set(); let active=null,running=false,cancel=false,limit=null;
const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
const loadKey=f=>[f.webkitRelativePath||f.name,f.size,f.lastModified].join('|');
function add(files){
 if(running)return;
 for(const f of files){const key=loadKey(f);if(keys.has(key))continue;keys.add(key);media.push({f,key,url:URL.createObjectURL(f),duration:0,n:media.length+1});}
 $('status').textContent=media.length+' dosya hazır. Taramayı başlatabilirsin.';$('run').disabled=!media.length;
}
$('files').onchange=e=>{add(e.target.files);e.target.value='';};
for(const type of ['dragenter','dragover','dragleave','drop'])$('drop').addEventListener(type,e=>{e.preventDefault();$('drop').classList.toggle('drag',type==='dragenter'||type==='dragover');if(type==='drop')add(e.dataTransfer.files);});
$('demo').onclick=()=>{const raw=atob(window.DEMO_BASE64);add([new File([Uint8Array.from(raw,c=>c.charCodeAt(0))],'ornek-geometriler.mp4',{type:'video/mp4',lastModified:1})]);scan();};
function awaitEvent(v,event,action){return new Promise((ok,fail)=>{let timer;const done=e=>{clearTimeout(timer);v.removeEventListener(event,done);v.removeEventListener('error',done);e.type===event?ok():fail(Error('Tarayıcı videoyu okuyamadı'));};v.addEventListener(event,done);v.addEventListener('error',done);timer=setTimeout(()=>done({type:'timeout'}),9000);try{action();}catch{done({type:'error'});}});}
async function seek(v,t){if(Math.abs(v.currentTime-t)>.008)await awaitEvent(v,'seeked',()=>v.currentTime=t);}
function toggles(){
 const n=results.filter(x=>x.keep).length;$('selected').textContent=n+' sahne seçili';$('csv').disabled=$('json').disabled=!n;
}
function render(){
 const visible=results.filter(x=>!$('only').checked||x.keep).sort((a,b)=>b.score-a.score||a.m.n-b.m.n||a.start-b.start), frag=document.createDocumentFragment();
 for(const x of visible){const card=make('article',null,'card'+(active===x?' active':'')), b=make('button',null,'thumb'), img=make('img');
 img.src=x.image;img.alt='';img.loading='lazy';b.title=x.source;b.append(img,make('span','▶ '+x.source));b.onclick=()=>preview(x);
 const meta=make('p',core.tc(x.start)+' → '+core.tc(x.end)+' · '+x.score+'/100 · '+x.reason,'meta');
 const mark=make('button',x.keep?'✓ Seçildi':'Seç','mark');mark.setAttribute('aria-pressed',x.keep?'true':'false');mark.onclick=()=>{x.keep=!x.keep;if($('only').checked)render();else{mark.textContent=x.keep?'✓ Seçildi':'Seç';mark.setAttribute('aria-pressed',x.keep?'true':'false');toggles();}};
 card.append(b,meta,mark);frag.append(card);}
 if(!visible.length)frag.append(make('p',running?'Tarama yapılıyor…':$('only').checked?'Henüz seçili sahne yok.':'Gösterilecek aday yok.', 'empty'));
 $('cards').replaceChildren(frag);toggles();
}
function preview(x){active=x;const v=$('player');v.pause();v.hidden=false;limit=x.end;
 const start=()=>{if(active!==x)return;v.currentTime=x.start;v.play().catch(()=>{});};
 if(v.getAttribute('src')!==x.m.url){v.onloadedmetadata=start;v.src=x.m.url;}else if(v.readyState>=1)start();else v.onloadedmetadata=start;
 $('current').textContent=x.source+' · '+core.tc(x.start)+' → '+core.tc(x.end);$('edit').disabled=false;
 $('in').value=x.start.toFixed(3);$('out').value=x.end.toFixed(3);for(const id of ['in','out'])$(id).max=x.m.duration;render();
}
$('player').ontimeupdate=()=>{const v=$('player');if(limit!==null&&v.currentTime>=limit&&!v.paused)v.pause();};
$('player').onplay=()=>{const v=$('player');if(active&&v.currentTime>=active.end)v.currentTime=active.start;};
$('apply').onclick=()=>{if(!active)return;const a=$('in').valueAsNumber,b=$('out').valueAsNumber;
 if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||b>active.m.duration+.0005||b-a<.09){$('current').textContent='Geçerli bir giriş ve çıkış gir. Çıkış, girişten sonra ve video süresi içinde olmalı.';return;}active.start=a;active.end=Math.min(b,active.m.duration);preview(active);};
$('only').onchange=render;
$('stop').onclick=()=>{cancel=true;$('stop').disabled=true;$('status').textContent='Tarama durduruluyor…';};
async function scan(){
 if(running||!media.length)return;running=true;cancel=false;results.length=0;active=null;limit=null;$('only').checked=false;
 const p=$('player');p.pause();p.onloadedmetadata=null;p.removeAttribute('src');p.load();p.hidden=true;
 $('current').textContent='Bir sahneye tıklayınca burada oynar.';$('edit').disabled=true;
 for(const id of ['demo','files','run','step'])$(id).disabled=true;
 $('stop').hidden=false;$('stop').disabled=false;$('progress').hidden=false;$('progress').value=0;$('log').replaceChildren();$('logbox').hidden=true;render();
 const step=Number($('step').value),v=document.createElement('video');v.preload='auto';v.muted=true;v.playsInline=true;
 const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true}),t=document.createElement('canvas'),tg=t.getContext('2d'); c.width=96;c.height=54;
 let done=0,failed=0;
 for(const m of media){
  if(cancel)break;const samples=[];let previous=null;
  try{
   await awaitEvent(v,'loadeddata',()=>{v.src=m.url;}); m.duration=v.duration;
   if(!Number.isFinite(m.duration)||m.duration<.1)throw Error('Geçerli süre okunamadı');
   const hop=Math.max(step,m.duration/180); const start=Math.min(.35,m.duration/2);
   for(let at=start;at<m.duration;at+=hop){
    if(cancel)break;await seek(v,Math.min(at,m.duration-.015));
    const w=v.videoWidth,h=v.videoHeight;if(!w||!h)throw Error('Kare okunamadı');
    g.drawImage(v,0,0,96,54); const stats=core.measure(g.getImageData(0,0,96,54).data,96,54,previous);previous=stats.y;
    const scale=200/Math.max(w,h);t.width=Math.max(1,Math.round(w*scale));t.height=Math.max(1,Math.round(h*scale));tg.drawImage(v,0,0,t.width,t.height);
    samples.push({t:v.currentTime,score:stats.score,reason:stats.reason,image:t.toDataURL('image/jpeg',.68)});
    $('progress').value=100*(done+Math.min(1,at/m.duration))/media.length;
    $('status').textContent= (done+1)+' / '+media.length+' · '+m.f.name+' · '+Math.round(at)+' sn';
   }
  }catch(e){failed++;$('logbox').hidden=false;$('log').append(make('li',m.f.name+' — '+e.message));}
  if(samples.length){
   const added=core.shortlist(samples,m.duration).map(s=>({...s,m,source:m.f.webkitRelativePath||m.f.name,keep:false}));
   results.push(...added);
  }
  done++;$('progress').value=100*done/media.length;if(done%4===0||done===media.length||cancel)render();
 }
 v.removeAttribute('src');v.load();running=false;
 for(const id of ['demo','files','run','step'])$(id).disabled=false;
 $('stop').hidden=true;$('status').textContent=(cancel?'Tarama durduruldu. ':'Tarama tamamlandı. ')+results.length+' aday'+(failed?' · '+failed+' dosyada okuma sorunu':'')+'.';render();
}
$('run').onclick=scan;
for(const id of ['csv','json'])$(id).onclick=()=>{const rows=results.filter(x=>x.keep).sort((a,b)=>a.m.n-b.m.n||a.start-b.start).map(core.record);
 const blob=new Blob([id==='csv'?core.csv(rows):JSON.stringify({schema_version:1,scenes:rows},null,2)+'\n'],{type:id==='csv'?'text/csv;charset=utf-8':'application/json'});
 const url=URL.createObjectURL(blob), a=make('a');a.href=url;a.download='sahnesec-kurgu-listesi.'+id;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);
};
