{
const LAS={salt:'76c1adfc4c8e0ae153c520cb0e67234d',hash:'d531d70593e9e2774745ca8b29f1a5782c1591d5ca747645d30865c8a0916bcf'};
const {ravaror,extra,planer,recept}=window.DATA,P=window.Plan;
const $=(s,r=document)=>r.querySelector(s),R=Object.fromEntries(recept.map(r=>[r.id,r])),V=Object.fromEntries(ravaror.map(v=>[v.id,v]));
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
let minne={};
const las=(k,d)=>{try{const v=localStorage.getItem('matsedel.'+k);return v==null?(k in minne?minne[k]:d):JSON.parse(v)}catch{return k in minne?minne[k]:d}};
const spara=(k,v)=>{minne[k]=v;try{localStorage.setItem('matsedel.'+k,JSON.stringify(v))}catch{}};
const heltal=n=>Math.round(n).toLocaleString('sv-SE');
const idag=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const visaDatum=(s,o)=>new Date(P.tid(s)).toLocaleDateString('sv-SE',{timeZone:'UTC',...o});
const veckonr=s=>{const t=P.tid(s)+3*P.DAG,ar=new Date(t).getUTCFullYear();return 1+Math.floor((t-Date.UTC(ar,0,1))/(7*P.DAG))};
const KALLA={koket:'Köket',tasteline:'Tasteline',recepten:'Recepten.se'};
const HYLLA=[['gront','Frukt och grönt'],['brod','Bröd'],['kott','Kött och fågel'],['fisk','Fisk'],['mejeri','Mejeri och ägg'],['torr','Pasta, ris och gryn'],['konserv','Konserver'],['sas','Såser och smaksättare'],['notter','Nötter och torkat'],['fryst','Fryst'],['bas','Kolla hemma först']];

/* Inloggning */
// Korten är krypterade i data/kort.js och låses upp med samma inloggning
async function hash(namn,losen,salt=LAS.salt){
  const e=new TextEncoder(),k=await crypto.subtle.importKey('raw',e.encode(namn.trim().toLowerCase()+':'+losen.trim().normalize('NFC')),'PBKDF2',false,['deriveBits']);
  const b=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:250000,salt:Uint8Array.from(salt.match(/../g),x=>parseInt(x,16))},k,256);
  return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const inne=()=>las('inne','')===LAS.hash&&(!window.KORT||!!las('nyckel',''));
let kort={};
const hex=s=>Uint8Array.from(s.match(/../g),x=>parseInt(x,16)),b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt());
async function lasUpp(){if(!window.KORT||!inne())return;
  try{const k=await crypto.subtle.importKey('raw',hex(las('nyckel','')),'AES-GCM',false,['decrypt']);
    kort=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:hex(KORT.iv)},k,b64(KORT.data))))}
  catch{spara('nyckel','');visa()}}
function visa(){$('#login').hidden=inne();$('#app').hidden=!inne();if(inne())rita()}
$('#loginform').addEventListener('submit',async e=>{e.preventDefault();$('#fel').textContent='';
  const h=await hash($('#namn').value,$('#losen').value);
  if(h===LAS.hash){if(window.KORT)spara('nyckel',await hash($('#namn').value,$('#losen').value,KORT.salt));spara('inne',h);await lasUpp();$('#losen').value='';visa();scrollTo(0,0)}else $('#fel').textContent='Fel användarnamn eller lösenord.'});
$('#visa').addEventListener('change',e=>$('#losen').type=e.target.checked?'text':'password');
$('#ut').addEventListener('click',()=>{spara('inne','');spara('nyckel','');kort={};visa()});

/* Planer: de sparade från GitHub, annars räknas en fram här */
function plan(n){const s=P.start(n);let p=planer.find(p=>p.start==s)||las('plan.'+s,null);
  if(!p||p.dagar.some(d=>[...d.lunch,...d.middag].some(i=>!R[i]))){
    const f=n>0?planer.find(p=>p.start==P.start(n-1))||las('plan.'+P.start(n-1),null):null;
    p=P.planera(n,recept,ravaror,f?f.dagar.flatMap(d=>[...d.lunch,...d.middag]):[]);spara('plan.'+s,p)}
  return p}
