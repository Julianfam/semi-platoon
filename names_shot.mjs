import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
for (const lang of ['en','es']) {
  const ctx=await b.createBrowserContext(); const p=await ctx.newPage(); await p.setViewport({width:1280,height:900});
  await p.goto('https://tiny-worlds-sims.vercel.app/?lang='+lang+'&v='+Date.now(),{waitUntil:'load'}); await new Promise(r=>setTimeout(r,2500));
  await p.evaluate(async()=>{for(let y=0;y<document.body.scrollHeight;y+=600){scrollTo(0,y);await new Promise(r=>setTimeout(r,150))}scrollTo(0,0)}); await new Promise(r=>setTimeout(r,1500));
  const r=await p.evaluate(()=>({h1:document.querySelector('#bName').textContent,title:document.title,cards:[...document.querySelectorAll('.body h3')].map(h=>h.textContent.trim())}));
  console.log(lang,JSON.stringify(r));
  await p.screenshot({path:`/workspace/hub/capturas/names_${lang}.png`,fullPage:true});
  await ctx.close();
}
await b.close();
