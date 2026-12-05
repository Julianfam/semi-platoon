import puppeteer from 'puppeteer-core';
const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const urls=process.argv.slice(2);
for(const base of urls){ for(const lang of ['en','es']){
  const ctx=await b.createBrowserContext(); const p=await ctx.newPage(); await p.setViewport({width:1280,height:800});
  const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
  const sep=base.includes('?')?'&':'?';
  try{ await p.goto(base+sep+'lang='+lang+'&hub='+encodeURIComponent('https://tiny-worlds-sims.vercel.app/'),{waitUntil:'load',timeout:45000}); }catch(e){errs.push('goto '+e.message)}
  await new Promise(r=>setTimeout(r,5000));
  const r=await p.evaluate(()=>{const t=document.documentElement.textContent; const hb=document.getElementById('hubBack'); return {lang:document.documentElement.lang,title:document.title,tiny:(t.match(/Tiny Worlds/g)||[]).length,mm:(t.match(/Micro Mundos/g)||[]).length,microWorlds:(t.match(/Micro Worlds/g)||[]).length,back:hb?hb.textContent+' -> '+hb.href:null}});
  console.log(base,lang,JSON.stringify(r),errs.slice(0,3));
  await ctx.close();
}}
await b.close();
