const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict');
const {createServer}=require('../preview.cjs');
(async()=>{
  const server=createServer();await new Promise(r=>server.listen(8881,'127.0.0.1',r));
  const browser=await chromium.launch();
  try{
    const page=await browser.newPage({viewport:{width:1440,height:1000},hasTouch:true});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.goto('http://127.0.0.1:8881/mathematics/#selectable-regions');
    const cells=await page.evaluate(async()=>{
      const {createRegions,membership}=await import('/mathematics/components/regions-geometry.js');
      const model=createRegions();
      const inside=(p,poly)=>poly.every((a,i)=>{const b=poly[(i+1)%poly.length];return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])>=-1e-9;});
      for(let i=0;i<12000;i++){
        const p=[((i*73)%1501)/100+0.00013,((i*197)%1201)/100+0.00017];
        const mask=membership(p,model.constraints), hits=model.cells.filter(c=>inside(p,c.polygon));
        if(hits.length!==(mask?1:0)||hits.some(c=>c.mask!==mask))throw Error('Incorrect partition or overlap');
      }
      if(model.cells.length!==6)throw Error('Expected six original regions');
      const degenerate=createRegions([[1,1,6],[1,1,6],[1,1,6]]);
      if(degenerate.cells.length!==1||degenerate.cells[0].mask!==7)throw Error('Coincident boundaries');
      const nested=createRegions([[1,1,3],[1,1,6],[1,1,9]]);
      if(nested.cells.length!==3)throw Error('Nested constraints');
      return model.cells;
    });
    const demo=page.locator('[data-widget=regions]');
    async function screen(xy){
      await demo.locator('.regions-board').scrollIntoViewIfNeeded();
      return demo.locator('.regions-board').evaluate((el,xy)=>{
        const board=Object.values(JXG.boards).find(b=>b.containerObj===el),box=el.getBoundingClientRect();
        const p=new JXG.Coords(JXG.COORDS_BY_USER,xy,board).scrCoords;return [box.x+p[1],box.y+p[2]];
      },xy);
    }
    for(let i=0;i<cells.length;i++){
      await page.mouse.click(...await screen(cells[i].center));
      assert.equal(await demo.getByRole('button',{name:`Region ${i+1}`,exact:true,includeHidden:true}).getAttribute('aria-pressed'),'true');
    }
    await demo.getByRole('button',{name:'Check regions'}).click();assert.match(await demo.locator('.feedback').innerText(),/Not quite/);
    await demo.getByRole('button',{name:'Clear selection'}).click();
    await page.mouse.click(...await screen([1,9]));
    assert.match(await demo.locator('.region-readout').innerText(),/^0 areas/,'Boundary clicks do not choose a side');
    await page.mouse.click(...await screen([10,10]));
    assert.match(await demo.locator('.region-readout').innerText(),/^0 areas/,'Outside union is not selectable');
    for(const cell of cells.filter(c=>[3,5,6].includes(c.mask)))await page.mouse.click(...await screen(cell.center));
    await demo.getByRole('button',{name:'Check regions'}).click();assert.match(await demo.locator('.feedback').innerText(),/^Yes/);
    await demo.screenshot({path:'tests/regions-desktop.png'});
    const view=()=>demo.locator('.regions-board').evaluate(el=>Object.values(JXG.boards).find(b=>b.containerObj===el).getBoundingBox());
    const initialView=await view();
    await page.mouse.move(...await screen([5,5]));await page.keyboard.down('Shift');await page.mouse.wheel(0,-180);await page.keyboard.up('Shift');await page.waitForTimeout(100);
    assert.notDeepEqual(await view(),initialView,'Shift wheel zooms');
    await demo.getByRole('button',{name:'Reset Window'}).click();
    await demo.getByRole('button',{name:'Zoom in',exact:true}).click();assert.notDeepEqual(await view(),initialView);
    await demo.getByRole('button',{name:'Reset Window',exact:true}).click();assert.ok((await view()).every((v,i)=>Math.abs(v-initialView[i])<1e-9));
    assert.match(await demo.locator('.region-readout').innerText(),/^3 areas/);
    const from=await screen([8,8]);await page.keyboard.down('Shift');await page.mouse.move(...from);await page.mouse.down();await page.mouse.move(from[0]+30,from[1]+20,{steps:8});await page.mouse.up();await page.keyboard.up('Shift');
    assert.notDeepEqual(await view(),initialView,'Shift drag must pan');assert.match(await demo.locator('.region-readout').innerText(),/^3 areas/);
    await demo.getByRole('button',{name:'Reset Window'}).click();
    await demo.getByRole('button',{name:'Clear selection'}).click();await demo.locator('summary').click();
    const first=demo.getByRole('button',{name:'Region 1',exact:true});await first.focus();await page.keyboard.press('Space');assert.equal(await first.getAttribute('aria-pressed'),'true');await page.keyboard.press('Enter');assert.equal(await first.getAttribute('aria-pressed'),'false');
    await demo.locator('summary').click();
    await page.evaluate(async()=>{
      const {mount}=await import('/mathematics/components/regions.js');
      const count=Object.keys(JXG.boards).length;
      const hosts=[0,1].map(()=>{const h=document.createElement('div');h.style.width='900px';document.body.append(h);return h;});
      let saved;const one=mount(hosts[0],{onChange:v=>saved=v}),two=mount(hosts[1],{disabled:true});
      one.restoreInput([3,5,6]);saved.push(1);
      if(!one.check()||two.getState().selected.length||one.getState().selected.length!==3)throw Error('Isolation/callback');
      let rejected=false;try{one.restoreInput([0]);}catch{rejected=true;}if(!rejected||!one.check())throw Error('Restore validation');
      one.reset();if(one.getState().selected.length)throw Error('Reset');
      one.destroy();two.destroy();hosts.forEach(h=>h.remove());if(Object.keys(JXG.boards).length!==count)throw Error('Cleanup');
    });
    await page.setViewportSize({width:390,height:844});await page.waitForTimeout(150);
    await demo.getByRole('button',{name:'Reset Window'}).click();
    const tap=await screen(cells[0].center);await page.touchscreen.tap(...tap);
    assert.match(await demo.locator('.region-readout').innerText(),/^1 area/);
    await demo.screenshot({path:'tests/regions-mobile.png'});
    const cdp=await page.context().newCDPSession(page),p1=await screen([2,3]),p2=await screen([4,3]);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:p1[0],y:p1[1]},{id:2,x:p2[0],y:p2[1]}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,x:p1[0]-15,y:p1[1]+10},{id:2,x:p2[0]+15,y:p2[1]+10}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.match(await demo.locator('.region-readout').innerText(),/^1 area/,'Two-finger gesture must not toggle selection');await cdp.detach();
    assert.equal(await page.evaluate(()=>document.body.scrollWidth>innerWidth),false);
    assert.deepEqual(errors,[]);
    console.log('PASS: 12000 partition samples, coincident/nested lines, six mouse regions, answer validation, keyboard, touch, pan/zoom, reset window preserves selection, state restore, isolation/cleanup, mobile layout, no console errors.');
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exit(1);});
