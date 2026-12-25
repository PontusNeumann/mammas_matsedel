// Väljer rätter för två veckor. Samma kod körs i webbläsaren och i GitHub-jobbet.
(function(g){
const DAG=864e5, ANKARE=Date.UTC(2026,11,28);
const iso=t=>new Date(t).toISOString().slice(0,10);
const tid=s=>Date.parse(s+'T00:00:00Z');
const nummer=s=>Math.floor((tid(s)-ANKARE)/(14*DAG));
const start=n=>iso(ANKARE+n*14*DAG);
const slump=s=>()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// Två olika sorters rätt per måltid, måndag till söndag
const LUNCH=[['vego','fisk'],['kyckling','vego'],['fisk','vego'],['vego','nöt'],['kyckling','vego'],['fisk','kyckling'],['vego','fläsk']];
const MIDDAG=[['fisk','vego'],['kyckling','fläsk'],['nöt','fisk'],['vego','kyckling'],['fläsk','fisk'],['kyckling','nöt'],['fisk','kyckling']];
const latt=r=>/soppa|sallad|wok|rulle|wrap|macka|nudel|nudlar|pasta|zucchini|omelett|taco/i.test(r.namn);
const BAS=['pasta','lasagne','gnocchi','ris','arborio','potatis','sotpotatis','nudlar','bulgur','couscous','quinoa','tortilla','kikartor','svartabonor','rodalinser'];
const grund=r=>BAS.filter(b=>(r.ing[b]||0)>=30);
const passar=(r,mal)=>!r.tung&&(mal=='lunch'?r.kcal<=620&&(!r.min||r.min<=40):r.kcal>=400&&!/rulle|macka/i.test(r.namn));
const sommar=r=>/grill|sommar/i.test(r.namn);
function planera(n,recept,ravaror,nyligen,{egen=.3,fro=0}={}){
  const rnd=slump(n*7919+17+fro),bas=new Set(ravaror.filter(x=>x.hylla=='bas'||x.hylla=='ingen').map(x=>x.id));
  const anvand=new Set(),forra=new Set(nyligen||[]),dagar=[];
  let korg=new Set(),dagens={};
  const manad=new Date(tid(start(n))).getUTCMonth(),vinter=manad>9||manad<3;
  const valj=(sort,mal,annan)=>{
    const ok=r=>r.sort==sort&&!anvand.has(r.id)&&passar(r,mal);
    let k=recept.filter(r=>ok(r)&&!forra.has(r.id));
    if(k.length<2)k=recept.filter(ok);
    if(!k.length)k=recept.filter(r=>r.sort==sort&&!r.tung&&r.id!=annan);
    // föredra egna recept, lätta luncher och varor som redan finns i korgen, undvik samma bas två gånger på en dag
    const poang=r=>{const f=Object.keys(r.ing).filter(i=>!bas.has(i));return f.filter(i=>korg.has(i)).length/f.length+(r.egen?egen:0)+(mal=='lunch'&&latt(r)?.5:0)-grund(r).reduce((a,b)=>a+(dagens[b]||0),0)*.7-(vinter&&sommar(r)?.6:0)+rnd()*.9};
    const b=k.map(r=>[poang(r),r]).sort((a,b)=>b[0]-a[0])[0][1];
    anvand.add(b.id);for(const x of grund(b))dagens[x]=(dagens[x]||0)+1;return b};
  for(let d=0;d<14;d++){
    if(d==7)korg=new Set();
    const rad={};dagens={};
    for(const[mal,m]of[['lunch',LUNCH],['middag',MIDDAG]]){
      let[a,b]=m[d%7];if(d>6)[a,b]=[b,a];
      const r1=valj(a,mal),r2=valj(b,mal,r1.id);
      for(const i in r1.ing)korg.add(i);
      rad[mal]=[r1.id,r2.id]}
    dagar.push(rad)}
  return{start:start(n),dagar}}
g.Plan={planera,passar,nummer,start,iso,tid,DAG};
})(typeof window!='undefined'?window:globalThis);
