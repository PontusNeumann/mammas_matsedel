// Hämtar nya recept när nästa tvåveckorsperiod saknar plan. Läser bara sidor som sajternas robots.txt tillåter.
// Sparar rättens namn, länk och ingredienser, aldrig instruktionerna.
import fs from 'node:fs';import'../planera.js';import{kompilera,bygg}from'./tolka.mjs';import{skriv}from'./bygg.mjs';
const rot=new URL('../',import.meta.url);const las=f=>JSON.parse(fs.readFileSync(new URL(f,rot)));
const P=globalThis.Plan,idag=new Date().toISOString().slice(0,10);
const nasta=P.start(Math.max(0,P.nummer(idag))+1);
if(!process.argv.includes('--nu')&&las('data/planer.json').some(p=>p.start==nasta)){console.log('Plan finns för',nasta);skriv(idag);process.exit(0)}
const UA='MatplanMamma/1.0 (privat matschema, få sidor varannan vecka)';
const hamta=async u=>{const r=await fetch(u,{headers:{'user-agent':UA},signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error(r.status+' '+u);return r.text()};
const loc=x=>[...x.matchAll(/<loc>([^<]+)/g)].map(m=>m[1].replace(/&amp;/g,'&'));
const JA=/kyckling|lax|torsk|sej|fisk|rak|fars|biff|flask|kotlett|karre|lins|kikart|bon|halloumi|tofu|soppa|sallad|pasta|wok|curry|chili|gryta|aubergine|spenat|taco|nudl|risotto|feta|svamp|zucchini|broccoli/;
const NEJ=/tart|kak|brod|glass|dessert|dressing|jul|korv|gradd|choklad|muffin|bulle|sylt|marinad|tillbehor|dipp|sas(\.html)?$|snacks|lamm|vilt|hummer|ostron|chorizo|bacon|pannkak|scones|grot|vaffl|cocktail|meny|tips|artik/;
const sitt=u=>u.replace(/\/$/,'').split('/').pop();
const passar=u=>JA.test(sitt(u))&&!NEJ.test(sitt(u));
const kallor=[
 ['koket',70,async()=>loc(await hamta('https://www.koket.se/sitemap.xml')).filter(u=>u.split('/').length==4&&sitt(u).split('-').length>2)],
 ['tasteline',40,async()=>{const s=loc(await hamta('https://www.tasteline.com/wp-sitemap.xml')).filter(u=>/posts-recipe-\d/.test(u));return loc(await hamta(s[Math.floor(Math.random()*s.length)]))}],
 ['recepten',15,async()=>loc(await hamta('https://www.recepten.se/sitemap/sitemap-recipe.xml'))]];
const hitta=o=>{if(!o||typeof o!='object')return null;if(!Array.isArray(o)&&[].concat(o['@type']).includes('Recipe'))return o;for(const v of Object.values(o)){const r=hitta(v);if(r)return r}return null};
const recept=las('data/recept.json'),url=new Set(recept.map(r=>r.url)),id=new Set(recept.map(r=>r.id)),namn=new Set(recept.map(r=>r.namn.toLowerCase()));
const rv=kompilera(las('data/ravaror.json'));let nya=0;
for(const[site,antal,lista]of kallor){try{
  const u=(await lista()).filter(x=>passar(x)&&!url.has(x)).sort(()=>Math.random()-.5).slice(0,antal);
  for(const x of u){try{
    const h=await hamta(x);let r;
    for(const m of h.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/g)){try{r=hitta(JSON.parse(m[1].replace(/[\u0000-\u001f]/g,' ')))}catch{}if(r)break}
    if(r){const b=bygg({name:r.name,yield:r.recipeYield,time:r.totalTime,ing:r.recipeIngredient,url:x,site},rv);
     const k=parseInt(r.nutrition?.calories),i=sitt(x).replace('.html','').slice(0,60);
     if(!b.fel&&b.namn.length<=66&&!id.has(i)&&!namn.has(b.namn.toLowerCase())&&!(k&&(b.kcal/k<.7||b.kcal/k>1.35))){recept.push({id:i,...b});id.add(i);namn.add(b.namn.toLowerCase());nya++;console.log('+',b.sort,b.kcal,b.namn)}}
   }catch(e){console.warn(String(e.message||e))}
   await new Promise(s=>setTimeout(s,1000))}
 }catch(e){console.warn(site,String(e.message||e))}}
fs.writeFileSync(new URL('data/recept.json',rot),'[\n'+recept.map(r=>JSON.stringify(r)).join(',\n')+'\n]\n');
console.log(nya,'nya recept');skriv(idag);
