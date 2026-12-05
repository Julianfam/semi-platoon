import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const errs=[];
for (const [w,h,tag] of [[1280,900,'desk'],[390,844,'mob']]) {
const ctx=await b.createBrowserContext(); const p=await ctx.newPage(); await p.setViewport({width:w,height:h,deviceScaleFactor:1});
p.on('console',m=>{if(m.type()==='error')errs.push(tag+': '+m.text())}); p.on('pageerror',e=>errs.push(e.message));
await p.goto(''+(process.env.HUB||'https://micro-mundos.vercel.app/')+'?lang=en&v='+Date.now(),{waitUntil:'load'}); await new Promise(r=>setTimeout(r,3000));
const info=await p.evaluate(()=>{
 const as=[...document.querySelectorAll('a[href]')].filter(a=>/semi-platoon|sistema-solar/.test(a.href));
 const imgs=[...document.querySelectorAll('img')].filter(i=>/semi|solar/.test(i.src)).map(i=>[i.src.split('/').pop(),i.naturalWidth]);
 const txt=document.body.innerText;
 return {links:[...new Set(as.map(a=>a.href))],imgs,hasSemi:txt.includes('Semi Platoon'),hasSolar:txt.includes('Solar System'),donate:/don|Donat|Support|Apoy/i.test(txt),sugg:/suggest|sugeren/i.test(txt)};
});
console.log(tag,JSON.stringify(info));
const el=await p.$$eval('a[href*="semi-platoon"]',a=>{a[0].scrollIntoView({block:'center'});return 1});
await new Promise(r=>setTimeout(r,1200)); await p.screenshot({path:`/workspace/hub_final_${tag}.png`});
if(tag==='desk'){ // ES toggle
 const ok=await p.$$eval('button',bs=>{const x=bs.find(b=>b.textContent.trim()==='ES');if(x){x.click();return 1}return 0});
 await new Promise(r=>setTimeout(r,800));
 console.log('ES',ok,await p.evaluate(()=>document.body.innerText.includes('Flotas de camiones autónomos')&&document.body.innerText.includes('Sistema Solar')));
}
}
console.log(errs); await b.close();