const nu=Math.max(0,P.nummer(idag()));
const allaDagar=[nu,nu+1].flatMap(n=>{const p=plan(n);return p.dagar.map((d,i)=>({datum:P.iso(P.tid(p.start)+i*P.DAG),...d}))});
let vecka=Math.min(3,Math.max(0,Math.floor((P.tid(idag())-P.tid(allaDagar[0].datum))/(7*P.DAG))));
const bytt=d=>{const b=las('byt',{})[d.datum]||{},ut={...d};for(const m in b)if(b[m].every(i=>R[i]))ut[m]=b[m];return ut};
const dagar=()=>allaDagar.slice(vecka*7,vecka*7+7).map(bytt);
const valt=(datum,mal)=>(las('val',{})[datum]||{})[mal]??0; // 0, 1, 2 (rester från gårdagens middag) eller -1 (äter inte hemma)
const satt=(datum,mal,v)=>{const a=las('val',{});a[datum]={...a[datum],[mal]:v};spara('val',a)};
// Rätten som gäller för en måltid, eller null. Rester räknas en gång till, så att inköpen räcker till dubbel sats.
function galler(ds,i,mal){const v=valt(ds[i].datum,mal);if(v<0)return null;if(v==2)return i&&mal=='lunch'?galler(ds,i-1,'middag')||R[ds[i].lunch[0]]:R[ds[i].lunch[0]];return R[ds[i][mal][v]]}
const rester=(ds,i)=>i>0&&!!ds[i]&&valt(ds[i].datum,'lunch')==2&&!!galler(ds,i-1,'middag');
const portioner=()=>las('personer',4);

// Rubriken ligger på bilden överst, resten av sidan ritas under
let banner='';
const rubrik=(t,under='',mer='')=>{banner=`<h1>${t}${under?`<small>${under}</small>`:''}</h1>${mer}`};
const topp=(t,mer='')=>{const d=dagar();rubrik(t,`Vecka ${veckonr(d[0].datum)}, ${visaDatum(d[0].datum,{day:'numeric',month:'short'}).replace('.','')} till ${visaDatum(d[6].datum,{day:'numeric',month:'short'}).replace('.','')}`,`<div class="pilar"><button class="pil" data-v="-1" aria-label="Förra veckan" ${vecka?'':'disabled'}>‹</button><button class="pil" data-v="1" aria-label="Nästa vecka" ${vecka<3?'':'disabled'}>›</button></div>`);return mer};

function ratt(d,mal,i,dubbel){const r=R[d[mal][i]],w=valt(d.datum,mal),v=w==i||(w==2&&i==0);
  return`<div class="ratt${v?' vald':''}"><button class="valj" aria-pressed="${v}" data-d="${d.datum}" data-m="${mal}" data-i="${i}">${esc(r.namn)}<span>${r.kcal} kcal per person${r.min?`<br>${r.min} min`:''}</span></button><button class="lank" data-r="${esc(r.id)}"${dubbel&&v?' data-x="2"':''} aria-label="Visa ${esc(r.namn)}">Visa rätten</button></div>`}
