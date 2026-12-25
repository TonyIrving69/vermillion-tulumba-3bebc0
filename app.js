{
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const MEALS=['Frukost','Lunch','Middag','Mellanmål'];
const P={left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',plus:'M12 5v14M5 12h14',minus:'M5 12h14',x:'M6 6l12 12M18 6L6 18',
 book:'M6 4h11a2 2 0 012 2v14H7a2 2 0 01-2-2V5a1 1 0 011-1M5 18a2 2 0 012-2h12M9 8h6',drop:'M12 4a8 8 0 108 8h-8zM16 3.500A8 8 0 0120.500 8H16z',hist:'M4 20h16M7 16v-5M12 16V6M17 16v-8',goal:'M12 12m-8 0a8 8 0 1016 0 8 8 0 10-16 0M12 12h.01M12 8v0',
 user:'M12 12a4 4 0 100-8 4 4 0 000 8M4 21c1-4 4-6 8-6s7 2 8 6',cam:'M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 9v6M11 9v6M14 9v6M16.500 9v6',star:'M12 4l2.500 5.200 5.700.8-4.100 4 1 5.600L12 17l-5.100 2.600 1-5.600-4.100-4 5.700-.8z',dots:'M6 12h.01M12 12h.01M18 12h.01'};
const ic=(n,f)=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"${f?' style="fill:currentColor"':''}><path d="${P[n]}"/></svg>`;
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>iso(new Date()),dt=s=>{const[a,b,c]=s.split('-');return new Date(a,b-1,c,12)},shift=(s,n)=>{const d=dt(s);d.setDate(d.getDate()+n);return iso(d)};
const dayName=s=>s===today()?'Idag':s===shift(today(),-1)?'Igår':s===shift(today(),1)?'Imorgon':dt(s).toLocaleDateString('sv-SE',{weekday:'short',day:'numeric',month:'short'});
const fmt=(v,u)=>v==null?'–':(u==='kcal'||Math.abs(v)>=100?Math.round(v):Math.abs(v)>=10?Math.round(v*10)/10:Math.round(v*100)/100).toLocaleString('sv-SE');
const num=s=>{const v=parseFloat(String(s).replace(/\s/g,'').replace(',','.'));return isFinite(v)?v:null};
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);

let malDrawn=false,S={tab:'dag',date:today(),span:1,hn:'kcal',hd:7,hs:null,over:null},stack=[];
let FOODS=[],byId=new Map,dbState='load';

// ---------- livsmedel ----------
let AAP={};
const withAA=(n,k,est)=>{const p=AAP[k];if(!p||n.length>AA0)return[n,est];n=n.slice();while(n.length<AA0)n.push(null);p.forEach((v,i)=>n.push(Math.round(v*n[1])/1000));return[n,[...est,...p.map((_,i)=>AA0+i)]]};
const mk=(id,nm,br,srv,n,pop,est,ref,k)=>{[n,est]=withAA(n,k,est||[]);return{aa:!!AAP[k],est,ref:ref||[],id,nm,br:br||'',srv:srv||0,n,pop:pop||0,key:' '+norm(nm+' '+(br||'')).replace(/[^a-z0-9%]+/g,' ')}};
const own=()=>Object.entries(Store.foods).map(([id,f])=>mk(id,f.nm,f.br,f.srv,f.n,0,f.est));
const find=id=>byId.get(id)||(Store.foods[id]&&own().find(f=>f.id===id));
async function loadFoods(){
 const get=async f=>{const r=await fetch(f);if(!r.ok)throw r.status;return r.json()};
 AAP=await get('aminosyror.json').catch(()=>({}));
 const add=(rows)=>{for(const r of rows){const f=mk(...r);FOODS.push(f);byId.set(f.id,f)}};
 const rs=await Promise.allSettled([get('livsmedelsverket.json').then(add),get('butiksvaror.json').then(add)]);
 dbState=rs.every(r=>r.status==='fulfilled')?'ok':FOODS.length?'part':'fail';
 if(S.over?.t==='search')results();else if(!S.over)render();
}
function search(q){
 const ts=norm(q).replace(/[^a-z0-9%]+/g,' ').trim().split(' ').filter(Boolean);if(!ts.length)return[];
 const used=usage(),out=[];
 if(/^\d{8,14}$/.test(q.trim())){const f=byCode(q.trim());return f?[f]:[]}
 for(const f of [...own(),...FOODS]){
  let s=0;for(const t of ts){const i=f.key.indexOf(t);if(i<0){s=-1;break}
   const w=f.key.indexOf(' '+t);s+=w===0?30:w>0?14:2;if((f.key+' ').includes(' '+t+' '))s+=12}
  if(s<0)continue;
  s-=Math.min(f.key.length,80)/5;s+=Math.min(Math.log2(1+f.pop)*2,10);
  if(f.id[0]==='s')s+=9;if(f.id[0]==='c')s+=25;if(used[f.id])s+=20+Math.min(used[f.id].c,10);
  out.push([s,f])}
 return out.sort((a,b)=>b[0]-a[0]).slice(0,60).map(x=>x[1]);
}
const byCode=c=>{const b=c.replace(/^0+/,'');for(const p of ['','0','00','000','0000','00000'])if(byId.has(p+b))return byId.get(p+b);return own().find(f=>(Store.foods[f.id].code||'').replace(/^0+/,'')===b)};
function usage(){const u={};for(const d of Object.keys(Store.days).sort())for(const e of Object.values(Store.days[d]))if(e){const x=u[e.f]??={c:0};x.c++;x.g=e.g;x.d=d;x.t=e.t;x.e=e}return u}
// ungefärliga styckvikter för vanliga råvaror
const PORT=[[/^agg(?! ?(vita|gula|nudl|plant|sall|rora))/,[['1 ägg',60],['2 ägg',120]]],[/^banan/,[['1 st',120]]],[/^apple(?!.*(juice|mos|kaka|paj))/,[['1 st',150]]],[/^(apelsin)(?!.*juice)/,[['1 st',180]]],[/^paron/,[['1 st',150]]],[/^avokado/,[['½ st',70],['1 st',140]]],[/^potatis(?!.*(chips|mos|mjol|sallad))/,[['1 st',70],['3 st',210]]],[/^morot|^morotter/,[['1 st',80]]],[/^tomat(?!.*(pure|kross|soppa|juice|sas))/,[['1 st',80]]],
[/grot/,[['1 portion',250]]],[/knacke/,[['1 skiva',12],['2 skivor',24]]],[/brod(?!.*(smul))|limpa|toast/,[['1 skiva',35],['2 skivor',70]]],[/(^| )(mjolk|filmjolk|fil |havredryck|juice|lask|saft)/,[['1 dl',103],['1 glas (2 dl)',206]]],[/yoghurt|kvarg/,[['1 dl',105],['2 dl',210]]],[/^(ol |ol$|starkol|lattol)/,[['33 cl',330],['50 cl',500]]],[/^vin /,[['1 glas (15 cl)',150]]],[/havregryn(?!s)/,[['1 dl',35]]],[/^ris .*kok/,[['1 portion',170]]],[/^pasta.*kok|^spagetti.*kok/,[['1 portion',230]]],[/^ris(?!.*kok)/,[['1 dl',85]]],[/^(smor|margarin|bregott)/,[['1 tsk',5],['1 msk',14]]],[/olja/,[['1 msk',13]]],[/^ost /,[['1 skiva',10],['3 skivor',30]]],[/mandel|notter|cashew|valnot|hasselnot/,[['1 näve',30]]],[/kaffe|^te /,[['1 kopp',150]]],[/^socker/,[['1 tsk',4],['1 msk',13]]]];
function portions(f){const k=norm(f.nm),o=[];if(f.srv)o.push(['1 portion',f.srv]);const m=PORT.find(p=>p[0].test(k));if(m&&!(f.srv&&f.id[0]!=='s'))o.push(...m[1]);return o}

