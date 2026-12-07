const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict');
const {createServer}=require('../preview.cjs');
(async()=>{
 const server=createServer();await new Promise(r=>server.listen(8883,'127.0.0.1',r));const browser=await chromium.launch();
 try{
  const page=await browser.newPage({viewport:{width:1280,height:1000},hasTouch:true}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.goto('http://127.0.0.1:8883/mathematics/');
  const demo=page.locator('[data-widget=ten-frame]'),cells=demo.locator('.ten-frame button');
  assert.equal(await cells.count(),20);assert.equal(await demo.locator('[aria-pressed=true]').count(),0);
  for(let i=0;i<20;i++){await cells.nth(i).click();assert.equal(await cells.nth(i).getAttribute('aria-pressed'),'true');await cells.nth(i).click();assert.equal(await cells.nth(i).getAttribute('aria-pressed'),'false');}
  for(const i of [0,1,2,3,4,5,6,10,11,12,13,14,15,16])await cells.nth(i).click();
  await demo.getByRole('button',{name:'Check answer'}).click();assert.match(await demo.locator('.feedback').innerText(),/Rearrange/);
  await demo.getByRole('button',{name:'Reset',exact:true}).click();
  for(let i=0;i<14;i++)await cells.nth(i).click();
  await demo.getByRole('button',{name:'Check answer'}).click();assert.match(await demo.locator('.feedback').innerText(),/^Exactly/);
  await demo.screenshot({path:'tests/ten-frame-desktop.png'});
  await demo.getByRole('button',{name:'Reset',exact:true}).click();
  await cells.first().focus();await page.keyboard.press('Space');assert.equal(await cells.first().getAttribute('aria-pressed'),'true');
  await page.keyboard.press('ArrowDown');assert.ok(await cells.nth(5).evaluate(n=>n===document.activeElement));
  await page.keyboard.press('ArrowDown');assert.ok(await cells.nth(10).evaluate(n=>n===document.activeElement));
  await page.keyboard.press('Enter');assert.equal(await cells.nth(10).getAttribute('aria-pressed'),'true');
  await page.evaluate(async()=>{
   const {mount,checkComposition}=await import('/mathematics/components/ten-frame.js');
   for(let target=10;target<=20;target++)for(let top=0;top<=10;top++)for(let bottom=0;bottom<=10;bottom++){
    const values=Array.from({length:20},(_,i)=>Number(i<10?i<top:i-10<bottom));
    if(checkComposition(values,target).correct!==(top===10&&bottom===target-10))throw Error('Composition validation');
   }
   const hosts=[0,1].map(()=>{const h=document.createElement('div');document.body.append(h);return h;});let saved;
   const a=mount(hosts[0],{onChange:v=>saved=v}),b=mount(hosts[1],{disabled:true});
   const values=Array.from({length:20},(_,i)=>Number(i<14));a.restoreInput(values);values[0]=0;saved[1]=0;
   if(!a.check()||b.getState().selected.some(Boolean))throw Error('State isolation/copies');
   for(const bad of [[],Array(20).fill(2),Array(21).fill(0)]){let rejected=false;try{a.restoreInput(bad);}catch{rejected=true;}if(!rejected||!a.check())throw Error('Invalid restore');}
   if(!hosts[1].querySelector('button').disabled)throw Error('Disabled interaction');
   a.reset();if(a.getState().selected.some(Boolean))throw Error('Reset');a.destroy();b.destroy();if(hosts.some(h=>h.children.length))throw Error('Cleanup');hosts.forEach(h=>h.remove());
  });
  await page.setViewportSize({width:390,height:844});await demo.getByRole('button',{name:'Reset',exact:true}).click();await cells.last().tap();assert.equal(await cells.last().getAttribute('aria-pressed'),'true');
  await demo.screenshot({path:'tests/ten-frame-mobile.png'});assert.equal(await page.evaluate(()=>document.body.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);
  console.log('PASS: 20 independent cells, composition vs total, 1331 count/target combinations, reset, keyboard, touch, restoration, disabled instances, state copies, cleanup, mobile, no console errors.');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1);});