function matsedel(){
  const ds=dagar();
  const till=`<a class="stor till" href="#inkop">Inköpslista vecka ${veckonr(ds[0].datum)}</a>`;
  const start=ds[0].datum,angra=forraVecka?.start==start;
  return topp('Matsedel')+`<div class="verktyg"><button class="lank" id="ny">Ny matsedel</button>${angra?'<button class="lank" id="nyangra">Ångra</button>':''}</div>`+(nyFraga?`<div class="fraga"><p>Byter alla rätter den här veckan.</p><button class="stor" data-ny="0.3">Blanda alla recept</button>${recept.some(r=>r.egen)?'<button class="stor" data-ny="9">Mest våra recept</button>':''}<button class="lank" id="nynej">Behåll</button></div>`:'')+ds.map((d,i)=>{
    const k=['lunch','middag'].reduce((a,m)=>a+(galler(ds,i,m)?.kcal||0),0),dubbel=rester(ds,i+1);
    return`<section class="dag${d.datum==idag()?' idag':''}"><h2>${visaDatum(d.datum,{weekday:'long',day:'numeric',month:'short'}).replace(/^./,c=>c.toUpperCase())}<span>${heltal(k)} kcal per person</span></h2>${[['lunch','Lunch'],['middag','Middag']].map(([m,t])=>{const o=valt(d.datum,m)<0,lunch=m=='lunch',re=lunch&&rester(ds,i),igar=i&&galler(ds,i-1,'middag'),kn=(attr,text)=>`<button class="lank" data-d="${d.datum}" data-m="${m}" ${attr}>${text}</button>`;
      return`<div class="mal${o?' over':''}"><div>${t}<span>${o?kn('data-i="0"','Ta med igen'):re?kn('data-i="0"','Laga nytt'):`${lunch&&igar?kn('data-i="2"','Rester'):''}${kn('data-byt="1"','Byt')}${kn('data-i="-1"','Hoppa över')}`}</span></div>${re?`<div class="rest">${esc(igar.namn)}<span>Rester från middagen, ${igar.kcal} kcal per person</span></div>`:`<div class="val" role="group" aria-label="${t}">${ratt(d,m,0,!lunch&&dubbel)}${ratt(d,m,1,!lunch&&dubbel)}</div>${!lunch&&dubbel?'<p class="dubbel">Laga dubbelt, det räcker till lunch i morgon.</p>':''}`}</div>`}).join('')}</section>`}).join('')+till}

/* Ny matsedel för veckan som visas: rätterna sparas som byten, och kan ångras */
let nyFraga=false,forraVecka=null;
function nyVecka(egen){const ds=dagar(),b=las('byt',{}),v=las('val',{}),andra=allaDagar.map(bytt).filter(d=>!ds.some(x=>x.datum==d.datum));
  forraVecka={start:ds[0].datum,byt:JSON.stringify(b),val:JSON.stringify(v)};
  const nu=[...andra,...ds].flatMap(d=>[...d.lunch,...d.middag]);
  const p=P.planera(P.nummer(ds[0].datum),recept,ravaror,nu,{egen,fro:1+Math.floor(Math.random()*1e6)});
  ds.forEach((d,i)=>{b[d.datum]={lunch:p.dagar[i].lunch,middag:p.dagar[i].middag};delete v[d.datum]});
  spara('byt',b);spara('val',v);nyFraga=false}

/* Inköp */
const ORT=['persilja','basilika','dill','koriander','mynta','timjan','rosmarin','graslok'];
const styck=v=>v.st>=40&&['gront','mejeri','brod'].includes(v.hylla)&&!['potatis','sotpotatis','selleri','vitkal','rodkal','spetskal','pumpa'].includes(v.id);
const mangd=(v,g)=>{const n=x=>x.toLocaleString('sv-SE');
  if(styck(v))return`${n(Math.max(.5,Math.round(g/v.st*2)/2))} st`;
  if(['mjolk','gradde','matgradde','cremefraiche','yoghurt'].includes(v.id))return`${n(Math.max(.5,Math.round(g/50)/2))} dl`;
  return g>=1000?`${n(Math.round(g/50)/20)} kg`:`${g<20?Math.ceil(g):Math.round(g/10)*10} g`};