// ---------- mål ----------
const pr=()=>Store.profile||{};
function goal(k){
 const p=pr(),kc=p.kcal||2200,m={kcal:kc,prot:p.prot||(p.wt?Math.round(p.wt*(p.pkg||2)):Math.round(kc*.18/4)),fat:p.fat||Math.round(kc*.3/9),carb:p.carb||Math.round(kc*.52/4)};
 if(m[k])return{v:m[k],t:'aim'};
 if(k==='sat')return{v:kc*.1/9,t:'max'};if(k==='add')return{v:kc*.1/4,t:'max'};if(k==='salt')return{v:6,t:'max'};
 if(k==='fib')return{v:kc*15/1000,t:'min'};
 if(AAREQ[k])return p.wt?{v:AAREQ[k]*p.wt/1000,t:'min'}:null;
 const r=NUT[IX[k]].ref&&refFor(NUT[IX[k]],p.age);return r?{v:p.sex==='k'?r[0]:p.sex==='m'?r[1]:Math.max(...r),t:'min'}:null}
const ents=d=>Object.entries(Store.days[d]||{}).filter(x=>x[1]).sort((a,b)=>(a[1].t||0)-(b[1].t||0));
// Loggade poster visar listans senaste värden så länge det är samma vara, så rättelser slår igenom bakåt.
const live=e=>{const f=byId.get(e.f);return f&&Math.abs(f.n[0]-e.n[0])<=1?f:{n:e.n,est:e.est||[],ref:[]}};
const val=(e,i)=>{const v=live(e).n[i];return v==null?null:v*e.g/100};
const isEst=(e,i)=>live(e).est.includes(i);
function sum(es,i){let v=0,miss=0,est=0;for(const e of es){const x=val(e,i);if(x==null)miss++;else{v+=x;if(isEst(e,i))est+=x}}return{v,miss,est,n:es.length}}
const FETT=['sat','mono','poly','o3','ALA','EPA','DHA','o6','chol'],KOLH=['fib','sol','ins','sug','add'];
const dsum=(d,k)=>sum(ents(d).map(x=>x[1]),IX[k]);

// Samlad måluppfyllelse: snittet av varje ämnes procent, där inget ämne räknas över 100.
// Vitamin K hoppas över eftersom Livsmedelsverkets databas saknar värden för det.
const MIC=NUT.filter(n=>n.ref&&n.k!=='K').map(n=>n.k),MAC=['prot','carb','fat'];
const score=(es,ks,d=1)=>ks.reduce((a,k)=>a+Math.min(1,sum(es,IX[k]).v/d/goal(k).v),0)/ks.length*100;
const pc=v=>Math.floor(v+1e-6)+' %';
const gkg=v=>(Math.round(v/pr().wt*10)/10).toLocaleString('sv-SE',{minimumFractionDigits:1})+' g/kg';
const scores=(es,b)=>`<div class="two">${[['Makromål',MAC],['Mikromål',MIC]].map(([t,ks])=>{const v=score(es,ks);
 return `<div><span class="row"><span>${t}</span><span>${b?`<span class="mute">${pc(score(b,ks))} → </span>`:''}${pc(v)}</span></span><span class="bar"><i style="width:${v}%"></i></span></div>`}).join('')}</div>`;

const cap=t=>t[0].toUpperCase()+t.slice(1),week=d=>{const m=shift(d,-((dt(d).getDay()+6)%7));return [...Array(7)].map((_,i)=>shift(m,i))};
// ---------- vyer ----------
function energy(es){
 const g=goal('kcal').v,k=sum(es,0).v,parts=[['prot',4],['fat',9],['carb',4]].map(([a,f])=>[a,sum(es,IX[a]).v*f]),tot=parts.reduce((a,b)=>a+b[1],0)||1,left=Math.round(g-k);
 return `<div class="kc"><span class="row"><span><b class="num">${fmt(Math.abs(left),'kcal')}</b> kcal ${left<0?'över':'kvar'}</span><span class="mute">${fmt(k,'kcal')} / ${fmt(g,'kcal')}</span></span><span class="bar seg3">${parts.map(([a,v])=>`<i style="width:${v/tot*Math.min(k/g,1)*100}%;background:var(--${a})"></i>`).join('')}</span></div>
 <div class="mac">${MACS.map(([a,t])=>{const v=sum(es,IX[a]).v,m=goal(a).v;return `<div><span>${t}</span><b>${Math.round(v)}<span class="mute"> / ${Math.round(m)} g</span></b><span class="bar"><i style="width:${Math.min(100,v/m*100)}%;background:var(--${a})"></i></span><span class="mute">${pc(v/m*100)}${a==='prot'&&pr().wt?` · ${gkg(v)}`:''}</span></div>`}).join('')}</div>`}
const MACS=[['prot','Protein'],['fat','Fett'],['carb','Kolhydrater']];
const small=(k,es)=>{const n=NUT[IX[k]],s=sum(es,n.i),g=goal(k),over=g.t==='max'&&s.v>g.v,none=s.n&&s.miss===s.n;
 return `<button data-a="nut" data-k="${k}"><span class="row"><span>${n.name}</span><span class="${over?'ov':''}">${none?'–':fmt(Math.round(s.v*10)/10)}<span class="mute"> / ${Math.round(g.v)} g</span></span></span><span class="bar ${g.t} ${over?'over':''}"><i style="width:${Math.min(100,s.v/g.v*100)}%"></i></span></button>`};
function meter(k,es,cls=''){
 const n=NUT[IX[k]],s=sum(es,n.i),d=S.tab==='nar'?S.span:1,v=s.v/d,g=goal(k),over=g&&g.t==='max'&&v>g.v,none=s.n&&s.miss===s.n;
 return `<button class="${cls}" data-a="nut" data-k="${k}"><span class="row"><span>${n.name}</span><span class="${over?'ov':''}">${none?'saknas':(s.miss?'<span class="mute">minst</span> ':'')+fmt(v,n.u)}${g?`<span class="mute"> / ${g.t==='max'?'max ':''}${fmt(g.v,n.u)}</span>`:''} <span class="mute">${n.u}</span></span></span>${g?`<span class="bar ${g.t} ${over?'over':''}"><i style="width:${Math.min(100,v/g.v*100)}%"></i></span>`:''}</button>`}
