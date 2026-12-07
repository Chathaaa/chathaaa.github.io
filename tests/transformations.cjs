const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const assert = require('node:assert/strict');
const { createServer } = require('../preview.cjs');
(async () => {
  const server = createServer();
  await new Promise(r => server.listen(8879, '127.0.0.1', r));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, hasTouch: true });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('http://127.0.0.1:8879/mathematics/');
    await page.evaluate(async () => {
      const { reflect, dilate, close, reflectionProblem, dilationProblem, nearest } = await import('/mathematics/components/transformation-geometry.js');
      const ok = (v, m) => { if (!v) throw Error(m); };
      const reference = reflectionProblem();
      const radial = dilationProblem();
      ok(radial.initial.every((p, i) => close(p, radial.source[i])), 'Dilation initial overlap');
      const at = (r, degrees, c = [0, 0]) => [c[0] + r * Math.cos(degrees * Math.PI / 180), c[1] + r * Math.sin(degrees * Math.PI / 180)];
      ok(close(radial.snap(at(2.26, 16)), at(2.5, 15)), 'Half-unit and 15 degree snapping');
      ok(close(radial.snap(at(2.24, -16)), at(2, 345)), 'Negative angle wrapping');
      ok(close(radial.snap(at(0.1, 80)), [0, 0]), 'Center snapping');
      ok(close(radial.snap(at(100, 30)), at(8, 30)), 'Outer radius clamp');
      const shifted = dilationProblem({center: [4, -3]});
      ok(close(shifted.snap(at(2.26, 16, [4, -3])), at(2.5, 15, [4, -3])), 'Snapping relative to configured center');
      ok(reference.initial.every((p, i) => close(p, reference.source[i])), 'Reset geometry must overlay the original');
      ok(reference.answer.filter((p, i) => close(p, reference.source[i])).length === 2, 'Two vertices on the mirror must remain fixed');
      for (const node of reference.nodes) {
        ok(Math.abs(node.xy[0] - Math.sqrt(3) / 2 * node.coordinates[0]) < 1e-8, 'Rotated lattice x');
        ok(Math.abs(node.xy[1] - (node.coordinates[0] / 2 + node.coordinates[1])) < 1e-8, 'Rotated lattice y');
      }
      for (let i = 0; i < 1000; i++) {
        const p = [Math.sin(i) * 7, Math.cos(i * 3) * 5], a = [2, -3], b = [Math.cos(i), 4];
        const image = reflect(p, [a, b]), midpoint = p.map((v, j) => (v + image[j]) / 2);
        ok(close(reflect(image, [a, b]), p), 'Reflection is involutory');
        ok(Math.abs((midpoint[0] - a[0]) * (b[1] - a[1]) - (midpoint[1] - a[1]) * (b[0] - a[0])) < 1e-7, 'Midpoint on mirror');
        ok(Math.abs((image[0] - p[0]) * (b[0] - a[0]) + (image[1] - p[1]) * (b[1] - a[1])) < 1e-7, 'Perpendicular reflection');
        for (const k of [-2, 0.5, 1, 3]) {
          const image = dilate(p, a, k);
          ok(close(dilate(image, a, 1 / k), p), 'Dilation inverse');
          ok(Math.abs(Math.hypot(image[0] - a[0], image[1] - a[1]) - Math.abs(k) * Math.hypot(p[0] - a[0], p[1] - a[1])) < 1e-7, 'Distance scales');
        }
      }
      for (const model of [reflectionProblem(), reflectionProblem({vertices: [[0, 0], [-2, 2], [-1, 0]]}), reflectionProblem({line: [[0, 0], [1, Math.sqrt(3)]]}),
        dilationProblem(), dilationProblem({factor: -2, center: [4, -3]}),
        dilationProblem({factor: 0.5, vertices: [[2, 0], [4, 2], [4, 4]]})]) {
        ok(model.answer.every(p => close(p, nearest(p, model.nodes).xy)), 'Constructible answer');
      }
      for (const invalid of [() => reflectionProblem({line: [[0, 0], [0, 0]]}),
        () => reflectionProblem({line: [[0.123, 0], [0.123, 1]]}),
        () => dilationProblem({factor: 1.3}), () => dilationProblem({factor: 0}),
        () => dilationProblem({factor: 10}),
        () => reflectionProblem({vertices: [[-2, 0], [2, 2], [-2, 2], [1, 0]], initial: [[0,0], [1,0], [1,1], [0,1]]})]) {
        let rejected = false; try { invalid(); } catch { rejected = true; } ok(rejected, 'Invalid configuration accepted');
      }
    });
    async function location(demo, index, xy) {
      await demo.locator('.transformation-board').scrollIntoViewIfNeeded();
      return demo.locator('.transformation-board').evaluate((el, { index, xy }) => {
        const board = Object.values(JXG.boards).find(b => b.containerObj === el);
        const p = board.objectsList.find(p => p.elType === 'point' && p.name === `${String.fromCharCode(65 + index)}′`);
        const box = el.getBoundingClientRect();
        const coords = new JXG.Coords(JXG.COORDS_BY_USER, xy, board).scrCoords;
        return { from: [box.x + p.coords.scrCoords[1], box.y + p.coords.scrCoords[2]], to: [box.x + coords[1] + 1, box.y + coords[2] + 1] };
      }, { index, xy });
    }
    for (const type of ['isometric-reflection', 'radial-dilation']) {
      const demo = page.locator(`[data-widget=${type}]`);
      await demo.getByRole('button', { name: 'Check transformation' }).click();
      assert.match(await demo.locator('.feedback').innerText(), type === 'isometric-reflection' ? /Not quite/ : /Look at A/);
      const answer = await page.evaluate(async type => {
        const m = await import('/mathematics/components/transformation-geometry.js');
        return (type === 'isometric-reflection' ? m.reflectionProblem() : m.dilationProblem()).answer;
      }, type);
      for (let i = 0; i < answer.length; i++) {
        const { from, to } = await location(demo, i, answer[i]);
        await page.mouse.move(...from); await page.mouse.down();
        await page.mouse.move(...to, { steps: 12 }); await page.mouse.up();
      }
      await demo.getByRole('button', { name: 'Check transformation' }).click();
      assert.match(await demo.locator('.feedback').innerText(), /^Yes/, `${type} drag and snap must construct answer`);
      await demo.screenshot({ path: `tests/${type}-desktop.png` });
      const point = demo.getByRole('button', {name: 'Vertex A prime. Use arrow keys to move on the grid.', exact: true});
      await point.focus(); await page.keyboard.press('ArrowLeft');
      assert.equal(await demo.locator('.feedback').innerText(), '');
      await demo.getByRole('button', { name: 'Check transformation' }).click();
      assert.doesNotMatch(await demo.locator('.feedback').innerText(), /^Yes/);
      await demo.getByRole('button', { name: 'Reset', exact: true }).click();
      await demo.locator('details summary').click();
      const initial = await demo.locator('.vertex-readout').innerText();
      await demo.locator('.vertex-buttons button').nth(1).focus(); await page.keyboard.press('Enter');
      assert.notEqual(await demo.locator('.vertex-readout').innerText(), initial);
      await demo.getByRole('button', { name: 'Reset', exact: true }).click();
      assert.equal(await demo.locator('.vertex-readout').innerText(), initial);
      await demo.locator('details summary').click();
    }
    // Independent instances, state copies, and cleanup; invalid models fail before mounting.
    await page.evaluate(async () => {
      const { mountWidget } = await import('/mathematics/components/index.js');
      const baseline = Object.keys(JXG.boards).length;
      const hosts = [0, 1].map(() => { const h = document.createElement('div'); h.className = 'widget'; h.style.width = '900px'; document.body.append(h); return h; });
      const instances = hosts.map(h => mountWidget(h, 'radial-dilation', {factor: -2, center: [3, 4]}));
      const before = JSON.stringify(instances[1].getState());
      hosts[0].querySelectorAll('.vertex-buttons button')[1].click();
      if (JSON.stringify(instances[1].getState()) !== before) throw Error('Shared state');
      const copy = instances[0].getState(); copy.positions[0][0] = 999;
      if (instances[0].getState().positions[0][0] === 999) throw Error('State reference leaked');
      const ids = hosts.map(h => h.querySelector('.transformation-board').id);
      if (ids[0] === ids[1]) throw Error('ID collision');
      instances.forEach(i => i.destroy()); hosts.forEach(h => h.remove());
      if (Object.keys(JXG.boards).length !== baseline) throw Error('Board leak');
    });
    // Test-only lesson data never enters the published configuration.
    await page.evaluate(async () => {
      const { mountLesson } = await import('/mathematics/lessons/player.js');
      const host = document.createElement('div'); document.body.append(host);
      const player = mountLesson(host, { steps: [
        {title: 'Choose', question: 'Which?', answerType: 'choice', choices: [{value: 'a', label: 'First'}, {value: 'b', label: 'Second'}], validate: v => ({correct: v === 'b', feedback: 'Choice feedback'})},
        {title: 'Number', question: 'Half?', answerType: 'number', widget: {type: 'ten-frame'}, validate: v => ({correct: v === 0.5, feedback: 'Numeric feedback'})},
      ]});
      const button = name => [...host.querySelectorAll('button')].find(b => b.textContent === name);
      const submit = () => host.querySelector('form').requestSubmit();
      if (!button('Next').disabled) throw Error('Choice not gated');
      host.querySelector('input[value=b]').click(); submit(); button('Next').click();
      const forms = host.querySelectorAll('form');
      const input = forms[forms.length - 1].querySelector('input');
      input.value = '0.5'; input.dispatchEvent(new Event('input', {bubbles:true}));
      // The widget has its own form, so explicitly submit the lesson question form.
      forms[forms.length - 1].requestSubmit();
      if (button('Complete').disabled) throw Error('Number did not reach validator as a number');
      host.querySelector('.ten-frame button').click();
      host.querySelector('.widget').dispatchEvent(new Event('pointerdown'));
      if (!button('Complete').disabled) throw Error('Changed diagram retained validation');
      button('Previous').click();
      if (!host.querySelector('input[value=b]').checked) throw Error('Choice not restored');
      button('Next').click();
      if (!button('Complete').disabled) throw Error('Reset diagram retained stale validation');
      player.reset(); if (host.querySelector('input:checked')) throw Error('Restart retained answer');
      player.destroy(); host.remove();
    });
    for (const width of [390, 768, 1024, 1440]) {
      await page.setViewportSize({width, height: 900});
      for (const type of ['isometric-reflection', 'radial-dilation']) {
        const demo = page.locator(`[data-widget=${type}]`);
        await demo.locator('.transformation-board').scrollIntoViewIfNeeded();
        await page.waitForTimeout(100);
        assert.ok(await demo.locator('.transformation-board').evaluate(el => {
          const b = Object.values(JXG.boards).find(b => b.containerObj === el);
          return Math.abs(b.unitX - b.unitY) < 1e-6 && el.clientWidth > 250;
        }), 'Equal axis scales after resizing');
        if (width === 390) await demo.screenshot({path: `tests/${type}-mobile.png`});
      }
      assert.equal(await page.evaluate(() => document.body.scrollWidth > innerWidth), false);
    }
    await page.setViewportSize({width: 390, height: 844});
    const touch = await page.context().newCDPSession(page);
    for (const type of ['isometric-reflection', 'radial-dilation']) {
      const demo = page.locator(`[data-widget=${type}]`);
      await demo.getByRole('button', {name:'Reset', exact:true}).click();
      const old = await demo.locator('.vertex-readout').textContent();
      const target = type === 'isometric-reflection' ? [3, 0] : [2, 0];
      const {from, to} = await location(demo, 0, target);
      await touch.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[{x:from[0], y:from[1]}]});
      await touch.send('Input.dispatchTouchEvent', {type:'touchMove', touchPoints:[{x:to[0], y:to[1]}]});
      await touch.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
      assert.notEqual(await demo.locator('.vertex-readout').textContent(), old, 'Touch dragging must move the vertex');
    }
    await touch.detach();
    assert.equal(await page.locator('#original-lessons').isVisible(), false);
    assert.equal(await page.locator('.distribution').count(), 0);
    assert.deepEqual(errors, []);
    console.log('PASS: reflection/dilation invariants, grid compatibility, mouse snapping, touch, keyboard, feedback, reset, isolation, cleanup, lesson choices/numbers/revisit, four responsive widths, equal axis scales, publication gates, no console errors.');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