const handla=(v,g,n)=>v.id=='buljong'?`${Math.ceil(g/500)} tärn`:ORT.includes(v.id)?`${n} ${n>1?'krukor':'kruka'}`:styck(v)?`${Math.ceil(g/v.st-.1)||1} st`:mangd(v,g)+(n>1&&v.hylla!='bas'&&v.id!='potatis'?`, ${n} förp`:'');
const pris=v=>las('pris',{})[v.id]??v.pris;
const osaker=v=>!v.ica&&las('pris',{})[v.id]==null;
function lista(){const s={};
  const ds=dagar();
  for(const i in ds)for(const m of['lunch','middag']){const r=galler(ds,+i,m);if(!r)continue;for(const i in r.ing)if(V[i]&&V[i].hylla!='ingen')s[i]=(s[i]||0)+r.ing[i]*portioner()}
  return Object.entries(s).map(([i,g])=>{const v=V[i],n=Math.max(1,Math.ceil(g/v.fp-.1));return{v,g,n,kr:n*pris(v)}}).sort((a,b)=>a.v.namn.localeCompare(b.v.namn,'sv'))}
let redigera=null;
function inkop(){
  const l=lista(),nyckel=dagar()[0].datum,klar=las('klar',{})[nyckel]||[],kop=l.filter(x=>x.v.hylla!='bas');
  const sum=kop.reduce((a,x)=>a+x.kr,0),kvar=kop.filter(x=>!klar.includes(x.v.id)).reduce((a,x)=>a+x.kr,0);
  const datum=ravaror.map(v=>v.ica||'').sort().pop();
  return topp('Inköp',`<div class="antal"><button class="pil" data-p="-1" aria-label="Färre personer" ${portioner()>1?'':'disabled'}>−</button><b>${portioner()} ${portioner()>1?'personer':'person'}</b><button class="pil" data-p="1" aria-label="Fler personer" ${portioner()<8?'':'disabled'}>+</button></div>`)+
  `<div class="summa"><strong>ca ${heltal(sum)} kr</strong><span>${kvar<sum?`${heltal(kvar)} kr kvar att handla`:'ICA Maxi Nacka'}</span></div><button class="lank" id="kopiera">Kopiera listan</button>`+
  HYLLA.map(([h,t])=>{const x=l.filter(y=>y.v.hylla==h);return x.length?`<section class="grupp"><h2>${t}</h2><ul>${x.map(({v,g,n,kr})=>{const k=klar.includes(v.id);
    return`<li class="vara${k?' klar':''}"><input type="checkbox" id="v-${v.id}" data-k="${v.id}" ${k?'checked':''}><label for="v-${v.id}">${esc(v.namn)}<small>${handla(v,g,n)}</small></label><span></span>${redigera==v.id?`<input class="pris" id="prisfalt" inputmode="decimal" aria-label="Pris för ${esc(v.namn)}, per förpackning" value="${pris(v)}">`:`<button class="pris" data-pris="${v.id}" aria-label="Ändra pris på ${esc(v.namn)}">${osaker(v)?'ca ':''}${heltal(kr)} kr</button>`}</li>`}).join('')}</ul></section>`:''}).join('')+
  `<p class="not">Hela förpackningar. Priser hos ICA Maxi Nacka ${visaDatum(datum,{day:'numeric',month:'long',year:'numeric'})}, ”ca” är uppskattat. Tryck på ett pris för att ändra. Det under Kolla hemma ingår inte i summan.</p>`}

/* Kalorier */
const MAT=[...extra.map(e=>({...e,dl:0})),...ravaror.filter(v=>v.kcal&&v.hylla!='ingen')];
const HITTA=Object.fromEntries([...MAT.map(m=>[m.namn.toLowerCase(),m]),...recept.map(r=>[r.namn.toLowerCase(),{namn:r.namn,portion:r.kcal}])]);
let rensad=null,fraga=false;
// dagens planerade måltider som inte redan är tillagda
function idagsRatter(){const n=allaDagar.findIndex(d=>d.datum==idag());if(n<0)return[];
  const v=Math.floor(n/7)*7,ds=allaDagar.slice(v,v+7).map(bytt),l=las('logg',[]).filter(x=>x.d==idag()).map(x=>x.namn);
  return[['lunch','lunch'],['middag','middag']].map(([m,t])=>[t,galler(ds,n-v,m)]).filter(([,r])=>r&&!l.includes(r.namn))}