const VIEWS={
dag(){
 const all=ents(S.date),es=all.map(x=>x[1]),y=ents(shift(S.date,-1));
 return `<div class="wrap"><div class="ttop"><div><h1>${[today(),shift(today(),-1),shift(today(),1)].includes(S.date)?dayName(S.date):cap(dt(S.date).toLocaleDateString('sv-SE',{weekday:'long'}))}</h1><p>${dt(S.date).toLocaleDateString('sv-SE',{day:'numeric',month:'long'})}</p></div>${S.date!==today()?'<button class="lnk" data-a="day" data-n="0" style="margin-left:auto;padding:0 6px">Till idag</button>':''}<button class="ib" data-a="day" data-n="-1" aria-label="Föregående dag">${ic('left')}</button><button class="ib" data-a="day" data-n="1" aria-label="Nästa dag">${ic('right')}</button></div>
 <div class="week">${week(S.date).map(d=>`<button data-a="goday" data-d="${d}" aria-pressed="${d===S.date}" class="${ents(d).length?'has':''}" aria-label="${dt(d).toLocaleDateString('sv-SE',{weekday:'long',day:'numeric',month:'long'})}">${cap(dt(d).toLocaleDateString('sv-SE',{weekday:'short'}).slice(0,2))}<b>${dt(d).getDate()}</b><i></i></button>`).join('')}</div>
 <div class="card pad">${energy(es)}</div><div class="card pad">${scores(es)}<div class="two">${['sat','fib','add','salt'].map(k=>small(k,es)).join('')}</div></div>
 ${pr().kcal?'':`<button class="card tip" data-a="tab" data-t="mal"><span><b>Ställ in dina mål</b><span class="mute">Just nu räknar appen på 2 200 kcal.</span></span>${ic('right')}</button>`}
 ${Store.mode==='local'&&window.claude?'<p class="mute note">Dagboken sparas just nu bara i den här webbläsaren. Logga in på Claude för att nå den från både mobil och dator.</p>':''}
 ${MEALS.map((m,i)=>{const me=all.filter(x=>x[1].m===i),ym=y.filter(x=>x[1].m===i);
 const copy=!me.length&&ym.length,save=me.length>1;
 return `<section class="card meal"><header><h2>${m}</h2>${me.length?`<span>${fmt(sum(me.map(x=>x[1]),0).v,'kcal')} kcal</span>`:''}<button class="add" data-a="search" data-m="${i}" aria-label="Lägg till i ${m.toLowerCase()}">${ic('plus')}</button></header>
 ${me.map(([id,e])=>`<button class="it" data-a="edit" data-id="${esc(id)}"><span><b>${esc(e.nm)}</b><small>${fmt(e.g)} g${e.br?' · '+esc(e.br):''}</small></span><span class="num">${fmt(val(e,0),'kcal')}</span></button>`).join('')}
 ${copy||save?`<div class="ft">${copy?`<button class="lnk" data-a="copy" data-m="${i}">Samma som dagen innan (${ym.length})</button>`:`<button class="lnk" data-a="savemeal" data-m="${i}">Spara som måltid</button>`}</div>`:''}</section>`}).join('')}</div>`},
nar(){
 const ds=[...Array(S.span)].map((_,i)=>shift(S.date,-i)),used=ds.filter(d=>ents(d).length),es=used.flatMap(d=>ents(d).map(x=>x[1])),sv=S.span;
 S.span=sv===1?1:Math.max(used.length,1);
 const G=[['Energi och makro',['kcal','prot','carb','fat']],['Fetter',FETT],['Kolhydrater',KOLH],['Vitaminer',NUT.filter(n=>n.grp==='v').map(n=>n.k)],['Mineraler',[...NUT.filter(n=>n.grp==='n').map(n=>n.k),'salt']],['Övrigt',['alc']],['Aminosyror, essentiella',NUT.filter(n=>n.grp==='a').map(n=>n.k)],['Aminosyror, övriga',NUT.filter(n=>n.grp==='b').map(n=>n.k)]];
 const lows=es.length?NUT.filter(n=>n.ref||n.k==='fib').map(n=>[n,sum(es,n.i).v/S.span/goal(n.k).v,sum(es,n.i).miss]).filter(x=>x[1]<.7&&x[2]<=es.length/2).sort((a,b)=>a[1]-b[1]).slice(0,3):[];
 const h=`<div class="wrap"><div class="ttop"><h1>Näring</h1></div><div class="seg"><button data-a="span" data-n="1" aria-pressed="${sv===1}">${dayName(S.date)}</button><button data-a="span" data-n="7" aria-pressed="${sv===7}">Snitt 7 dagar</button></div>
 <div class="card pad" style="font-size:15px">${!es.length?'Inget loggat än. Lägg till något att äta så fylls listan.':lows.length?'<span class="mute">Lägst just nu</span><br>'+lows.map(x=>x[0].name.toLowerCase().replace(/^vitamin (.*)/,(_,a)=>'vitamin '+a.toUpperCase())+' '+Math.round(x[1]*100)+' %').join(', '):'Du når minst 70 % av alla rekommendationer.'}</div>${G.map(([t,ks])=>`<h3>${t}</h3><div class="card">${ks.map(k=>meter(k,es,'nut')).join('')}</div>`).join('')}
 <p class="mute note">Tryck på ett ämne för att se vad det kom ifrån. Mikromål är snittet av 18 vitaminer och mineraler, där inget räknas över 100 %. Vitamin K är inte med, eftersom värden ofta saknas. Rekommendationerna (NNR 2023) följer din ålder och ditt kön men är inte anpassade för graviditet eller sjukdom.</p></div>`;
 S.span=sv;return h},
his(){
 const n=NUT[IX[S.hn]],g=goal(S.hn),ds=[...Array(S.hd)].map((_,i)=>shift(today(),i-S.hd+1)),vs=ds.map(d=>ents(d).length?dsum(d,S.hn).v:null),have=vs.filter(v=>v!=null);
 const mx=Math.max(...have,g?g.v:0,.001)*1.12,sel=ds.includes(S.hs)?S.hs:null,sv=sel?vs[ds.indexOf(sel)]:have.length?have.reduce((a,b)=>a+b,0)/have.length:null;
 return `<div class="wrap"><div class="ttop"><h1>Historik</h1></div><div class="seg">${[7,30].map(d=>`<button data-a="hd" data-n="${d}" aria-pressed="${S.hd===d}">${d} dagar</button>`).join('')}</div>
 <div class="card form"><label>Näringsämne<select id="hn">${NUT.map(x=>`<option value="${x.k}"${x.k===S.hn?' selected':''}>${x.name}</option>`).join('')}</select></label></div>
 <div class="card pad"><div class="read"><div><p class="mute">${sel?dayName(sel):'Snitt per loggad dag'}</p><p class="num">${fmt(sv,n.u)} <span style="font-size:16px;font-weight:500">${n.u}</span></p></div>${sel?`<button class="lnk" style="padding:0" data-a="goday" data-d="${sel}">Öppna dagen</button>`:`<p class="mute">${have.length} av ${S.hd} dagar loggade</p>`}</div>
 <div class="cols">${ds.map((d,i)=>`<button data-a="hs" data-d="${d}" aria-pressed="${sel===d}" title="${dayName(d)}: ${fmt(vs[i],n.u)} ${n.u}" aria-label="${dayName(d)}: ${vs[i]==null?'inget loggat':fmt(vs[i],n.u)+' '+n.u}"><i style="height:${vs[i]?Math.max(vs[i]/mx*100,1):0}%"></i></button>`).join('')}${g?`<div class="aim" style="bottom:${g.v/mx*100}%"><span>${g.t==='max'?'max':'mål'} ${fmt(g.v,n.u)}</span></div>`:''}</div>
 <div class="xs">${ds.map((d,i)=>`<span>${S.hd===7?dt(d).toLocaleDateString('sv-SE',{weekday:'short'}):i%7===1?dt(d).getDate()+'/'+(dt(d).getMonth()+1):''}</span>`).join('')}</div></div></div>`},
mal(){
 const p=pr(),f=(id,l,u,v)=>`<label>${l}<input id="${id}" inputmode="decimal" autocomplete="off" value="${esc(v??'')}" placeholder="${u}"></label>`,sl=(id,l,o,v)=>`<label>${l}<select id="${id}">${o.map(([a,b])=>`<option value="${a}"${String(v)===String(a)?' selected':''}>${b}</option>`).join('')}</select></label>`;
 const gs=['kcal','prot','fat','carb'].map(k=>goal(k).v); 
 return `<div class="wrap"><div class="ttop"><h1>Mål</h1></div><div class="card pad">${p.kcal?`<p class="num" style="font-size:28px">${fmt(p.kcal,'kcal')} kcal</p><p class="mute" style="padding-top:4px">${p.why?esc(p.why):'om dagen'}</p>`:'<p style="font-size:15px">Fyll i dina uppgifter så räknar appen ut ett förslag. Du kan ändra allt efteråt.</p>'}</div>
 <h3>Om dig</h3><div class="card form">${sl('sex','Kön',[['','Välj'],['k','Kvinna'],['m','Man']],p.sex)}${f('age','Ålder','år',p.age)}${f('len','Längd, cm','cm',p.len)}${f('wt','Vikt, kg','kg',p.wt)}${f('bf','Kroppsfett, %','%',p.bf)}</div>
 <h3>Aktivitet</h3><div class="card form"><label>Steg per dag, utan löpning<input id="steps" inputmode="numeric" autocomplete="off" value="${esc(p.steps??'')}" placeholder="t.ex. 8000"></label>${f('gymn','Styrkepass per vecka','pass',p.gymn)}${f('gymt','Minuter per pass','min',p.gymt)}<label>Löpning, km per vecka<input id="run" inputmode="decimal" autocomplete="off" value="${esc(p.run??'')}" placeholder="t.ex. 10"></label>${f('carm','Annan cardio, min/vecka','min',p.carm)}<label>Annan cardio, tempo<select id="cari">${[[5,'Lugnt'],[7,'Medel'],[9,'Hårt']].map(([a,b])=>`<option value="${a}"${(p.cari||7)==a?' selected':''}>${b}</option>`).join('')}</select></label></div>
 <h3>Inriktning</h3><div class="card form">${f('pkg','Protein, g per kg','g/kg',String(p.pkg||2).replace('.',','))}${sl('dir','Vikten ska',[['0','Hållas'],['-400','Ner långsamt'],['300','Upp långsamt']],p.dir||'0')}</div>
 <button class="big" data-a="calc">Räkna ut mina mål</button>
 <h3>Dagliga mål</h3><div class="card form">${f('kcal','Energi, kcal','kcal',gs[0])}${f('prot','Protein, g','g',gs[1])}${f('fat','Fett, g','g',gs[2])}${f('carb','Kolhydrater, g','g',gs[3])}</div>
 <p class="mute note" id="hint">${hint()}</p>
 <h3>Dina data</h3><p class="mute note">${Store.mode==='db'?'Dagboken sparas privat i ditt Claude-konto och följer med mellan mobil och dator.':'Dagboken sparas bara på den här telefonen. Spara en säkerhetskopia då och då, för om appen tas bort försvinner allt.'}${pr().bak?` Senaste kopian: ${dt(pr().bak).toLocaleDateString('sv-SE',{day:'numeric',month:'long'})}.`:''}</p><button class="big alt" data-a="backup">Spara säkerhetskopia</button><button class="big alt" data-a="open_restore">Läs in säkerhetskopia</button>
 <p class="mute note" style="padding-top:16px">${FOODS.length?FOODS.length.toLocaleString('sv-SE')+' livsmedel. ':''}Källor: Livsmedelsverkets livsmedelsdatabas, Open Food Facts (ODbL), USDA FoodData Central och Japans livsmedelstabell (fibrer). Butiksvaror fylls i av frivilliga och kan innehålla fel. Där förpackningen saknar uppgift uppskattas värdet från Livsmedelsverkets motsvarande livsmedel, och vid tveksamhet väljs det lägre. Uppskattade värden är märkta med ”ca”. Salt uppskattas aldrig.</p></div>`}
};
// ---------- lager ovanpå ----------
const head=(t,r='')=>`<div class="top"><button class="ib" data-a="back" aria-label="Tillbaka">${ic(stack.length>1?'left':'x')}</button><h1>${t}</h1>${r||'<span class="ib"></span>'}</div>`;
const OVER={
search(o){return `<div class="hd"><div class="wrap">${head('Lägg till')}<div class="sr"><input id="q" type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" placeholder="Sök livsmedel" aria-label="Sök livsmedel" value="${esc(o.q||'')}"><label class="scan" aria-label="Fota streckkod">${ic('cam')}<input id="cam" type="file" accept="image/*" capture="environment"></label></div>
 <div class="seg">${MEALS.map((m,i)=>`<button data-a="meal" data-m="${i}" aria-pressed="${o.m===i}">${m}</button>`).join('')}</div></div></div><div class="wrap" id="res"></div>`},
food(o){const f=o.food,i=k=>f.n[IX[k]],fav=(pr().fav||{})[f.id];
 return `<div class="hd"><div class="wrap">${head(o.eid?'Ändra':'Lägg till',`<button class="ib" data-a="fav" aria-pressed="${!!fav}" aria-label="Favorit">${ic('star',fav)}</button>`)}</div></div>
 <div class="wrap"><h2 class="ttl">${esc(f.nm)}</h2><p class="mute">${f.br?esc(f.br)+' · ':''}${f.id[0]==='s'?'Livsmedelsverket':f.id[0]==='c'?'Eget livsmedel':'Open Food Facts'}</p>
 <div class="g"><button data-a="step" data-n="-10" aria-label="Minska 10 gram">${ic('minus')}</button><label><input id="g" inputmode="decimal" autocomplete="off" aria-label="Mängd i gram" value="${esc(String(o.g).replace('.',','))}">g</label><button data-a="step" data-n="10" aria-label="Öka 10 gram">${ic('plus')}</button></div>
 ${portions(f).length?`<div class="chips">${portions(f).map(([l,g])=>`<button data-a="port" data-g="${g}">${esc(l)} · ${fmt(g)} g</button>`).join('')}</div>`:''}
<div class="seg">${MEALS.map((m,j)=>`<button data-a="meal" data-m="${j}" aria-pressed="${o.m===j}">${m}</button>`).join('')}</div>
 <div id="fn">${foodN(o)}</div>
 ${f.id[0]==='c'&&!o.eid&&Store.foods[f.id]?'<button class="lnk" data-a="delfood">Ta bort eget livsmedel</button>':''}
 <div class="foot"><button class="big" data-a="save">${o.eid?'Spara':'Lägg till i '+MEALS[o.m].toLowerCase()}</button>${o.eid?'<button class="big del" data-a="del">Ta bort</button>':''}</div></div>`},
nut(o){const n=NUT[IX[o.k]],ds=S.tab==='nar'&&S.span===7?[...Array(7)].map((_,i)=>shift(S.date,-i)):[S.date],es=ds.flatMap(d=>ents(d).map(x=>x[1])),by={};
 let miss=new Set,ca=new Set;for(const e of es){const v=val(e,n.i);if(v==null)miss.add(e.nm);else{by[e.nm]=(by[e.nm]||0)+v;if(isEst(e,n.i))ca.add(e.nm)}}const es0=sum(es,n.i).est;
 const L=Object.entries(by).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]),t=L.reduce((a,b)=>a+b[1],0),g=goal(o.k);
 return `<div class="hd"><div class="wrap">${head(n.name)}</div></div><div class="wrap"><p class="num" style="font-size:34px;padding:14px 0 4px">${fmt(t,n.u)} ${n.u}</p><p class="mute">${ds.length>1?'Totalt senaste 7 dagarna':dayName(S.date)}${g?`. ${g.t==='max'?'Max':g.t==='min'?'Rekommenderat':'Mål'} per dag: ${fmt(g.v,n.u)} ${n.u}`:''}${t&&es0/t>.005?`. Ungefär ${Math.round(es0/t*100)} % är uppskattat.`:''}</p>
 <h3>Kommer från</h3>${L.length?'<div class="card">'+L.map(([a,v])=>`<div class="nut"><span class="row"><span>${esc(a)}</span><span>${ca.has(a)?'<span class="mute">ca</span> ':''}${fmt(v,n.u)} ${n.u}</span></span><span class="bar"><i style="width:${v/L[0][1]*100}%"></i></span></div>`).join('')+'</div>':'<p class="mute note">Inget loggat innehåller det här ämnet.</p>'}
 ${miss.size?`<h3>Värde saknas för</h3><p class="mute note">${[...miss].map(esc).join(', ')}. Det verkliga intaget kan alltså vara högre.</p>`:''}</div>`},
