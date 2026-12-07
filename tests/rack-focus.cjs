const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const assert = require('node:assert/strict');
const { createServer } = require('../preview.cjs');
(async () => {
  const server = createServer();
  await new Promise(resolve => server.listen(8877, '127.0.0.1', resolve));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport: {width: 1280, height: 900}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('http://127.0.0.1:8877/mathematics/');
    const rack = page.locator('[data-widget=rack]');
    const beads = rack.locator('.bead');
    await rack.scrollIntoViewIfNeeded();
    const bead = beads.nth(6);
    const fill = await bead.evaluate(n => getComputedStyle(n).fill);
    await bead.hover();
    await page.waitForTimeout(200);
    assert.notEqual(await bead.evaluate(n => getComputedStyle(n).fill), fill, 'Hover must highlight');
    await bead.click();
    assert.ok(await bead.evaluate(n => document.activeElement === n), 'Click must focus bead');
    assert.equal(await bead.evaluate(n => getComputedStyle(n).stroke), 'rgb(23, 62, 107)');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await bead.getAttribute('aria-valuenow'), '16');
    await page.keyboard.press('ArrowRight');
    assert.equal(await bead.getAttribute('aria-valuenow'), '17');
    await page.keyboard.press('Home');
    assert.equal(await bead.getAttribute('aria-valuenow'), '6');
    await page.keyboard.press('End');
    assert.equal(await bead.getAttribute('aria-valuenow'), '17');
    await page.mouse.move(0, 0);
    assert.equal(await bead.evaluate(n => getComputedStyle(n).stroke), 'rgb(23, 62, 107)', 'Focus remains visible when pointer leaves');
    await rack.screenshot({path:'tests/rack-keyboard-focus.png'});
    // Enter from a real preceding link, not a programmatically focused SVG bead.
    await page.locator('#number-sense .demo-links a').last().focus();
    for (let n = 0; n < 4; n++) {
      await page.keyboard.press('Tab');
      if (await beads.first().evaluate(n => document.activeElement === n)) break;
    }
    for (let i = 0; i < 10; i++) {
      assert.ok(await beads.nth(i).evaluate(n => document.activeElement === n), `Tab should reach bead ${i+1}`);
      const before = Number(await beads.nth(i).getAttribute('aria-valuenow'));
      await page.keyboard.press('ArrowLeft');
      assert.equal(Number(await beads.nth(i).getAttribute('aria-valuenow')), Math.max(i,before-1));
      await page.keyboard.press('Tab');
    }
    assert.ok(await rack.locator('[data-less]').evaluate(n => document.activeElement === n), 'Tab exits rack into controls');
    assert.deepEqual(errors, []);
    console.log('PASS: hover highlight, click focus, persistent focus indicator, Left/Right/Home/End, Tab through all beads and into controls.');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