// två andra rätter av samma sorter, som inte redan finns på matsedeln
function byt(datum,mal){const d=dagar().find(x=>x.datum==datum),visas=new Set(allaDagar.map(bytt).flatMap(x=>[...x.lunch,...x.middag])),a=las('byt',{}),sedda=las('sedda',[]);
  const nya=d[mal].map(id=>{const s=R[id].sort,alla=recept.filter(r=>r.sort==s&&!visas.has(r.id)&&P.passar(r,mal)),k=alla.filter(r=>!sedda.includes(r.id)),l=k.length?k:alla;
    if(!l.length)return id;const r=l[Math.floor(Math.random()*l.length)];visas.add(r.id);return r.id});
  a[datum]={...a[datum],[mal]:nya};spara('byt',a);spara('sedda',[...sedda,...d[mal]].slice(-60));satt(datum,mal,0)}
function kalorier(){const log=las('logg',[]),g={};log.forEach(x=>(g[x.d]=g[x.d]||[]).push(x));const s=log.reduce((a,x)=>a+x.kcal,0),n=Object.keys(g).length;
  rubrik('Kalorier');return`  <form class="rakna" id="rakna"><label class="bred" for="vad">Vad<input id="vad" type="search" enterkeyhint="done" autocomplete="off" autocorrect="off" required></label><div id="forslag" class="bred"></div>
  <label for="hur"><span id="hurnamn">Mängd</span><input id="hur" inputmode="decimal" autocomplete="off" value="100"></label><label class="enh" for="enhet" style="grid-column:2/4">Enhet<select id="enhet"><option value="g">gram</option><option value="st">st</option><option value="dl">dl</option><option value="kcal">kcal</option></select></label>
  <output class="ut" id="svar">0 kcal</output><button class="stor">Lägg till</button></form>
  ${idagsRatter().map(([t,r])=>`<button class="lank snabb" data-logg="${esc(r.id)}">Lägg till ${t}: ${esc(r.namn)}, ${r.kcal} kcal</button>`).join('')}
  <div class="summa"><strong>${heltal(s)} kcal</strong>${n>1?`<span>${heltal(s/n)} per dag</span>`:''}</div>
  ${log.length?(fraga?`<button class="lank" id="rensaja">Ja, rensa allt</button> &nbsp; <button class="lank" id="rensanej">Behåll</button>`:'<button class="lank" id="rensa">Rensa</button>'):rensad?'<button class="lank" id="angra">Ångra rensning</button>':''}
  ${Object.keys(g).sort().reverse().map(d=>`<section class="grupp"><h2>${d==idag()?'I dag':visaDatum(d,{weekday:'long',day:'numeric',month:'short'}).replace(/^./,c=>c.toUpperCase())}<span>${heltal(g[d].reduce((a,x)=>a+x.kcal,0))} kcal</span></h2><ul>${g[d].slice().reverse().map(x=>`<li class="rad"><span>${esc(x.namn)}<small>${esc(x.m)}</small></span><span>${heltal(x.kcal)}</span><button data-bort="${x.id}" aria-label="Ta bort ${esc(x.namn)}">×</button></li>`).join('')}</ul></section>`).join('')}`}
const tal=s=>{const n=parseFloat(String(s).replace(/\s/g,'').replace(',','.'));return n>0?n:0};
function rakna(){const m=HITTA[$('#vad').value.trim().toLowerCase()],e=$('#enhet').value,n=tal($('#hur').value);
  if(e=='kcal')return{m,kcal:n,text:''};if(!m)return null;
  if(m.portion)return{m,kcal:n*m.portion,text:`${n.toLocaleString('sv-SE')} port`};
  const g=e=='g'?n:e=='st'?n*(m.st||0):n*(m.dl||100);return g||!n?{m,kcal:g*m.kcal/100,text:`${n.toLocaleString('sv-SE')} ${e}`}:null}
