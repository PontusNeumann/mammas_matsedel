// Tolkar ingredienser och räknar kalorier per portion.
const W='[\\p{L}\\d-]';
const conv=s=>s.replace(/\\w/g,W).replace(/\\b/g,`(?!${W})`);
export const kompilera=ravaror=>ravaror.map(r=>({...r,re:new RegExp(`(?<!${W})(?:${conv(r.re)})`,'iu')}));
const FRAC={'½':.5,'¼':.25,'¾':.75,'⅓':1/3,'⅔':2/3,'⅛':.125};
const UNIT={kg:['g',1000],g:['g',1],gram:['g',1],hg:['g',100],l:['dl',10],liter:['dl',10],dl:['dl',1],cl:['dl',.1],ml:['dl',.01],msk:['dl',.15],matsked:['dl',.15],matskedar:['dl',.15],tsk:['dl',.05],tesked:['dl',.05],teskedar:['dl',.05],krm:['dl',.01],nypa:['dl',.01],nypor:['dl',.01],
 förp:['fp',1],förpackning:['fp',1],förpackningar:['fp',1],paket:['fp',1],pkt:['fp',1],burk:['fp',1],burkar:['fp',1],påse:['fp',1],påsar:['fp',1],kruka:['fp',.6],krukor:['fp',.6],ask:['fp',1],askar:['fp',1],knippe:['g',20],knippa:['g',20],knippor:['g',20],kvist:['g',2],kvistar:['g',2],näve:['g',15],nävar:['g',15],cm:['g',6],klyfta:['st',1],klyftor:['st',1],st:['st',1],stycken:['st',1],stora:['st',1.2],stor:['st',1.2],små:['st',.7],liten:['st',.7],huvud:['hv',1],huvuden:['hv',1],skiva:['g',30],skivor:['g',30],port:['port',1],portion:['port',1],portioner:['port',1]};
const PORTG={ris:70,gnocchi:125,pasta:85,potatis:200,brod:50,nudlar:65,bulgur:60,couscous:60,quinoa:60,sallad:40,tortilla:80,pitabrod:60,farskpotatis:200,ost:10,parmesan:8,cremefraiche:20,yoghurt:25,avokado:35,tomat:40,gurka:30,lime:15,citron:15,smor:5,olivolja:4,rapsolja:4,broccoli:80,morot:40};
export function tal(s){s=s.replace(/(\d)\s*([½¼¾⅓⅔⅛])/g,(m,a,b)=>+a+FRAC[b]).replace(/[½¼¾⅓⅔⅛]/g,m=>FRAC[m]);
 let m=s.match(/^(\d+)\s+(\d+)\/(\d+)/);if(m)return[+m[1]+m[2]/m[3],s.slice(m[0].length)];
 m=s.match(/^(\d+)\/(\d+)/);if(m)return[m[1]/m[2],s.slice(m[0].length)];
 m=s.match(/^(\d+(?:[.,]\d+)?)\s*(?:[-–]|till)\s*(\d+(?:[.,]\d+)?)/);const f=x=>+x.replace(',','.');
 if(m)return[(f(m[1])+f(m[2]))/2,s.slice(m[0].length)];
 m=s.match(/^\d+(?:[.,]\d+)?/);return m?[f(m[0]),s.slice(m[0].length)]:[null,s]}
export function tolkaRad(rad,rv){
 let s=String(rad).toLowerCase().normalize('NFC').replace(/&nbsp;|\s+/g,' ').trim().replace(/^(ca|cirka|ev|eventuellt)\.? /,'');
 const vikt=s.match(/(?:à|á|a|\()\s*(?:ca |totalt |motsvarar )*(\d+(?:[.,]\d+)?)\s*(kg|g)\b/);
 let [n,rest]=tal(s);rest=rest.trim();
 let u=null;const mu=rest.match(/^(\p{L}+)\.?(?:\s|$)/u);
 if(n!=null&&mu&&UNIT[mu[1]]){u=UNIT[mu[1]];rest=rest.slice(mu[0].length).trim()}
 const namn=rest.replace(/\([^)]*\)/g,' ').split(/,| eller | t ex | till (?!serv)| att /)[0].replace(/\s+/g,' ').trim();
 let best=null,len=0;
 for(const r of rv){const m=namn.match(r.re);if(m&&m[0].trim().length>len){best=r;len=m[0].trim().length}}
 if(!best)return{namn,n,okand:n!=null&&!(u&&u[0]=='dl'&&u[1]<=.05)};
 let g=null;
 if(n!=null){const[k,f]=u||['st',1];
  if(vikt&&(k=='fp'||k=='st'))g=n*+vikt[1].replace(',','.')*(vikt[2]=='kg'?1000:1);
  else if(k=='g')g=n*f;else if(k=='dl')g=n*f*(best.dl||60);else if(k=='fp')g=n*f*(best.fp||100);
  else if(k=='hv')g=n*(best.id=='vitlok'?40:best.st||200);else if(k=='port')g=n*(PORTG[best.id]||50);
  else g=n*f*(best.st||(best.hylla=='bas'?10:best.fp||0));}
 // ben och skal äts inte
 if(g!=null&&best.id=='kycklinglar'&&!/fil/.test(namn))g*=.65;
 if(g!=null&&best.id=='rakor'&&/med skal|oskalad/.test(s))g*=.4;
 return{id:best.id,hylla:best.hylla,g,n}}
