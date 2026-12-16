/* Scoring and interchange. No dependency or network requests. */
(function(root){
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
function measure(img,w,h,prior){
 const n=w*h,y=new Float32Array(n);let mean=0,clip=0,edge=0,diff=0;
 for(let i=0;i<n;i++){const k=i*4,v=(.2126*img[k]+.7152*img[k+1]+.0722*img[k+2])/255;y[i]=v;mean+=v;clip+=(v<.035||v>.975);if(prior)diff+=Math.abs(v-prior[i]);if(i%w)edge+=Math.abs(v-y[i-1]);if(i>=w)edge+=Math.abs(v-y[i-w]);}
 mean/=n;clip/=n;diff/=n;edge/=2*n;
 const exposure=clamp(1-Math.abs(mean-.47)*1.9-clip*.55),detail=clamp(edge/.12),motion=prior?clamp(1-Math.abs(diff-.09)/.24):.6;
 const score=Math.round(100*clamp(exposure*.53+detail*.32+motion*.15));
 return {y,score,reason:mean<.19?'Karanlık kare':mean>.80?'Çok aydınlık kare':detail<.2?'Az kenar detayı':diff>.28?'Büyük görüntü değişimi':'Dengeli örnek kare'};
}
function shortlist(samples,duration,max=12){
 const out=[];
 for(const s of [...samples].sort((a,b)=>b.score-a.score||a.t-b.t)){
  const start=Math.max(0,s.t-1),end=Math.min(duration,s.t+1.5);
  if(end-start<.09||out.some(p=>Math.min(end,p.end)-Math.max(start,p.start)>.35))continue;
  out.push({...s,start,end});if(out.length===max)break;
 }
 return out;
}
function tc(s){const ms=Math.max(0,Math.round(s*1000)),p=(x,n=2)=>String(x).padStart(n,'0');return p(Math.floor(ms/3600000))+':'+p(Math.floor(ms/60000)%60)+':'+p(Math.floor(ms/1000)%60)+'.'+p(ms%1000,3);}
function record(x){return {source:x.source,in_timecode:tc(x.start),out_timecode:tc(x.end),duration_seconds:+(x.end-x.start).toFixed(3),technical_score:x.score};}
function csv(rows){const q=v=>{let s=String(v);if(typeof v==='string'&&/^[\s\uFEFF]*[=+@-]|^[\t\r\n]/u.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};return '\uFEFF'+['source,in_timecode,out_timecode,duration_seconds,technical_score',...rows.map(r=>Object.values(r).map(q).join(','))].join('\r\n')+'\r\n';}
const api={measure,shortlist,tc,record,csv};if(typeof module==='object')module.exports=api;else root.SahneCore=api;
})(typeof window==='object'?window:globalThis);