function nyttVal(){const m=HITTA[$('#vad').value.trim().toLowerCase()],e=$('#enhet'),st=e.querySelector('[value=st]');
  st.textContent=m?.portion?'portion':'st';
  if(m?.portion){e.value='st';$('#hur').value='1'}else if(m&&e.value=='kcal'){e.value='g';$('#hur').value='100'}
  forslag(m);svar()}
function forslag(m){const q=$('#vad').value.trim().toLowerCase(),l=q&&!m?Object.keys(HITTA).filter(n=>n.includes(q)).sort((a,b)=>!a.startsWith(q)-!b.startsWith(q)||a.length-b.length).slice(0,5):[];
  $('#forslag').innerHTML=l.map(n=>`<button type="button" data-vad="${esc(HITTA[n].namn)}">${esc(HITTA[n].namn)}</button>`).join('')}
const svar=()=>{const r=rakna(),v=$('#vad').value.trim();$('#svar').textContent=r?`${heltal(r.kcal)} kcal`:v&&!HITTA[v.toLowerCase()]&&!$('#forslag').innerHTML?'Okänd, välj kcal':'0 kcal'};
function logga(namn,kcal,m){const l=las('logg',[]);l.push({id:Date.now().toString(36)+l.length,d:idag(),namn,kcal:Math.round(kcal),m});spara('logg',l);rensad=null}

/* Rätt */
// Receptkortet ordagrant. '#' är en rubrik, '-' börjar en ny grupp
const kortet=k=>`<h3>Ingredienser för 4 personer</h3><ul class="kortlista">${k.ing.map(x=>x[0]=='#'?`<li class="rub">${esc(x.slice(1))}</li>`:x[0]=='-'?`<li class="ny">${esc(x.slice(1))}</li>`:`<li>${esc(x)}</li>`).join('')}</ul><h3>Gör så här</h3><ol class="steg">${k.gor.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>${k.tips?`<p class="tips"><b>Tips</b> ${esc(k.tips)}</p>`:''}`;
function oppna(id,x=1){const r=R[id],p=portioner()*x,d=$('#ruta');
  const rader=Object.entries(r.ing).filter(([i])=>V[i]&&V[i].hylla!='ingen').map(([i,g])=>({v:V[i],g,k:g*V[i].kcal/100})).sort((a,b)=>b.k-a.k);
  const k=kort[id],tabell=`<table><thead><tr><th>${x>1?`${p} portioner, med rester`:`För ${p} ${p>1?'personer':'person'}`}</th><th></th><th>kcal per person</th></tr></thead><tbody>${rader.map(x=>`<tr><td>${esc(x.v.namn)}</td><td>${mangd(x.v,x.g*p)}</td><td>${heltal(x.k)}</td></tr>`).join('')}</tbody></table>`;
  d.innerHTML=`<button class="stang" aria-label="Stäng">×</button><h2 id="rutnamn">${esc(r.namn)}</h2><p>${r.kcal} kcal per person${r.min?`, ${r.min} min`:''}</p>
  ${k?kortet(k)+`<details${p!=4?' open':''}><summary>Mängder och kalorier</summary>${tabell}</details>`:tabell+(r.gor?`<h3>Gör så här</h3><p class="gor">${esc(r.gor)}</p>`:'')}<div class="knappar">${/^https?:/.test(r.url)?`<a class="stor" href="${esc(r.url)}" target="_blank" rel="noopener">Recept hos ${esc(KALLA[r.kalla]||new URL(r.url).hostname.replace('www.',''))}</a>`:''}<button class="lank" id="at">Lägg till i Kalorier</button></div>
  <form class="lagg"><label for="nar">Lägg på matsedeln<select id="nar">${allaDagar.filter(d=>d.datum>=idag()).flatMap(d=>[['lunch','lunch'],['middag','middag']].map(([m,t])=>`<option value="${d.datum} ${m}">${visaDatum(d.datum,{weekday:'short',day:'numeric',month:'short'})}, ${t}</option>`)).join('')}</select></label><button class="stor">Lägg in</button></form>`;
  $('.lagg',d).onsubmit=e=>{e.preventDefault();const[datum,m]=$('#nar',d).value.split(' '),dag=bytt(allaDagar.find(x=>x.datum==datum)),a=las('byt',{}),v=valt(datum,m),kvar=dag[m].filter(i=>i!=id);
    a[datum]={...a[datum],[m]:[id,v==1&&kvar.length>1?kvar[1]:kvar[0]]};spara('byt',a);satt(datum,m,0);const k=$('.lagg button',d);k.textContent='Inlagd';k.disabled=true;$('#nar',d).onchange=()=>{k.textContent='Lägg in';k.disabled=false};rita()};
  $('#at',d).onclick=e=>{logga(r.namn,r.kcal,'1 port');e.target.textContent='Tillagd';e.target.disabled=true;if(sida()=='kalorier')rita()};
  $('.stang',d).onclick=()=>d.close();d.showModal();d.scrollTop=0}
