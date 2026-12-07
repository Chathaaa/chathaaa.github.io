const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const assert = require('node:assert/strict');
const { createServer } = require('../preview.cjs');
(async () => {
  const server = createServer();
  await new Promise(r => server.listen(8884, '127.0.0.1', r));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 1000 }, hasTouch: true });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://127.0.0.1:8884/mathematics/');
    const demo = page.locator('[data-widget=protractor]');
    const board = demo.locator('.protractor-board');
    const value = key => demo.locator(`[data-${key}]`).inputValue().then(Number);
    const set = (key, v) => demo.locator(`[data-${key}]`).fill(String(v));
    const reset = () => demo.getByRole('button', { name: 'Reset', exact: true }).click();
    async function coords(points) {
      await board.scrollIntoViewIfNeeded();
      return board.evaluate((el, points) => {
        const b = Object.values(JXG.boards).find(b => b.containerObj === el);
        const rect = el.getBoundingClientRect();
        return points.map(p => {
          const s = new JXG.Coords(JXG.COORDS_BY_USER, p, b).scrCoords;
          return { x: rect.x + s[1], y: rect.y + s[2] };
        });
      }, points);
    }
    const answers = demo.getByRole('spinbutton');
    const scale = demo.locator('[data-protractor-scale] > g');
    const originalScale = await scale.innerHTML();
    for (const rotation of [-180, -90, 0, 45, 90, 180]) {
      await set('rotation', rotation);
      assert.equal(await scale.innerHTML(), originalScale, 'Tick and label geometry stays unchanged');
      const geometry = await scale.evaluate(g => {
        const m = g.getScreenCTM();
        const origin = new DOMPoint(0, 0).matrixTransform(m);
        const end = new DOMPoint(400, 0).matrixTransform(m);
        const el = g.closest('.protractor-board');
        const b = Object.values(JXG.boards).find(b => b.containerObj === el);
        const rect = el.getBoundingClientRect();
        const center = b.objectsList.find(o => o.elType === 'point' && o.visProp.face === '+');
        const handle = b.objectsList.find(o => o.elType === 'point' && o.visProp.size === 7);
        return [Math.hypot(origin.x - rect.x - center.coords.scrCoords[1], origin.y - rect.y - center.coords.scrCoords[2]),
          Math.hypot(end.x - rect.x - handle.coords.scrCoords[1], end.y - rect.y - handle.coords.scrCoords[2])];
      });
      assert.ok(geometry.every(distance => distance < 2), `SVG and controls align: ${geometry}`);
    }
    await demo.screenshot({ path: 'tests/protractor-rotated.png' });
    await reset();
    assert.equal(await answers.count(), 4);
    for (const [i, n] of [90, 135, 61, 74].entries()) await answers.nth(i).fill(String(n));
    await demo.getByRole('button', { name: 'Check measurement' }).click();
    assert.match(await demo.locator('.feedback').innerText(), /Good measurements/);
    await answers.nth(2).fill('64');
    await demo.getByRole('button', { name: 'Check measurement' }).click();
    assert.match(await demo.locator('.feedback').innerText(), /Recheck angle C\./);
    await answers.nth(2).fill('63');
    await demo.getByRole('button', { name: 'Check measurement' }).click();
    assert.match(await demo.locator('.feedback').innerText(), /Good measurements/);
    await reset();
    let [a, b] = await coords([[7, 2], [5, 5]]);
    await page.mouse.move(a.x, a.y); await page.mouse.down();
    await page.mouse.move(b.x, b.y, { steps: 10 }); await page.mouse.up();
    assert.ok(Math.abs(await value('x') - 5) < .15);
    assert.ok(Math.abs(await value('y') - 3) < .15);
    await set('rotation', 90);
    [a, b] = await coords([[3, 3], [4, 5]]);
    await page.mouse.move(a.x, a.y); await page.mouse.down();
    await page.mouse.move(b.x, b.y, { steps: 10 }); await page.mouse.up();
    assert.ok(Math.abs(await value('x') - 6) < .15);
    assert.ok(Math.abs(await value('y') - 5) < .15);
    assert.equal(await value('rotation'), 90);
    // Every vertex remains reachable using the keyboard alternative.
    for (const [x, y] of [[3, 10], [7, 10], [10, 7], [3, 5]]) {
      await set('x', x); await set('y', y);
      assert.equal(await value('x'), x); assert.equal(await value('y'), y);
    }
    await reset();
    assert.deepEqual(await answers.evaluateAll(ns => ns.map(n => n.value)), ['', '', '', '']);
    await demo.screenshot({ path: 'tests/protractor-desktop.png' });
    await page.setViewportSize({ width: 390, height: 844 });
    [a, b] = await coords([[7, 2], [6, 4]]);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [b] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    assert.ok(Math.abs(await value('x') - 6) < .2);
    assert.ok(Math.abs(await value('y') - 2) < .2);
    await reset();
    await demo.screenshot({ path: 'tests/protractor-mobile.png' });
    assert.equal(await page.evaluate(() => document.body.scrollWidth > innerWidth), false);
    assert.deepEqual(errors, []);
    console.log('PASS: four angle answers, tolerance, body translation, rotated translation, keyboard reach, reset, touch, mobile overflow, no page errors.');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
