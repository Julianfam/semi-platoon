import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const W=ms=>new Promise(r=>setTimeout(r,ms));
for (const [lang,file] of [['en','names_en.png'],['es','names_es.png']]) {
  const ctx=await b.createBrowserContext(); const p=await ctx.newPage(); await p.setViewport({width:1280,height:800});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.goto('https://tiny-worlds-sims.vercel.app/?lang='+lang,{waitUntil:'load'}); await W(3500);
  const r=await p.evaluate(()=>({h1:document.querySelector('#bName').textContent,title:document.title,donate:(document.querySelector('#donateTitle')||{}).textContent,suggest:(document.querySelector('#suggestTitle')||{}).textContent,semi:[...document.querySelectorAll('a[href*="semi-platoon"]')].map(a=>a.href)[0]}));
  console.log(lang,JSON.stringify(r),errs);
  await p.screenshot({path:'/workspace/hub/capturas/'+file});
  await ctx.close();
}
// solar ES via button
const ctx=await b.createBrowserContext(); const p=await ctx.newPage(); await p.setViewport({width:1280,height:800});
await p.goto('https://sistema-solar-two-livid.vercel.app/',{waitUntil:'load'}); await W(4000);
await p.$$eval('button',bs=>{const x=bs.find(b=>b.textContent.trim()==='ES');x&&x.click()}); await W(1000);
console.log('solar ES',await p.evaluate(()=>[document.title,document.body.innerText.slice(0,60)]));
await b.close();
