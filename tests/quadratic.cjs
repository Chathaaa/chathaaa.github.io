const {chromium} = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const assert = require('node:assert/strict');
const {createServer} = require('../preview.cjs');
(async () => {
  const server = createServer(); await new Promise(r => server.listen(8880, '127.0.0.1', r));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport:{width:1440,height:1000},hasTouch:true});
    const errors=[]; page.on('pageerror', e=>errors.push(e.message)); page.on('console', m=>{if(m.type()==='error')errors.push(m.text());});
    await page.goto('http://127.0.0.1:8880/mathematics/#quadratic-functions');
    await page.evaluate(async()=>{
      const {arcInterval,valueAt,validateState,equation,mount}=await import('/mathematics/components/quadratic.js');
      const base={a:-0.25,h:2,k:4,left:-2,right:6,baseline:0};
      const ok=(v,m)=>{if(!v)throw Error(m);};
      ok(JSON.stringify(arcInterval(base))==='[-2,6]', 'Arch endpoints');
      ok(valueAt(base,-2)===0 && valueAt(base,6)===0 && valueAt(base,2)===4,'Arch dimensions');
      ok(arcInterval({...base,baseline:5})===null,'No intersection');
      ok(JSON.stringify(arcInterval({...base,baseline:4}))==='[2,2]','Tangent');
      ok(arcInterval({...base,a:0})===null,'Flat case');
      ok(arcInterval({...base,left:7,right:9})===null,'Disjoint vertical boundaries');
      ok(JSON.stringify(arcInterval({...base,a:0.25,k:-4}))==='[-2,6]','Upward case');
      ok(equation({a:1,h:-2,k:-3})==='y = (x + 2)² − 3','Equation signs');
      for(let i=0;i<1000;i++) {
        const a=(i%2?1:-1)*(1+i%8)/8,h=(i%11)-5,k=(i%13)-6;
        const s={a,h,k};
        ok(valueAt(s,h)===k,'Vertex invariant');
        ok(Math.abs(valueAt(s,h+2)-valueAt(s,h-2))<1e-10,'Symmetry');
      }
      for(const bad of [{...base,a:NaN},{...base,left:6},{...base,right:-5}]){
        let rejected=false;try{validateState(bad);}catch{rejected=true;}ok(rejected,'Invalid state');
      }
      const count=Object.keys(JXG.boards).length;
      const hosts=[0,1].map(()=>{const h=document.createElement('div'); h.style.width='900px';document.body.append(h);return h;});
      const instances=hosts.map(h=>mount(h));
      const input=hosts[0].querySelector('[aria-label="Opening a"]');input.value='-1';input.dispatchEvent(new Event('change'));
      ok(instances[0].getState().a===-1 && instances[1].getState().a===0.25,'Instance isolation');
      const copy=instances[0].getState();copy.a=99;ok(instances[0].getState().a===-1,'State copy');
      instances.forEach(i=>i.destroy());hosts.forEach(h=>h.remove());ok(Object.keys(JXG.boards).length===count,'Cleanup');
    });
    const demo=page.locator('[data-widget=quadratic]');
    async function coords(name,target){
      await demo.locator('.quadratic-board').scrollIntoViewIfNeeded();
      return demo.locator('.quadratic-board').evaluate((el,{name,target})=>{
        const b=Object.values(JXG.boards).find(b=>b.containerObj===el),p=b.objectsList.find(p=>p.elType==='point'&&p.name===name);
        const r=el.getBoundingClientRect(),to=new JXG.Coords(JXG.COORDS_BY_USER,target,b).scrCoords;
        return {from:[r.x+p.coords.scrCoords[1],r.y+p.coords.scrCoords[2]],to:[r.x+to[1],r.y+to[2]]};
      },{name,target});
    }
    async function move(name, target) {
      const p=await coords(name,target); await page.mouse.move(...p.from); await page.mouse.down(); await page.mouse.move(...p.to,{steps:12}); await page.mouse.up();
    }
    await move('S',[-4,4]);
    assert.match(await demo.getByRole('button',{name:/^S:/}).getAttribute('aria-label'), /S: \(-4, 4\)/);
    await move('V',[1,1]);
    assert.match(await demo.getByRole('button',{name:/^S:/}).getAttribute('aria-label'), /S: \(-4, 4\)/);
    assert.match(await demo.locator('.quadratic-equation').innerText(), /0.12/);
    await move('S',[1,3]);
    assert.match(await demo.locator('.quadratic-equation').innerText(), /No unique parabola/);
    await demo.getByRole('button',{name:'Check graph'}).click();
    assert.match(await demo.locator('.feedback').innerText(), /horizontally/);
    await move('S',[-3,3]);
    assert.match(await demo.locator('.quadratic-equation').innerText(), /0.125/);
    await demo.getByRole('button',{name:'Reset',exact:true}).click();
    for(const [name,target] of [['V',[2,4]],['S',[4,3]],['L',[-2,0]],['R',[6,0]],['B',[0,0]]]){
      const p=await coords(name,target); await page.mouse.move(...p.from);await page.mouse.down();await page.mouse.move(...p.to,{steps:12});await page.mouse.up();
    }
    await demo.getByRole('button',{name:'Check graph'}).click();
    assert.match(await demo.locator('.feedback').innerText(),/^Yes/);
    assert.equal(await demo.locator('.quadratic-equation').innerText(),'y = -0.25(x − 2)² + 4');
    await demo.screenshot({path:'tests/quadratic-desktop.png'});
    await demo.locator('summary').click();
    const a=demo.getByRole('spinbutton',{name:'Opening a',exact:true});
    await a.fill('0');await a.press('Tab');
    assert.match(await demo.locator('.quadratic-equation').innerText(),/a line/);
    await demo.getByRole('button',{name:'Check graph'}).click();assert.match(await demo.locator('.feedback').innerText(),/This is a line/);
    await a.fill('-0.25');await a.press('Tab');
    const baseline=demo.getByRole('spinbutton',{name:'Horizontal boundary y'});
    await baseline.fill('4');await baseline.press('Tab');assert.match(await demo.locator('.quadratic-description').innerText(),/just one point/);
    await baseline.fill('5');await baseline.press('Tab');assert.match(await demo.locator('.quadratic-description').innerText(),/no arc/);
    await demo.getByRole('spinbutton',{name:'Left boundary x'}).fill('8');await demo.getByRole('spinbutton',{name:'Left boundary x'}).press('Tab');
    assert.match(await demo.locator('.feedback').innerText(),/boundaries/);
    await demo.getByRole('button',{name:'Reset',exact:true}).click();assert.equal(await a.inputValue(),'0.25');
    await demo.locator('summary').click();
    const vertex=demo.getByRole('button',{name:/^V:/});await vertex.focus();await page.keyboard.press('ArrowRight');
    assert.match(await demo.locator('.quadratic-equation').innerText(),/x − 0.25/);
    await demo.getByRole('button',{name:'Reset',exact:true}).click();
    for(const width of [390,768,1440]){
      await page.setViewportSize({width,height:900});await demo.locator('.quadratic-board').scrollIntoViewIfNeeded();await page.waitForTimeout(100);
      assert.equal(await page.evaluate(()=>document.body.scrollWidth>innerWidth),false);
      assert.ok(await demo.locator('.quadratic-board').evaluate(el=>{const b=Object.values(JXG.boards).find(b=>b.containerObj===el);return Math.abs(b.unitX-b.unitY)<1e-6;}));
      if(width===390)await demo.screenshot({path:'tests/quadratic-mobile.png'});
    }
    await page.setViewportSize({width:390,height:844});
    const touch=await page.context().newCDPSession(page),p=await coords('V',[1,2]);
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:p.from[0],y:p.from[1]}]});
    await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:p.to[0],y:p.to[1]}]});
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.match(await demo.locator('.quadratic-equation').innerText(),/x − 1/);await touch.detach();
    assert.deepEqual(errors,[]);
    console.log('PASS: quadratic geometry, clipping edge cases, all five mouse handles, equation, answer checking, keyboard, touch, reset, independent instances, cleanup, responsive equal scales, no console errors.');
  } finally {await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1);});
