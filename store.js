// Lagring: artefaktens privata databas när den finns, annars telefonens IndexedDB (nycklar: profile, foods, d:<datum>).
const IDB={
 open(){return this.h??=new Promise((ok,no)=>{const r=indexedDB.open('tallrik',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})},
 async all(){const t=(await this.open()).transaction('kv').objectStore('kv'),k=t.getAllKeys(),v=t.getAll();
  return new Promise((ok,no)=>{t.transaction.oncomplete=()=>ok(Object.fromEntries(k.result.map((x,i)=>[x,v.result[i]])));t.transaction.onerror=()=>no(t.transaction.error)})},
 async put(o){const d=await this.open();return new Promise((ok,no)=>{const t=d.transaction('kv','readwrite');for(const k in o)t.objectStore('kv').put(o[k],k);t.oncomplete=ok;t.onerror=t.onabort=()=>no(t.error)})}
};
const Store={
 mode:'wait',days:{},foods:{},profile:null,loaded:false,onchange(){},onerror(){},
 async start(){
  let db=null,uid=null;
  try{if(window.claude?.use){db=await claude.use('db');uid=await (await claude.use('user'))?.id()}}catch{}
  if(!db||!uid){this.mode='local';
   try{const a=await IDB.all();
    for(const k in a)if(k.startsWith('d:'))this.days[k.slice(2)]=a[k];this.foods=a.foods||{};this.profile=a.profile||null;
    const old=localStorage.getItem('tallrik'); // tidigare version sparade här
    if(old&&!Object.keys(a).length){const o=JSON.parse(old);this.days=o.days||{};this.foods=o.foods||{};this.profile=o.profile||null;
     await IDB.put({foods:this.foods,profile:this.profile,...Object.fromEntries(Object.entries(this.days).map(([d,v])=>['d:'+d,v]))})}
    navigator.storage?.persist?.().catch(()=>{})}catch(e){setTimeout(()=>this.onerror(e))}
   this.loaded=true;this.onchange();return}
  this.mode='db';this.p=db.doc('data/users/'+uid+'/profile');
  this.dc=this.p.collection('days');this.fc=this.p.collection('foods');
  const got=new Set(),mark=k=>{got.add(k);if(got.size===3)this.loaded=true;this.onchange()};
  const err=e=>this.onerror(e);
  this.p.onSnapshot(s=>{this.profile=s.exists?s.data():null;mark('p')},err);
  this.dc.orderBy('date','desc').limit(120).onSnapshot(s=>{
   const old=this.days,next={};s.docs.forEach(d=>next[d.id]=d.data().entries||{});
   const last=s.docs.length===120?s.docs[119].id:'';
   for(const k in old)if(k<last&&!next[k])next[k]=old[k];
   this.days=next;mark('d')},err);
  this.fc.onSnapshot(s=>{this.foods={};s.docs.forEach(d=>this.foods[d.id]=d.data());mark('f')},err);
 },
 async loadDay(date){ // dagar äldre än de 120 senaste
  if(this.mode!=='db'||this.days[date])return;
  try{const s=await this.dc.doc(date).get();if(s.exists&&!this.days[date]){this.days[date]=s.data().entries||{};this.onchange()}}catch{}
 },
 q:Promise.resolve(),
 run(fn,local){ // en skrivning i taget
  if(this.mode==='local')return this.q=this.q.then(()=>IDB.put(local())).catch(e=>this.onerror(e));
  return this.q=this.q.then(async()=>{try{await fn()}catch(e){
   if(e?.code==='unavailable'){await new Promise(r=>setTimeout(r,800+Math.random()*800));try{return await fn()}catch(x){e=x}}
   this.onerror(e)}})},
 entries(date,patch){ // patch: {id: post | null}; null = borttagen
  this.days={...this.days,[date]:{...this.days[date],...patch}};this.onchange();
  return this.run(async()=>{const r=this.dc.doc(date),s=await r.get();
   s.exists?await r.update({date,entries:patch}):await r.set({date,entries:patch})},()=>({['d:'+date]:this.days[date]}))},
 food(id,f){this.foods={...this.foods,[id]:f};if(!f)delete this.foods[id];this.onchange();
  return this.run(()=>f?this.fc.doc(id).set(f):this.fc.doc(id).delete(),()=>({foods:this.foods}))},
 setProfile(patch){this.profile={...this.profile,...patch};this.onchange();
  return this.run(async()=>{const s=await this.p.get();s.exists?await this.p.update(patch):await this.p.set(patch)},()=>({profile:this.profile}))}
};