$('#ruta').addEventListener('click',e=>{if(e.target.id=='ruta')e.target.close()});

/* Recept */
const SORT=[['','Alla'],...(recept.some(r=>r.egen)?[['egna','Våra recept']]:[]),['vego','Vego'],['fisk','Fisk'],['kyckling','Kyckling'],['fläsk','Fläsk'],['nöt','Nöt och vilt']];
let sok='',visaSort='';
const receptrader=()=>{const q=sok.trim().toLowerCase(),l=recept.filter(r=>(!visaSort||(visaSort=='egna'?r.egen:r.sort==visaSort))&&(!q||r.namn.toLowerCase().includes(q)||Object.keys(r.ing).some(i=>V[i]?.namn.toLowerCase().includes(q)))).sort((a,b)=>(b.egen||0)-(a.egen||0)||a.namn.localeCompare(b.namn,'sv'));
  return l.length?l.map(r=>`<li><button data-r="${esc(r.id)}"><b>${esc(r.namn)}</b><span>${r.egen?'Vårt recept, ':''}${r.kcal} kcal per person${r.min?`, ${r.min} min`:''}</span></button></li>`).join(''):'<li class="not">Inga recept hittades. Prova ett annat ord.</li>'};
const receptsida=()=>{rubrik('Recept',`${recept.length} rätter`);return`<input id="sok" type="search" enterkeyhint="search" autocomplete="off" placeholder="Sök rätt eller råvara" aria-label="Sök recept" value="${esc(sok)}"><div class="chips" role="group" aria-label="Visa">${SORT.map(([s,t])=>`<button data-sort="${s}" aria-pressed="${s==visaSort}">${t}</button>`).join('')}</div><ul id="receptlista">${receptrader()}</ul>`};