own(o){const d=o.d||{},f=(k,l)=>`<label>${l}<input id="o-${k}" inputmode="decimal" autocomplete="off" value="${esc(d[k]||'')}"></label>`;
 return `<div class="hd"><div class="wrap">${head('Eget livsmedel')}</div></div><div class="wrap">${o.msg?`<p style="padding-top:16px">${esc(o.msg)}</p>`:''}<div class="card form"><label class="w">Namn<input id="o-nm" autocomplete="off" value="${esc(d.nm||'')}"></label><label class="w">Märke (valfritt)<input id="o-br" autocomplete="off" value="${esc(d.br||'')}"></label></div>
 <h3>Per 100 g, som på förpackningen</h3><div class="card form">${[['kcal','Energi, kcal'],['fat','Fett, g'],['sat','varav mättat fett, g'],['carb','Kolhydrater, g'],['sug','varav sockerarter, g'],['fib','Fiber, g'],['prot','Protein, g'],['salt','Salt, g'],['srv','En portion väger, g'],['code','Streckkod']].map(x=>f(...x)).join('')}</div>
 <details><summary>Vitaminer och mineraler</summary><div class="card form">${NUT.filter(n=>n.ref).map(n=>f(n.k,`${n.name}, ${n.u}`)).join('')}</div></details>
 <p id="oerr" class="ov"></p><div class="foot"><button class="big" data-a="saveown">Spara livsmedel</button></div></div>`},
