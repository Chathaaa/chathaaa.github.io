const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict');
const {createServer}=require('../preview.cjs');
(async()=>{
  const server=createServer();await new Promise(r=>server.listen(8882,'127.0.0.1',r));const browser=await chromium.launch();
  try{
    const page=await browser.newPage({viewport:{width:1440,height:1000},hasTouch:true}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.goto('http://127.0.0.1:8882/mathematics/#interactive-ruler');
    await page.evaluate(async()=>{
      const {rulerPoint,measurementTargets,mount}=await import('/mathematics/components/ruler.js');
      for(let rotation=-180;rotation<=180;rotation++){
        const s={x:600,y:450,rotation},a=rulerPoint(s,[-400,-40]),b=rulerPoint(s,[400,-40]),c=rulerPoint(s,[-320,-40]);
        if(Math.abs(Math.hypot(a[0]-b[0],a[1]-b[1])-800)>1e-8||Math.abs(Math.hypot(a[0]-c[0],a[1]-c[1])-80)>1e-8)throw Error('Ruler scale stretched');
      }
      const target=measurementTargets(6.5,3,400);if(target.length!==2600||target.perimeter!==7600)throw Error('Map scale');
      const hosts=[0,1].map(()=>{const h=document.createElement('div');document.body.append(h);return h;});
      const one=mount(hosts[0]),two=mount(hosts[1]);
      const slider=hosts[0].querySelector('[data-rotation]');slider.value=90;slider.dispatchEvent(new Event('input'));
      if(one.getState().rotation!==90||two.getState().rotation!==0||one.getState().y!==730)throw Error('Isolation or rotation pivot');
      const copy=one.getState();copy.x=0;if(one.getState().x!==600)throw Error('State copy');
      one.reset();if(one.getState().rotation!==0)throw Error('Reset');one.destroy();two.destroy();hosts.forEach(h=>h.remove());
    });
    const demo=page.locator('[data-widget=ruler]'),body=demo.locator('[data-ruler-part=body]'),handle=demo.locator('[data-ruler-part=rotate]');
    const point=async(x,y)=>{await demo.locator('svg').scrollIntoViewIfNeeded();return demo.locator('svg').evaluate((s,[x,y])=>{const p=new DOMPoint(x,y).matrixTransform(s.getScreenCTM());return [p.x,p.y];},[x,y]);};
    const from=await point(600,730),to=await point(600,450);
    await page.mouse.move(...from);await page.mouse.down();await page.mouse.move(...to,{steps:12});await page.mouse.up();
    assert.ok(Math.abs(Number(await demo.locator('[data-y]').inputValue())-450)<0.01);
    const h=await handle.boundingBox();await page.mouse.move(h.x+h.width/2,h.y+h.height/2);await page.mouse.down();await page.mouse.move(...await point(560,50),{steps:12});await page.mouse.up();
    assert.ok(Math.abs(Number(await demo.locator('[data-rotation]').inputValue())-90)<2,'Corner handle rotates');
    assert.equal(await demo.locator('[data-y]').inputValue(),'450','Rotation keeps center fixed');
    await demo.screenshot({path:'tests/ruler-rotated.png'});
    await demo.getByRole('button',{name:'Reset',exact:true}).click();
    await demo.getByRole('spinbutton',{name:'Length in feet'}).fill('100');await demo.getByRole('spinbutton',{name:'Perimeter in feet'}).fill('100');await demo.getByRole('button',{name:'Check estimates'}).click();assert.match(await demo.locator('.feedback').innerText(),/long side/);
    await demo.getByRole('spinbutton',{name:'Length in feet'}).fill('2600');await demo.getByRole('spinbutton',{name:'Perimeter in feet'}).fill('7600');await demo.getByRole('button',{name:'Check estimates'}).click();assert.match(await demo.locator('.feedback').innerText(),/Good estimates/);
    await demo.getByRole('spinbutton',{name:'Length in feet'}).fill('2678');await demo.getByRole('button',{name:'Check estimates'}).click();assert.match(await demo.locator('.feedback').innerText(),/Good estimates/);
    await demo.getByRole('spinbutton',{name:'Length in feet'}).fill('2679');await demo.getByRole('button',{name:'Check estimates'}).click();assert.doesNotMatch(await demo.locator('.feedback').innerText(),/Good estimates/);
    await demo.getByRole('button',{name:'Reset',exact:true}).click();
    await body.focus();await page.keyboard.press('ArrowLeft');assert.equal(await demo.locator('[data-x]').inputValue(),'592');
    await handle.focus();await page.keyboard.press('ArrowRight');assert.equal(await demo.locator('[data-rotation]').inputValue(),'1');
    await demo.getByRole('button',{name:'Reset',exact:true}).click();await demo.screenshot({path:'tests/ruler-desktop.png'});
    await page.setViewportSize({width:390,height:844});
    const t1=await point(600,730),t2=await point(660,650),cdp=await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:t1[0],y:t1[1]}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:t2[0],y:t2[1]}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.ok(Math.abs(Number(await demo.locator('[data-x]').inputValue())-660)<1,'Touch body drag');
    const turnStart=await point(260,690),turnEnd=await point(620,250);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:turnStart[0],y:turnStart[1]}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:turnEnd[0],y:turnEnd[1]}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.ok(Math.abs(Number(await demo.locator('[data-rotation]').inputValue())-90)<2,'Touch corner rotation');await cdp.detach();
    await demo.getByRole('button',{name:'Reset',exact:true}).click();await demo.screenshot({path:'tests/ruler-mobile.png'});
    assert.equal(await page.evaluate(()=>document.body.scrollWidth>innerWidth),false);assert.deepEqual(errors,[]);
    console.log('PASS: rigid scale at 361 angles, map measurements, body drag, center-pivot rotation, keyboard, touch, estimate tolerance, reset, isolation, cleanup, mobile layout, no browser errors.');
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1);});