/* Sidor */
const sida=()=>({'#inkop':'inkop','#kalorier':'kalorier','#recept':'recept'})[location.hash]||'matsedel';
function rita(){const s=sida();$('#vy').innerHTML={matsedel,inkop,kalorier,recept:receptsida}[s]();$('#banner').dataset.sida=s;$('#banner div').innerHTML=banner;
  document.querySelectorAll('nav a').forEach(a=>a.hash=='#'+s?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  const f=$('#prisfalt');if(f){f.focus();f.select()}}
addEventListener('hashchange',()=>{if(inne()){redigera=null;fraga=false;nyFraga=false;rita();scrollTo(0,0)}});
// rita om och behåll fokus på samma knapp
const om=el=>{const q=['d','m','i','byt','k','v','p'].filter(k=>k in el.dataset).map(k=>`[data-${k}="${el.dataset[k]}"]`).join('');rita();if(q)$('#app '+q)?.focus({preventScroll:true})};
$('#app').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset;
  if(a.r)return oppna(a.r,+a.x||1);
  if(b.id=='ny'){nyFraga=!nyFraga;return rita()}
  if(b.id=='nynej'){nyFraga=false;return rita()}
  if(b.id=='nyangra'){spara('byt',JSON.parse(forraVecka.byt));spara('val',JSON.parse(forraVecka.val));forraVecka=null;return rita()}
  if(a.ny){nyVecka(+a.ny);return rita()}
  if('sort'in a){visaSort=a.sort;document.querySelectorAll('.chips button').forEach(x=>x.setAttribute('aria-pressed',x==b));$('#receptlista').innerHTML=receptrader();return}
  if(a.vad){$('#vad').value=a.vad;nyttVal();$('#hur').focus();$('#hur').select();return}
  if(a.byt){byt(a.d,a.m);return om(b)}
  if(a.logg){const r=R[a.logg];logga(r.namn,r.kcal,'1 port');return rita()}
  if(a.v){vecka+=+a.v;nyFraga=false;return om(b)}
  if(a.p){spara('personer',Math.min(8,Math.max(1,portioner()+ +a.p)));return om(b)}
  if(a.m){satt(a.d,a.m,+a.i);return om(b)}
  if(a.pris){redigera=a.pris;return rita()}
  if(a.bort){spara('logg',las('logg',[]).filter(x=>x.id!=a.bort));return rita()}
  if(b.id=='rensa'){fraga=true;rita();$('#rensaja').focus()}
  if(b.id=='rensanej'){fraga=false;rita()}
  if(b.id=='rensaja'){rensad=las('logg',[]);spara('logg',[]);fraga=false;rita()}
  if(b.id=='angra'){spara('logg',rensad);rensad=null;rita()}
  if(b.id=='kopiera'){const klar=las('klar',{})[dagar()[0].datum]||[];
    const t=HYLLA.map(([h,n])=>[n,lista().filter(x=>x.v.hylla==h&&!klar.includes(x.v.id))]).filter(x=>x[1].length).map(([n,x])=>n+'\n'+x.map(y=>`${y.v.namn} ${handla(y.v,y.g,y.n)}`).join('\n')).join('\n\n');
    const p=navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject();p.then(()=>b.textContent='Kopierad',()=>b.textContent='Det gick inte att kopiera')}});
$('#vy').addEventListener('change',e=>{const t=e.target;
  if(t.dataset.k){const a=las('klar',{}),n=dagar()[0].datum,l=new Set(a[n]||[]);t.checked?l.add(t.dataset.k):l.delete(t.dataset.k);a[n]=[...l];spara('klar',a);om(t)}
  if(t.id=='prisfalt'){const n=tal(t.value),a=las('pris',{});if(n)a[redigera]=n;else delete a[redigera];spara('pris',a)}
  if(t.id=='enhet')svar()});
$('#vy').addEventListener('focusout',e=>{if(e.target.id=='prisfalt')setTimeout(()=>{if(redigera){redigera=null;rita()}},120)});
$('#vy').addEventListener('keydown',e=>{if(e.target.id=='prisfalt'&&e.key=='Enter')e.target.blur()});
$('#vy').addEventListener('input',e=>{if(e.target.id=='vad')nyttVal();if(e.target.id=='sok'){sok=e.target.value;$('#receptlista').innerHTML=receptrader()}if(e.target.id=='hur')svar()});
$('#vy').addEventListener('submit',e=>{e.preventDefault();const r=rakna(),v=$('#vad').value.trim();if(!r||!r.kcal){svar();return}
  logga(r.m?.namn||v,r.kcal,r.text);rita();$('#vad').focus()});
visa();lasUpp();
if('serviceWorker'in navigator&&location.hostname.endsWith('.github.io'))navigator.serviceWorker.register('sw.js').catch(()=>{});
}