raw(o){return `<div class="hd"><div class="wrap">${head('Säkerhetskopia')}</div></div><div class="wrap"><p class="mute note">Markera all text och kopiera den.</p><textarea class="raw" readonly>${esc(o.txt)}</textarea></div>`},
restore(){return `<div class="hd"><div class="wrap">${head('Läs in säkerhetskopia')}</div></div><div class="wrap"><p class="mute note">Välj filen, eller klistra in texten du kopierade. Det som redan finns i appen ligger kvar.</p><label class="big alt file">Välj fil<input type="file" id="rf" accept=".json,application/json,text/plain"></label><textarea class="raw" id="rt" placeholder="Klistra in här" autocomplete="off" autocorrect="off" spellcheck="false"></textarea><button class="big" data-a="restore">Läs in</button></div>`},
meal(o){return `<div class="hd"><div class="wrap">${head('Spara måltid')}</div></div><div class="wrap"><p style="padding-top:16px">Hela måltiden blir ett eget livsmedel som du kan lägga till med ett tryck.</p><div class="card form"><label class="w">Namn<input id="mn" autocomplete="off" value="${esc(o.nm||'')}" placeholder="T.ex. Min vanliga frukost"></label></div><button class="big" data-a="domeal">Spara måltid</button></div>`}
};
function foodN(o){const v=k=>{const x=o.food.n[IX[k]];return x==null?null:x*o.g/100};
 const line=k=>{const n=NUT[IX[k]],x=v(k),g=goal(k);return `<div class="nut row"><span>${n.name}</span><span>${x==null?'<span class="mute">saknas</span>':`${o.food.est.includes(n.i)?'<span class="mute">ca</span> ':''}${fmt(x,n.u)} ${n.u}${g?` <span class="mute">${Math.round(x/g.v*100)} %${g.t==='max'?' av max':''}</span>`:''}`}</span></div>`};
 const has=k=>v(k)!=null,mi=NUT.filter(n=>n.ref&&has(n.k)),aa=NUT.filter(n=>n.grp==='a'&&has(n.k)),ab=NUT.filter(n=>n.grp==='b'&&has(n.k));
 const sec=(t,ks)=>ks.length?`<h3>${t}</h3><div class="card">${ks.map(line).join('')}</div>`:'';
 const before=ents(S.date).filter(x=>x[0]!==o.eid).map(x=>x[1]),after=[...before,{f:o.food.id,n:o.food.n,est:o.food.est,g:o.g||0}];
 return `<div class="card pad four">${[['kcal','kcal'],['prot','protein'],['carb','kolhydrat'],['fat','fett']].map(([k,l])=>`<div><b>${fmt(v(k)==null?null:Math.round(v(k)*(k==='kcal'?1:10))/(k==='kcal'?1:10),k)}</b><span>${l}</span><em>${v(k)==null?'–':Math.round(v(k)/goal(k).v*100)+' %'}</em></div>`).join('')}</div>`+
 `<h3>${dayName(S.date)} med den här maten</h3><div class="card pad">${scores(after,before)}</div>`+
 sec('Fetter',FETT.filter(k=>['sat','mono','poly','o3'].includes(k)||has(k)))+sec('Kolhydrater',KOLH.filter(k=>k!=='add'||has(k)))+
 sec('Vitaminer och mineraler',['salt',...mi.map(n=>n.k)])+(v('alc')?sec('Övrigt',['alc']):'')+
 sec('Essentiella aminosyror',aa.map(n=>n.k))+sec('Övriga aminosyror',ab.map(n=>n.k))+
 `<p class="mute note">Procent av ditt dagsmål.${mi.length?'':' Vitaminer och mineraler saknas för den här varan, och det finns inget tillräckligt likt livsmedel att uppskatta från.'}${o.food.est.length?` <b>ca</b> betyder uppskattat värde som inte står på förpackningen. ${o.food.ref.length?'Bygger på Livsmedelsverkets värden för: '+o.food.ref.map(x=>byId.get('s'+x)?.nm).filter(Boolean).map(esc).join(', ')+'.':/^\d/.test(o.food.id)?'Beräknat från liknande varor eller av Open Food Facts, mindre säkert.':''}${o.food.aa?' Aminosyror räknas från proteinet med USA:s livsmedelsdatabas.':''}${o.food.n[IX.sol]?' Lösliga fibrer är en andel av varans fiber enligt mätningar av samma sorts livsmedel, och kan skilja en del.':''}`:''}</p>`}
