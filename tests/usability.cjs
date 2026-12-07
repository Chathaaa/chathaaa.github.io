const { chromium } = require(process.env.PLAYWRIGHT_PATH);
const assert = require('node:assert/strict');
const { createServer } = require('../preview.cjs');
(async () => {
  const server = createServer();
  await new Promise(r => server.listen(8886, '127.0.0.1', r));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('http://127.0.0.1:8886/mathematics/');
    assert.equal(await page.locator('.widget').count(), 10);
    for (const width of [1440, 768, 390, 320, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.waitForTimeout(150);
      const audit = await page.evaluate(() => {
        const stage = document.querySelector('.rack-stage').getBoundingClientRect();
        const beads = [...document.querySelectorAll('.bead')].map(n => n.getBoundingClientRect());
        return {
          overflow: document.body.scrollWidth > innerWidth,
          beadsVisible: beads.length === 10 && beads.every(r => r.left >= stage.left && r.right <= stage.right && r.top >= stage.top && r.bottom <= stage.bottom),
          small: [...document.querySelectorAll('.widget input[type=range], .widget summary, .demo-notes summary, .collection-details summary')].filter(n => n.getBoundingClientRect().height < 44).map(n => n.textContent || n.getAttribute('aria-label')),
          missingAnchors: [...document.querySelectorAll('a[href^="#"]')].filter(n => !document.getElementById(n.hash.slice(1))).map(n => n.hash),
        };
      });
      assert.equal(audit.overflow, false, `Overflow at ${width}`);
      assert.equal(audit.beadsVisible, true, `Clipped beads at ${width}`);
      assert.deepEqual(audit.small, [], `Small controls at ${width}`);
      assert.deepEqual(audit.missingAnchors, []);
      await page.locator('details').evaluateAll(ns => ns.forEach(n => n.open = true));
      assert.equal(await page.evaluate(() => document.body.scrollWidth > innerWidth), false, `Expanded controls overflow at ${width}`);
      await page.locator('details').evaluateAll(ns => ns.forEach(n => n.open = false));
      if (width === 390 || width === 1440) {
        for (const widget of await page.locator('.widget').all()) {
          const name = await widget.getAttribute('data-widget');
          await widget.screenshot({ path: `tests/usability-${width}-${name}.png` });
        }
      }
      console.log(`PASS ${width}px: all beads visible, controls sized, anchors resolve, collapsed/expanded layouts fit.`);
    }
    await page.locator('.collection-back').last().click();
    assert.ok(await page.locator('#collection-navigation').evaluate(n => {const r=n.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}));
    await page.keyboard.press('Tab');
    assert.ok(await page.evaluate(() => document.activeElement.matches('a')));
    assert.deepEqual(errors, []);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
