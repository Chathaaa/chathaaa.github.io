const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const { createServer } = require("../preview.cjs");
const server = createServer();
(async () => {
  await new Promise((resolve) => server.listen(8877, "127.0.0.1", resolve));
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  const errors = [];
  // Keep pointer coordinates stable while tests navigate between distant demos.
  await page.emulateMedia({ reducedMotion: "reduce" });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("http://127.0.0.1:8877/");
  await page.screenshot({ path: "tests/home-desktop.png", fullPage: true });
  assert.equal(await page.locator(".project-card").count(), 2);
  assert.match(await page.locator("#project-grid").innerText(), /SyncSong/);
  assert.match(await page.locator("#project-grid").innerText(), /Rockin Rare/);
  await page.getByRole("link", { name: "Mathematics", exact: true }).click();
  await page.waitForSelector(".protractor-board svg");
  await page.waitForTimeout(150);
  assert.ok(
    (await page.locator(".protractor-board").boundingBox()).height >= 300,
  );
  await page.screenshot({ path: "tests/math-desktop.png", fullPage: true });
  const rack = page.locator("[data-widget=rack]");
  for (let i = 0; i < 7; i++)
    await rack.getByRole("button", { name: "One more left" }).click();
  await rack.getByRole("button", { name: "Check composition" }).click();
  assert.match(await rack.locator(".feedback").innerText(), /^Yes/);
  await rack.getByRole("button", { name: "Reset", exact: true }).click();
  assert.match(await rack.locator(".readout").innerText(), /= 0/);
  const bead = rack.getByRole("slider").nth(6);
  await bead.focus();
  await page.keyboard.press("ArrowLeft");
  assert.equal(await bead.getAttribute("aria-valuenow"), "16");
  assert.match(await rack.locator(".readout").innerText(), /= 0/);
  await page.keyboard.press("Home");
  assert.match(await rack.locator(".readout").innerText(), /= 7/);
  await rack.screenshot({ path: "tests/rack-desktop.png" });
  const frame = page.locator("[data-widget=ten-frame]");
  for (let i = 0; i < 14; i++)
    await frame.locator(".ten-frame button").nth(i).click();
  await frame.getByRole("button", { name: "Check answer" }).click();
  assert.match(await frame.locator(".feedback").innerText(), /^Exactly/);
  await frame.getByRole("button", { name: "Reset", exact: true }).click();
  assert.equal(await frame.locator("[aria-pressed=true]").count(), 0);
  const cube = page.locator("[data-widget=cube]");
  await cube.getByRole("slider").fill("100");
  assert.equal(await cube.locator("output").innerText(), "100%");
  await cube.screenshot({ path: "tests/cube-folded.png" });
  await cube.getByRole("button", { name: "Reset", exact: true }).click();
  await cube.getByRole("button", { name: "Play", exact: true }).click();
  await page.waitForTimeout(150);
  await cube.getByRole("button", { name: "Pause", exact: true }).click();
  assert.notEqual(await cube.locator("output").innerText(), "0%");
  await cube.getByRole("button", { name: "Reset", exact: true }).click();
  const instrument = page.locator("[data-widget=protractor]");
  await instrument
    .getByRole("slider", { name: "Protractor horizontal position" })
    .fill("5");
  await instrument
    .getByRole("slider", { name: "Protractor vertical position" })
    .fill("2");
  await instrument
    .getByRole("slider", { name: "Protractor rotation" })
    .fill("20");
  for (const input of await instrument.getByRole("spinbutton").all()) await input.fill("115");
  await instrument.getByRole("button", { name: "Check measurement" }).click();
  assert.match(
    await instrument.locator(".feedback").innerText(),
    /Recheck/,
  );
  for (const [i, value] of [90,135,61,74].entries()) await instrument.getByRole("spinbutton").nth(i).fill(String(value));
  await instrument.getByRole("button", { name: "Check measurement" }).click();
  assert.match(
    await instrument.locator(".feedback").innerText(),
    /Good measurement/,
  );
  await instrument.screenshot({ path: "tests/protractor-aligned.png" });
  await instrument.getByRole("button", { name: "Reset", exact: true }).click();
  assert.equal(
    await instrument
      .getByRole("slider", { name: "Protractor rotation" })
      .inputValue(),
    "0",
  );

  // Direct pointer dragging, including collision propagation.
  await rack.getByRole("button", { name: "Reset", exact: true }).click();
  const svgBox = await rack.locator("svg").boundingBox();
  const beadBox = await rack.locator(".bead").nth(6).boundingBox();
  await page.mouse.move(
    beadBox.x + beadBox.width / 2,
    beadBox.y + beadBox.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(
    svgBox.x + svgBox.width * 0.2,
    beadBox.y + beadBox.height / 2,
    { steps: 12 },
  );
  await page.mouse.up();
  assert.match(await rack.locator(".readout").innerText(), /= 7/);
  // Every local navigation target exists, including cross-page anchors.
  for (const route of ["/", "/mathematics/"]) {
    await page.goto("http://127.0.0.1:8877" + route);
    const links = await page
      .locator("a[href]")
      .evaluateAll((els) => els.map((e) => e.href));
    for (const href of links) {
      const u = new URL(href);
      if (u.origin !== "http://127.0.0.1:8877") continue;
      const response = await page.request.get(u.origin + u.pathname);
      assert.equal(response.status(), 200);
      if (u.hash) {
        const target = await browser.newPage();
        await target.goto(u.href);
        assert.equal(await target.locator(u.hash).count(), 1, `Missing anchor ${u.href}`);
        await target.close();
      }
    }
  }

  const dragPoints = await instrument
    .locator(".protractor-board")
    .evaluate((el) => {
      const b = Object.values(JXG.boards).find((b) => b.containerObj === el);
      const pts = b.objectsList.filter(
        (o) => o.elType === "point" && o.visProp.face === "+",
      );
      const box = el.getBoundingClientRect();
      return pts.map((p) => ({
        x: box.x + p.coords.scrCoords[1],
        y: box.y + p.coords.scrCoords[2],
      }));
    });
  await instrument.scrollIntoViewIfNeeded();
  const point = await instrument.locator(".protractor-board").evaluate((el) => {
    const b = Object.values(JXG.boards).find((b) => b.containerObj === el);
    const p = b.objectsList.find(
      (o) => o.elType === "point" && o.visProp.face === "+",
    );
    const r = el.getBoundingClientRect();
    return { x: r.x + p.coords.scrCoords[1], y: r.y + p.coords.scrCoords[2] };
  });
  await page.mouse.move(point.x, point.y);
  await page.mouse.down();
  await page.mouse.move(point.x - 35, point.y, { steps: 8 });
  await page.mouse.up();
  assert.notEqual(await instrument.locator("[data-x]").inputValue(), "7");
  await instrument.getByRole("button", { name: "Reset", exact: true }).click();
  await instrument.locator('.protractor-board').scrollIntoViewIfNeeded();
  const rotationDrag = await instrument.locator('.protractor-board').evaluate(el => {
    const b = Object.values(JXG.boards).find(b => b.containerObj === el);
    const p = b.objectsList.find(o => o.elType === 'point' && o.visPropCalc.visible && o.visProp.size === 7);
    const box = el.getBoundingClientRect();
    const target = new JXG.Coords(JXG.COORDS_BY_USER, [7, 6.5], b).scrCoords;
    return {from: [box.x + p.coords.scrCoords[1], box.y + p.coords.scrCoords[2]], to: [box.x + target[1], box.y + target[2]]};
  });
  await page.mouse.move(...rotationDrag.from); await page.mouse.down();
  await page.mouse.move(...rotationDrag.to, {steps: 12}); await page.mouse.up();
  const draggedRotation = Number(await instrument.locator('[data-rotation]').inputValue());
  assert.ok(Math.abs(draggedRotation - 90) < 2, `Handle drag rotates instrument: ${draggedRotation} degrees; ${JSON.stringify(rotationDrag)}`);
  await instrument.getByRole('button', {name: 'Reset', exact: true}).click();
  const checks = await page.evaluate(async () => {
    const { cubeFaces } = await import(
      "/mathematics/components/cube-geometry.js"
    );
    const { moveBead } = await import("/mathematics/components/shared.js");
    for (const t of [0, 0.1, 0.25, 0.5, 0.75, 1])
      for (const face of cubeFaces(t))
        for (let i = 0; i < 4; i++) {
          const a = face[i],
            b = face[(i + 1) % 4];
          if (Math.abs(Math.hypot(...a.map((x, j) => x - b[j])) - 1) > 1e-9)
            throw Error("Face stretched");
        }
    const vertices = new Set(
      cubeFaces(1)
        .flat()
        .map((p) => p.map((x) => Math.round(x * 2)).join(",")),
    );
    if (vertices.size !== 8) throw Error("Cube must close at eight vertices");
    let positions = Array.from({ length: 10 }, (_, i) => 282 + 32 * i);
    for (let k = 0; k < 1000; k++) {
      positions = moveBead(positions, k % 10, ((k * 73) % 700) - 50);
      if (
        positions[0] < 30 ||
        positions[9] > 570 ||
        positions.some((p, i) => i && p - positions[i - 1] < 31.999)
      )
        throw Error("Rack constraints broken");
    }
    const {
      slideBead,
      validatePositions,
      defaultPositions,
      mount: mountRack,
    } = await import("/mathematics/components/rack.js");
    let snapped = defaultPositions();
    for (let k = 0; k < 1000; k++) {
      snapped = slideBead(snapped, k % 10, ((k * 73) % 30) - 5.3);
      validatePositions(snapped);
    }
    const rackA = document.createElement("div"),
      rackB = document.createElement("div");
    rackA.style.width = rackB.style.width = "500px";
    document.body.append(rackA, rackB);
    let saved;
    const firstRack = mountRack(rackA, {
      onChange: (value) => {
        saved = value;
      },
    });
    const secondRack = mountRack(rackB, { disabled: true });
    const intermediate = [2, 3, 4, 5, 6, 16, 17, 18, 19, 20];
    firstRack.restoreInput(intermediate);
    if (
      JSON.stringify(firstRack.getState().positions) !==
      JSON.stringify(intermediate)
    )
      throw Error("Intermediate positions not preserved");
    saved[0] = 99;
    if (firstRack.getState().positions[0] !== 2)
      throw Error("State leaked through callback");
    let rejected = false;
    try {
      firstRack.restoreInput([0, 0, 2, 3, 4, 5, 6, 7, 8, 9]);
    } catch {
      rejected = true;
    }
    if (!rejected || firstRack.getState().positions[0] !== 2)
      throw Error("Invalid restore corrupted state");
    if (
      secondRack.getState().positions[0] !== 11 ||
      !rackB.querySelector("[data-more]").disabled
    )
      throw Error("Rack isolation/read-only failed");
    firstRack.reset();
    if (firstRack.getState().positions[0] !== 11)
      throw Error("Rack reset failed");
    firstRack.destroy();
    secondRack.destroy();
    rackA.remove();
    rackB.remove();
    const { mountWidget } = await import("/mathematics/components/index.js");
    const a = document.createElement("div"),
      b = document.createElement("div");
    document.body.append(a, b);
    a.style.width = b.style.width = "500px";
    const one = mountWidget(a, "protractor", { angle: 40 }),
      two = mountWidget(b, "protractor", { angle: 80 });
    const ids = [
      a.querySelector(".protractor-board").id,
      b.querySelector(".protractor-board").id,
    ];
    if (ids[0] === ids[1]) throw Error("Duplicate board IDs");
    a.querySelector("[data-x]").value = "3";
    a.querySelector("[data-x]").dispatchEvent(new Event("input"));
    if (two.getState().x !== 7 || one.getState().x !== 3)
      throw Error("Shared state");
    one.destroy();
    two.destroy();
    a.remove();
    b.remove();
    const { mountLesson } = await import("/mathematics/lessons/player.js");
    const host = document.createElement("div");
    document.body.append(host);
    const player = mountLesson(host, {
      steps: [
        {
          title: "Test prediction",
          explanation: "Test only",
          question: "Enter two",
          validate: (value) => ({
            correct: value === "2",
            feedback: value === "2" ? "Correct" : "Try again",
          }),
        },
        { title: "Second test step", explanation: "Test only" },
      ],
    });
    const next = () =>
      [...host.querySelectorAll("button")].find(
        (b) => b.textContent === "Next",
      );
    if (!next().disabled) throw Error("Ungated prediction");
    host.querySelector("input").value = "2";
    host
      .querySelector("form")
      .dispatchEvent(new Event("submit", { cancelable: true }));
    if (next().disabled) throw Error("Correct answer blocked");
    next().click();
    if (!host.textContent.includes("Step 2 of 2"))
      throw Error("Navigation failed");
    player.reset();
    if (!next().disabled) throw Error("Restart retained answer");
    player.destroy();
    host.remove();
    return {
      vertices: vertices.size,
      geometry: "unit faces at six fold stages",
      rack: "1000 continuous and 1000 snapped collision checks; restore, reset, isolation, and read-only checks",
      instances: "independent boards initialized and destroyed",
    };
  });
  assert.equal(await page.locator("#original-lessons").isVisible(), false);
  assert.equal(
    await page.locator("body").evaluate((el) => el.scrollWidth > innerWidth),
    false,
  );

  await page.emulateMedia({ reducedMotion: "reduce" });
  await cube.getByRole("button", { name: "Reset", exact: true }).click();
  assert.equal(
    await cube.getByRole("button", { name: "Play", exact: true }).count(),
    1,
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "tests/math-mobile.png", fullPage: true });
  assert.equal(
    await page.locator("body").evaluate((el) => el.scrollWidth > innerWidth),
    false,
  );
  await instrument.screenshot({ path: "tests/protractor-mobile.png" });
  await cube.screenshot({ path: "tests/cube-mobile.png" });
  await page.goto("http://127.0.0.1:8877/");
  await page.screenshot({ path: "tests/home-mobile.png", fullPage: true });
  assert.equal(
    await page.locator("body").evaluate((el) => el.scrollWidth > innerWidth),
    false,
  );

  await page.goto("http://127.0.0.1:8877/mathematics/");
  await rack.scrollIntoViewIfNeeded();
  const touchBox = await rack.locator(".bead").nth(6).boundingBox(),
    touchSvg = await rack.locator("svg").boundingBox();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [
      {
        x: touchBox.x + touchBox.width / 2,
        y: touchBox.y + touchBox.height / 2,
      },
    ],
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [
      {
        x: touchSvg.x + touchSvg.width * 0.2,
        y: touchBox.y + touchBox.height / 2,
      },
    ],
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  assert.match(await rack.locator(".readout").innerText(), /= 7/);
  await rack.screenshot({ path: "tests/rack-mobile.png" });
  await rack.getByRole("button", { name: "Reset", exact: true }).click();
  const firstTouch = await rack.locator(".bead").nth(6).boundingBox();
  const secondTouch = await rack.locator(".bead").nth(9).boundingBox();
  const beforeTouch = await rack
    .locator(".bead")
    .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("aria-valuenow")));
  const touchA = {
    id: 1,
    x: firstTouch.x + firstTouch.width / 2,
    y: firstTouch.y + firstTouch.height / 2,
  };
  const touchB = {
    id: 2,
    x: secondTouch.x + secondTouch.width / 2,
    y: secondTouch.y + secondTouch.height / 2,
  };
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [touchA],
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [touchA, touchB],
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [
      { ...touchA, x: touchA.x - 30 },
      { ...touchB, x: touchB.x - 30 },
    ],
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  assert.deepEqual(
    await rack
      .locator(".bead")
      .evaluateAll((nodes) =>
        nodes.map((n) => n.getAttribute("aria-valuenow")),
      ),
    beforeTouch,
  );
  await rack.locator(".bead").nth(6).focus();
  await page.keyboard.press("Home");
  assert.match(await rack.locator(".readout").innerText(), /= 7/);
  await cdp.detach();
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify({ passed: true, checks, consoleErrors: errors }, null, 2),
  );
  await browser.close();
  server.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
