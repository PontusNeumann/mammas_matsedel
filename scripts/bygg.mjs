// Slår ihop receptbanken, egna recept och planerna till data/data.js som sidan läser.
import fs from 'node:fs';import'../planera.js';import{kompilera,bygg,sort}from'./tolka.mjs';
const rot=new URL('../',import.meta.url);const las=(f,d)=>fs.existsSync(new URL(f,rot))?JSON.parse(fs.readFileSync(new URL(f,rot))):d;
const ravaror=las('data/ravaror.json');const rv=kompilera(ravaror);
export function egna(){const ut=[],mapp=new URL('recept-egna/',rot);
 for(const f of fs.readdirSync(mapp).filter(f=>f.endsWith('.txt')&&!f.startsWith('_'))){
  const t=fs.readFileSync(new URL(encodeURIComponent(f),mapp),'utf8').normalize('NFC').replace(/\r/g,'');
  const falt=n=>(t.match(new RegExp('^'+n+':[ \\t]*(.+)$','im'))||[])[1]?.trim();
  const ing=(t.split(/^ingredienser:?\s*$/im)[1]||'').split(/^gör så här:?\s*$/im)[0].split('\n').map(s=>s.replace(/^[-*•]\s*/,'').trim()).filter(Boolean);
  const gor=(t.split(/^gör så här:?\s*$/im)[1]||'').trim();
  const b=bygg({name:falt('namn')||f.slice(0,-4),yield:falt('portioner')||'4',time:falt('minuter')?`PT${falt('minuter')}M`:null,ing,kcal:falt('kcal'),url:falt('länk')||'',site:'egen'},rv,true);
  if(b.fel){console.warn(`recept-egna/${f}: ${b.fel}`);if(process.env.GITHUB_ACTIONS)console.log(`::warning file=recept-egna/${f}::${b.fel}`);continue}
  const s=falt('sort')?.toLowerCase();ut.push({id:'egen-'+f.slice(0,-4).toLowerCase().replace(/\s+/g,'-'),...b,...(s?{sort:s}:{}),egen:1,...(gor?{gor}:{})})}
 return ut}
export function skriv(idag=new Date().toISOString().slice(0,10)){
 const recept=[...las('data/recept.json',[]),...egna()];const planer=las('data/planer.json',[]);const P=globalThis.Plan;
 const finns=new Set(recept.map(r=>r.id));
 const n0=Math.max(0,P.nummer(idag));
 for(const n of[n0,n0+1]){if(planer.some(p=>p.start==P.start(n)))continue;
  const nyligen=planer.filter(p=>P.nummer(p.start)>=n-3).flatMap(p=>p.dagar.flatMap(d=>[...d.lunch,...d.middag]));
  planer.push(P.planera(n,recept,ravaror,nyligen));console.log('ny plan',P.start(n))}
 const kvar=planer.filter(p=>P.nummer(p.start)>=n0-4&&p.dagar.every(d=>[...d.lunch,...d.middag].every(i=>finns.has(i))));
 fs.writeFileSync(new URL('data/planer.json',rot),JSON.stringify(kvar,null,1)+'\n');
 const rav=ravaror.map(({re,...r})=>r);
 fs.writeFileSync(new URL('data/data.js',rot),`window.DATA=${JSON.stringify({ravaror:rav,extra:las('data/extra.json',[]),planer:kvar,recept}).replace(/</g,'\\u003c').replace(/(\{"id":)/g,'\n$1')};\n`);
 console.log(recept.length,'recept,',kvar.length,'planer')}
if(process.argv[1]&&import.meta.url.endsWith(process.argv[1].split('/').pop()))skriv();
