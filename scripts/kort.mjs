// Receptkortens text ligger krypterad i data/kort.js, eftersom repot är publikt.
//   ANVANDARE=... LOSEN=... node scripts/kort.mjs las      skriver kort.json (finns i .gitignore)
//   ANVANDARE=... LOSEN=... node scripts/kort.mjs spara    krypterar kort.json igen
import fs from 'node:fs';import c from 'node:crypto';
const rot=new URL('../',import.meta.url),fil=new URL('data/kort.js',rot),klar=new URL('kort.json',rot),{ANVANDARE,LOSEN}=process.env;
if(!ANVANDARE||!LOSEN)throw Error('Ange ANVANDARE och LOSEN');
const nyckel=salt=>c.pbkdf2Sync(ANVANDARE.trim().toLowerCase()+':'+LOSEN.trim().normalize('NFC'),Buffer.from(salt,'hex'),250000,32,'sha256');
if(process.argv[2]=='las'){const K=JSON.parse(fs.readFileSync(fil,'utf8').replace(/^window\.KORT=|;\s*$/g,'')),d=Buffer.from(K.data,'base64'),x=c.createDecipheriv('aes-256-gcm',nyckel(K.salt),Buffer.from(K.iv,'hex'));
 x.setAuthTag(d.subarray(-16));fs.writeFileSync(klar,JSON.stringify(JSON.parse(Buffer.concat([x.update(d.subarray(0,-16)),x.final()])),null,1))}
else if(process.argv[2]=='spara'){const salt=c.randomBytes(16).toString('hex'),iv=c.randomBytes(12),x=c.createCipheriv('aes-256-gcm',nyckel(salt),iv);
 const d=Buffer.concat([x.update(JSON.stringify(JSON.parse(fs.readFileSync(klar,'utf8')))),x.final(),x.getAuthTag()]);
 fs.writeFileSync(fil,'window.KORT='+JSON.stringify({salt,iv:iv.toString('hex'),data:d.toString('base64')})+';\n')}
else throw Error('las eller spara');