function results(){
 const el=$('#res'),o=S.over;if(!el||o?.t!=='search')return;const u=usage(),q=(o.q||'').trim();
 const row=(f,g)=>`<div class="res"><button class="it" data-a="pick" data-id="${esc(f.id)}"><span><b>${esc(f.nm)}</b><small>${f.br?esc(f.br)+' · ':''}${g?fmt(g)+' g · '+fmt(f.n[0]*g/100,'kcal'):fmt(f.n[0],'kcal')} kcal${g?'':' / 100 g'}</small></span></button>${g?`<button class="add" data-a="quick" data-id="${esc(f.id)}" data-g="${g}" aria-label="Lägg till ${esc(f.nm)} direkt">${ic('plus')}</button>`:''}</div>`;
 const mkOwn=`<button class="lnk" style="padding:0 14px" data-a="newown">Skapa eget livsmedel</button>`;
 if(q){const r=search(q);
  el.innerHTML=r.length?`<div class="card">${r.map(f=>row(f,u[f.id]?.g)).join('')}</div>`+mkOwn:dbState==='load'?'<p class="empty">Hämtar livsmedelslistan…</p>':`<div class="empty"><b>Hittar inte ”${esc(q)}”</b>Prova ett kortare ord, eller lägg in värdena från förpackningen själv.<br>${mkOwn}</div>`;return}
 const fallback=id=>find(id)||(u[id]?.e&&{...mk(id,u[id].e.nm,u[id].e.br,0,u[id].e.n)}),fav=Object.entries(pr().fav||{}).filter(x=>x[1]).map(x=>fallback(x[0])).filter(Boolean);
 const rec=Object.entries(u).sort((a,b)=>(b[1].e.m===o.m)-(a[1].e.m===o.m)||(b[1].d>a[1].d?1:b[1].d<a[1].d?-1:b[1].t-a[1].t)).slice(0,25).map(x=>fallback(x[0])).filter(f=>f&&!fav.some(y=>y.id===f.id)),ow=own().filter(f=>!u[f.id]&&!fav.some(y=>y.id===f.id));
 const sec=(t,l)=>l.length?`<h3>${t}</h3><div class="card">${l.map(f=>row(f,u[f.id]?.g||f.srv||100)).join('')}</div>`:'';
 el.innerHTML=(sec('Favoriter',fav)+sec('Senaste',rec)+sec('Egna',ow)||`<div class="empty"><b>Vad åt du?</b>Sök på till exempel ägg, havregryn eller ett märke. Kameran läser streckkoden på förpackningen.</div>`)+(dbState==='fail'?'<p class="ov">Livsmedelslistan kunde inte hämtas. Kontrollera uppkopplingen och öppna sidan igen.</p>':'')+mkOwn}

const hint=()=>{const g=['kcal','prot','fat','carb'].map(k=>goal(k).v),mk=g[1]*4+g[2]*9+g[3]*4;return `Makromålen ger ${fmt(mk,'kcal')} kcal.${Math.abs(mk-g[0])>g[0]*.07?' Det stämmer inte riktigt med energimålet.':''} ${pr().wt?`Protein: ${gkg(g[1])}. `:''}Fiber: 15 g per 1 000 kcal, alltså ${Math.round(goal('fib').v)} g. Mättat fett och tillsatt socker får max vara 10 % av energin.`};
function render(){
 if(!Store.loaded)return;
 const a=document.activeElement,keep=a&&$('#view').contains(a)&&a.id;
 if(keep&&/INPUT/.test(a.tagName))return; // skriv aldrig över ett fält som används
 $('#view').innerHTML=VIEWS[S.tab]();malDrawn=S.tab==='mal';
 if(keep)$('#'+keep)?.focus();
 if($('#tabs').dataset.on===S.tab)return;$('#tabs').dataset.on=S.tab;
 $('#tabs').innerHTML=[['dag','Dagbok','book'],['nar','Näring','drop'],0,['his','Historik','hist'],['mal','Mål','user']].map(t=>t?`<button data-a="tab" data-t="${t[0]}"${S.tab===t[0]?' aria-current="page"':''}>${ic(t[2])}${t[1]}</button>`:`<button class="plus" data-a="search" data-m="" aria-label="Lägg till mat">${ic('plus')}</button>`).join('')}
function show(){const o=stack.at(-1)||null;S.over=o;const el=$('#over');el.hidden=!o;document.body.style.overflow=o?'hidden':'';if(!o){el.innerHTML='';return render()}
 el.innerHTML=OVER[o.t](o);el.scrollTop=0;if(o.t==='search')results()}
const open=o=>{stack.push(o);show();if(o.t==='search')$('#q')?.focus({preventScroll:true})},close=()=>{stack=[];show()};
let tt;function toast(m,undo){const el=$('#toast');el.innerHTML=`<span>${esc(m)}</span>${undo?'<button>Ångra</button>':''}`;el.hidden=false;if(undo)el.querySelector('button').onclick=()=>{undo();el.hidden=true};clearTimeout(tt);tt=setTimeout(()=>el.hidden=true,undo?6000:3000)}
const entry=(f,g,m)=>({m,f:f.id,nm:f.nm,br:f.br,g,n:f.aa?f.n.slice(0,AA0):f.n,est:f.est,t:Date.now()});
function put(f,g,m){const id=uid(),d=S.date;Store.entries(d,{[id]:entry(f,g,m)});toast(`${f.nm} tillagd`,()=>Store.entries(d,{[id]:null}))}
const guessMeal=()=>{const h=new Date().getHours();return h<10?0:h<11?3:h<14?1:h<17?3:h<21?2:3};
const setG=g=>{const o=S.over;o.g=Math.max(0,Math.round(g*10)/10);$('#g').value=String(o.g).replace('.',',');$('#fn').innerHTML=foodN(o)};
const full=f=>f&&open({t:'food',food:f,g:usage()[f.id]?.g||f.srv||portions(f)[0]?.[1]||100,m:S.over?.m??guessMeal()});
const resolve=id=>find(id)||(e=>e&&mk(id,e.nm,e.br,0,e.n,0,e.est))(usage()[id]?.e);

