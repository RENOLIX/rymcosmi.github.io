const fs=require('fs'),path=require('path');const dir=process.argv[2];const handles=process.argv.slice(3);
const W=ms=>new Promise(r=>setTimeout(r,ms));
const get=async(u)=>{for(let t=0;t<4;t++){const r=await fetch(u,{headers:{'User-Agent':'Mozilla/5.0'}});const s=await r.text();try{return JSON.parse(s)}catch(e){await W(4000*(t+1))}}return null};
(async()=>{const f=path.join(dir,'membership.json');const out=fs.existsSync(f)?JSON.parse(fs.readFileSync(f)):{};
for(const h of handles){if(out[h])continue;let page=1,list=[];for(;;){const j=await get(`https://dionbyhiba.com/collections/${h}/products.json?limit=250&page=${page}`);if(!j||!j.products||!j.products.length)break;list=list.concat(j.products.map(p=>p.handle));if(j.products.length<250)break;page++;await W(400);}out[h]=list;fs.writeFileSync(f,JSON.stringify(out));process.stdout.write(h+':'+list.length+' ');await W(300);}})();
