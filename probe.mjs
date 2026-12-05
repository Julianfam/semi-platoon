import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
for(const base of process.argv.slice(2)){ for(const lang of ['en','es']){
  const ctx=await b.createBrowserContext(); const p=await ctx.newPage(); await p.setViewport({width:1280,height:800});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message.slice(0,100)));
  const sep=base.includes('?')?'&':'?';
  try{await p.goto(base+sep+'lang='+lang,{waitUntil:'load',timeout:45000});}catch(e){errs.push('goto')}
  await new Promise(r=>setTimeout(r,4500));
  const r=await p.evaluate(()=>{const m=n=>{const e=document.querySelector(`meta[property="${n}"],meta[name="${n}"]`);return e&&e.content};
    const hs=[...document.querySelectorAll('h1,h2,.brand,.title,#title,header b,header strong')].filter(e=>e.offsetParent).map(e=>e.innerText.trim().replace(/\s+/g,' ').slice(0,50)).filter(Boolean).slice(0,4);
    return {lang:document.documentElement.lang,title:document.title,og:m('og:title'),apple:m('apple-mobile-web-app-title'),hs}});
  console.log(base.replace('https://','').slice(0,34).padEnd(34),lang,JSON.stringify(r),errs.slice(0,1).join(''));
  await ctx.close();
}}
await b.close();