const ACT={
 tab(d){S.tab=d.t;malDrawn=false;close();scrollTo(0,0)},
 day(d){S.date=+d.n?shift(S.date,+d.n):today();Store.loadDay(S.date);Store.loadDay(shift(S.date,-1));render()},
 goday(d){S.date=d.d;S.tab='dag';render();scrollTo(0,0)},
 span(d){S.span=+d.n;render()},hd(d){S.hd=+d.n;S.hs=null;render()},hs(d){S.hs=S.hs===d.d?null:d.d;render()},
 search(d){if(S.tab!=='dag')S.date=today(),S.tab='dag';open({t:'search',q:'',m:d.m===''?guessMeal():+d.m})},
 back(){stack.pop();show()},
 meal(d){const o=S.over;o.m=+d.m;document.querySelectorAll('#over [data-a=meal]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m==d.m));if(o.t==='search')results();else if(!o.eid)$('[data-a=save]').textContent='Lägg till i '+MEALS[o.m].toLowerCase()},
 pick(d){full(resolve(d.id))},
 quick(d){put(resolve(d.id),+d.g,S.over.m);if(S.over.q){S.over.q='';$('#q').value='';results()}},
 edit(d){const e=Store.days[S.date][d.id];open({t:'food',eid:d.id,g:e.g,m:e.m,food:find(e.f)&&live(e)===find(e.f)?find(e.f):mk(e.f,e.nm,e.br,find(e.f)?.srv||0,live(e).n,0,live(e).est,live(e).ref)})},
 step(d){setG((S.over.g||0)+ +d.n)},port(d){setG(+d.g)},
 fav(){const f=S.over.food,on=!(pr().fav||{})[f.id];Store.setProfile({fav:{...pr().fav,[f.id]:on}});const b=$('[data-a=fav]');b.innerHTML=ic('star',on);b.setAttribute('aria-pressed',on);if(on&&!usage()[f.id])toast('Sparad som favorit')},
 save(){const o=S.over;if(!(o.g>0)||o.g>10000)return toast('Ange en mängd i gram');
  if(o.eid){Store.entries(S.date,{[o.eid]:{...Store.days[S.date][o.eid],g:o.g,m:o.m}});close()}
  else{put(o.food,o.g,o.m);stack=stack.filter(x=>x.t==='search');if(stack[0]){stack[0].q='';stack[0].m=o.m}show()}},
 del(){const o=S.over,d=S.date,e=Store.days[d][o.eid];Store.entries(d,{[o.eid]:null});close();toast(e.nm+' borttagen',()=>Store.entries(d,{[o.eid]:e}))},
 delfood(){const f=S.over.food,x=Store.foods[f.id];Store.food(f.id,null);stack.pop();show();toast('Borttaget',()=>{Store.food(f.id,x);results()})},
 copy(d){const p={};ents(shift(S.date,-1)).filter(x=>x[1].m==d.m).forEach(([,e],i)=>p[uid()+i]={...e,t:Date.now()+i});const dd=S.date;Store.entries(dd,p);toast('Kopierat',()=>Store.entries(dd,Object.fromEntries(Object.keys(p).map(k=>[k,null]))))},
 nut(d){open({t:'nut',k:d.k})},
 newown(){const q=(S.over?.q||'').trim();open({t:'own',m:S.over?.m,d:/^\d{8,}$/.test(q)?{code:q}:{nm:q}})},
 saveown(){const g=k=>$('#o-'+k)?.value.trim()||'',n=NUT.map(x=>g(x.k)?num(g(x.k)):null);
  if(!g('nm')||n[0]==null||[1,2,3].some(i=>n[i]==null))return $('#oerr').textContent='Fyll i namn, energi, fett, kolhydrater och protein.';
  if(n[0]>902||n[1]+n[2]+n[3]>101||n.some(v=>v<0))return $('#oerr').textContent='Värdena stämmer inte per 100 g. Kontrollera dem mot förpackningen.';
  const id='c'+uid(),f={nm:g('nm'),br:g('br'),srv:num(g('srv'))||0,code:g('code'),n};Store.food(id,f);stack=stack.filter(x=>x.t==='search');full(mk(id,f.nm,f.br,f.srv,n))},
 savemeal(d){open({t:'meal',mi:+d.m})},
 domeal(){const nm=$('#mn').value.trim();if(!nm)return toast('Ge måltiden ett namn');const es=ents(S.date).map(x=>x[1]).filter(e=>e.m===S.over.mi),w=es.reduce((a,e)=>a+e.g,0);
  // ett ämne räknas som okänt om någon ingrediens saknar värde för det
  const n=NUT.map(x=>{const s=sum(es,x.i);return s.miss?null:Math.round(s.v/w*1e5)/1e3});
  const est=NUT.filter(x=>es.some(e=>val(e,x.i)&&isEst(e,x.i))).map(x=>x.i);
  Store.food('c'+uid(),{est,nm,br:'Egen måltid',srv:Math.round(w*10)/10,code:'',n});close();toast('Måltiden finns under Egna')},
 calc(){const g=id=>num($('#'+id).value),sex=$('#sex').value,a=g('age'),l=g('len'),w=g('wt');
  if(!sex||!(a>=13&&a<=110)||!(l>=100&&l<=230)||!(w>=30&&w<=300))return toast('Fyll i kön, ålder, längd och vikt');
  const bf=g('bf'),steps=g('steps'),gymn=g('gymn')||0,gymt=g('gymt')||0,carm=g('carm')||0,run=g('run')||0,cari=+$('#cari').value,pkg=g('pkg')||2;
  if(!(steps>=0&&steps<=60000))return toast('Fyll i ungefär hur många steg du går per dag');
  if(bf!=null&&!(bf>=3&&bf<=60))return toast('Kroppsfett ska vara mellan 3 och 60 %');
  if(!(pkg>=.6&&pkg<=3.5))return toast('Protein ska vara mellan 0,6 och 3,5 g per kg');
  if(gymn>21||gymt>300||carm>3000||run>250)return toast('Kontrollera träningstiderna');
  let dir=+$('#dir').value;const stop=dir<0&&(a<18||w/(l/100)**2<18.5||(bf!=null&&bf<(sex==='m'?8:16)));if(stop)dir=0;
  // Viloförbränning: Katch-McArdle om kroppsfett är känt, annars Mifflin-St Jeor. Vardag utan steg och träning: x1,3.
  const bmr=bf!=null?370+21.6*w*(1-bf/100):10*w+6.25*l-5*a+(sex==='m'?5:-161);
  // Allt nedan är utöver vila: gång .5 kcal/kg/km, styrka 4 MET inklusive vila mellan set, cardio enligt tempo,
  // löpning .95 kcal/kg/km (kostnaden per km är nästan densamma oavsett fart).
  const gang=steps*l*.00000414*w*.5,sty=3*w*gymn*gymt/60/7,car=(cari-1)*w*carm/60/7,lop=.95*w*run/7;
  const kc=Math.max(Math.round((bmr*1.3+gang+sty+lop+car+dir)/10)*10,sex==='m'?1500:1200);
  const prot=Math.round(w*pkg),fat=Math.round(kc*.3/9);
  const why=`Vila och vardag ${Math.round(bmr*1.3)} + steg ${Math.round(gang)} + styrka ${Math.round(sty)}${run?` + löpning ${Math.round(lop)}`:''}${carm?` + cardio ${Math.round(car)}`:''}${dir?` ${dir<0?'−':'+'} ${Math.abs(dir)}`:''} kcal, utslaget per dag.`;
  document.activeElement?.blur();Store.setProfile({sex,age:a,len:l,wt:w,bf,steps,gymn,gymt,carm,run,cari,pkg,why,dir:String(dir),kcal:kc,prot,fat,carb:Math.max(0,Math.round((kc-prot*4-fat*9)/4))});render();scrollTo(0,0);toast(stop?'Viktnedgång räknas inte för din ålder eller vikt':'Målen är uppdaterade')},
 async backup(){
  const t=JSON.stringify({days:Store.days,foods:Store.foods,profile:Store.profile}),nm=`tapin-${today()}.json`,done=m=>{Store.setProfile({bak:today()});malDrawn=false;render();toast(m)};
  if(Store.mode==='local'){const f=new File([t],nm,{type:'application/json'});
   try{if(navigator.canShare?.({files:[f]})){await navigator.share({files:[f]});return done('Säkerhetskopian är sparad')}}catch(e){if(e.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(t);done('Kopierad. Klistra in den i Anteckningar.')}catch{open({t:'raw',txt:t})}},
 open_restore(){open({t:'restore'})},
 async restore(){let o;try{o=JSON.parse($('#rt').value.trim())}catch{return toast('Det där är inte en hel säkerhetskopia')}
  const ok=e=>e===null||(e&&typeof e.nm==='string'&&Array.isArray(e.n)&&isFinite(e.g)&&isFinite(e.m));
  if(!o||typeof o.days!=='object'||!o.days||!Object.entries(o.days).every(([d,x])=>/^\d{4}-\d\d-\d\d$/.test(d)&&x&&Object.values(x).every(ok)))return toast('Det där är inte en säkerhetskopia från Tapin');
  let n=0;for(const[d,x]of Object.entries(o.days)){n+=Object.values(x).filter(Boolean).length;await Store.entries(d,x)}
  for(const[id,f]of Object.entries(o.foods||{}))if(f&&Array.isArray(f.n))await Store.food(id,f);
  if(o.profile)await Store.setProfile(o.profile);
  malDrawn=false;close();toast(`Inläst: ${n} loggade livsmedel`)}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)ACT[b.dataset.a](b.dataset)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&stack.length)ACT.back();if(e.key==='Enter'&&e.target.id==='q')e.target.blur()});
let qt;document.addEventListener('input',e=>{const t=e.target;
 if(t.id==='q'){S.over.q=t.value;clearTimeout(qt);qt=setTimeout(results,70)}
 if(t.id==='g'){S.over.g=num(t.value)||0;$('#fn').innerHTML=foodN(S.over)}
 if(t.id.startsWith('o-'))(S.over.d??={})[t.id.slice(2)]=t.value;if(t.id==='mn')S.over.nm=t.value});
document.addEventListener('focusin',e=>{if(e.target.id==='g')e.target.select()});
document.addEventListener('change',e=>{const t=e.target,id=t.id;
 if(id==='hn'){S.hn=t.value;S.hs=null;t.blur();render()}
 if(id==='rf'&&t.files[0])t.files[0].text().then(x=>$('#rt').value=x);
 if(id==='cam'){const f=t.files[0];t.value='';if(f)scan(f)}
 if(['kcal','prot','fat','carb'].includes(id)){const v=num(t.value);if(v>0&&v<20000){Store.setProfile({[id]:Math.round(v)});$('#hint').textContent=hint()}}
 if(['age','len','wt','bf','steps','gymn','gymt','carm','run','pkg'].includes(id)){const v=num(t.value);Store.setProfile({[id]:v});$('#hint').textContent=hint()}
 if(['sex','dir','cari'].includes(id))Store.setProfile({[id]:id==='cari'?+t.value:t.value})});

// ---------- streckkod från foto ----------
let zx;const loadZX=()=>zx??=new Promise((ok,no)=>{const s=document.createElement('script');s.src='vendor/zxing-0.21.3.min.js';s.onload=ok;s.onerror=()=>{zx=null;no()};document.head.append(s)});
async function scan(file){
 toast('Läser streckkoden…');let code=null;
 try{await loadZX();const Z=ZXing,img=await new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src=URL.createObjectURL(file)});
  const h=new Map([[Z.DecodeHintType.TRY_HARDER,true],[Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.EAN_13,Z.BarcodeFormat.EAN_8,Z.BarcodeFormat.UPC_A]]]);
  const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true}),W=img.naturalWidth,H=img.naturalHeight;
  out:for(const crop of [1,.6,.35])for(const size of [1000,1600,600])for(const rot of [0,1]){
   const sw=W*crop,sh=H*crop,k=Math.min(1,size/Math.max(sw,sh)),w=Math.round(sw*k),hh=Math.round(sh*k);c.width=rot?hh:w;c.height=rot?w:hh;
   if(rot){x.translate(hh,0);x.rotate(Math.PI/2)}x.drawImage(img,(W-sw)/2,(H-sh)/2,sw,sh,0,0,w,hh);x.setTransform(1,0,0,1,0,0);
   try{const r=new Z.MultiFormatReader;r.setHints(h);code=r.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(c)))).getText();break out}catch{}
   await new Promise(r=>setTimeout(r))}
  URL.revokeObjectURL(img.src)}catch{return toast('Bilden gick inte att läsa. Sök på namnet i stället.')}
 if(!code)return toast('Hittade ingen streckkod. Fota närmare och rakt framifrån.');
 $('#toast').hidden=true;const f=byCode(code);
 f?full(f):open({t:'own',m:S.over?.m,d:{code},msg:'Varan finns inte i listan än. Skriv av näringsvärdena så känns streckkoden igen nästa gång.'})}

// ---------- start ----------
Store.onchange=()=>{if(S.tab==='mal'&&malDrawn&&!S.over)return;if(!S.over)render();else if(S.over.t==='search')results()};
Store.onerror=e=>toast(e?.code==='quota_exceeded'?'Lagringen är full':'Kunde inte nå dagboken. Senaste ändringen kanske inte sparades.');
const h=window.claude?.hot;h?.snapshot?.(()=>({S:{...S,over:null},stack}));
const boot=d=>{if(d?.S){S={...S,...d.S};stack=d.stack||[]}render();if(stack.length)show();Store.start().then(()=>setTimeout(()=>{if(!Store.loaded)$('.load')&&($('.load').textContent='Dagboken svarar inte än. Kontrollera uppkopplingen, sidan försöker igen av sig själv.')},10000));loadFoods()};
h?.ready?h.ready(boot):boot(h?.data);
window.tallrik={search,portions};
let last=today();document.addEventListener('visibilitychange',()=>{const t=today();if(!document.hidden&&t!==last){if(S.date===last)S.date=t;last=t;if(!S.over)render()}});
}