export function portioner(y){const m=String(Array.isArray(y)?y.join(' '):y??'').match(/(\d+)(?:\s*[-–]\s*(\d+))?/);const p=m?(m[2]?(+m[1]+ +m[2])/2:+m[1]):null;return p>=1&&p<=12?p:null}
export function minuter(t){const m=String(t??'').match(/PT(?:(\d+)H)?(?:(\d+)M)?/);if(!m)return null;return(+m[1]||0)*60+(+m[2]||0)||null}
export function rensaTitel(s){return String(s).replace(/&amp;/g,'&').replace(/&#\d+;/g,"'").replace(/\s*[|].*$/,'').trim()}
// Vad för sorts rätt är det?
export function sort(ids){const h=(...x)=>x.some(i=>ids.has(i));
 if(h('lax','roktlax','torsk','rakor','tonfisk','spatta','tonfiskfile','musslor'))return'fisk';if(h('kycklingfile','kycklinglar','kycklingfars'))return'kyckling';
 if(h('flaskfile','kotlett','karre','flaskfars','skinka','pulledpork','korv'))return'fläsk';if(h('notfars','lovbiff','ryggbiff','grytbit','lammfars','viltfars','hjortskav','kottbullar','bresaola'))return'nöt';if(h('bacon'))return'fläsk';return'vego'}
const NEJ=/korv|chorizo|salami|salsiccia|isterband|vildsvin|lamm|älg|ren(skav|stek)|anka|vilt|kalv(?!fond)|hjort|falukorv|prinskorv|'nduja|kaviar|hummer|krabb|mussl|bläckfisk|ostron(?!s)|lever/i;
// egen=true: familjens egna recept, där gallras inget bort
export function bygg(r,rv,egen){
 const fel=x=>({fel:x});
 const galla=!egen;
 const p=portioner(r.yield);if(!p)return fel('portioner');
 if(galla&&(p<3||p>4))return fel('portioner');
 const min=minuter(r.time);if(galla&&min&&min>75)return fel('tid');
 const titel=rensaTitel(r.name);
 if(galla&&NEJ.test(titel+' '+r.ing?.join(' ')))return fel('uteslutet');
 if(galla&&/^(sås|dipp|dressing|marinad)|dessert|frukost|tårta|kaka|bröd$|tillbehör|dressing$|sås$|dipp$|röra$|snacks|förrätt|jul(?!ien)|nyår|påsk|canap|smoothie|juice|topping$|spett/i.test(titel+' '))return fel('typ');
 const sum={};let okand=[];
 for(const rad of r.ing||[]){const t=tolkaRad(rad,rv);if(t.okand){okand.push(t.namn);continue}if(!t.id||t.hylla=='ingen')continue;
  let g=t.g;if(g==null){g=(PORTG[t.id]??(t.hylla=='bas'?4:t.hylla=='gront'?8:null));if(g==null)continue;g*=p}
  sum[t.id]=(sum[t.id]||0)+g/p}
 if(okand.length)return fel('okänd: '+okand.join(' / '));
 const by=Object.fromEntries(rv.map(x=>[x.id,x]));
 // stekfett och friterolja: räkna högst två matskedar per portion
 for(const o of['rapsolja','olivolja'])if(sum[o]>25)sum[o]=25;
 for(const k in sum){sum[k]=Math.round(sum[k]*10)/10;if(!sum[k])delete sum[k]}
 const ids=new Set(Object.keys(sum));
 if(galla){
 if((sum.gradde||0)>15||(sum.matgradde||0)+(sum.gradde||0)>40||(sum.cremefraiche||0)>60)return fel('grädde');
 if((sum.bacon||0)>30||(sum.socker||0)>15||(sum.smor||0)>25)return fel('tungt');
 if(ids.size<5)return fel('för få');
 }
 const kcal=egen&&r.kcal?+r.kcal:Math.round(Object.entries(sum).reduce((a,[k,g])=>a+g*by[k].kcal/100,0));
 if(galla&&(kcal<280||kcal>850))return fel('kcal '+kcal);
 const s=sort(ids);
 const prot=['lax','roktlax','torsk','rakor','tonfisk','kycklingfile','kycklinglar','kycklingfars','flaskfile','kotlett','karre','flaskfars','skinka','notfars','lovbiff','ryggbiff','grytbit'].reduce((a,k)=>a+(sum[k]||0),0);
 if(galla&&s!='vego'&&(prot<50||prot>260))return fel('protein '+prot);
 // Korv och mycket grädde: finns under Recept men väljs inte till matsedeln
 const tung=(sum.korv||0)>20||(sum.gradde||0)>25||(sum.matgradde||0)>65;
 return{...(tung?{tung:1}:{}),namn:titel,url:r.url,kalla:r.site,port:p,min,sort:s,kcal,ing:sum}}
