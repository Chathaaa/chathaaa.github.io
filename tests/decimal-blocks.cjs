const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const { createServer } = require("../preview.cjs");
(async () => {
  const server = createServer();
  await new Promise((r) => server.listen(8877, "127.0.0.1", r));
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
      hasTouch: true,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await page.goto("http://127.0.0.1:8877/mathematics/");
    const demo = page.locator("[data-widget=decimal-blocks]");
    await demo.scrollIntoViewIfNeeded();
    assert.equal(await demo.locator(".decimal-equation").count(), 0);
    assert.doesNotMatch(await demo.innerText(), /0\.100|0\.010|0\.001|0\.111/);
    assert.equal(await demo.locator(".decimal-board").getAttribute("aria-label"), "1 tenths, 1 hundredths, 1 thousandths.");
    await demo.getByRole("button", { name: "Check model" }).click();
    assert.match(await demo.locator(".feedback").innerText(), /less.*tenths/);
    for (const [place, n] of [
      ["tenth", 1],
      ["hundredth", 3],
      ["thousandth", 5],
    ])
      for (let i = 0; i < n; i++)
        await demo
          .getByRole("button", { name: `Add one ${place}`, exact: true })
          .click();
    await demo.getByRole("button", { name: "Check model" }).click();
    assert.match(await demo.locator(".feedback").innerText(), /^Yes/);
    await demo.screenshot({ path: "tests/decimal-desktop.png" });
    await demo.getByRole("button", { name: "Reset", exact: true }).click();
    const minus = demo.getByRole("button", {
      name: "Remove one tenth",
      exact: true,
    });
    await minus.focus();
    await page.keyboard.press("Enter");
    assert.ok(await minus.isDisabled());
    const plus = demo.getByRole("button", {
      name: "Add one tenth",
      exact: true,
    });
    await page.keyboard.press("Tab");
    assert.ok(await plus.evaluate((n) => n === document.activeElement));
    await page.keyboard.press("Space");
    assert.equal(await demo.locator(".decimal-stepper output").first().textContent(), "1");
    for (let i = 0; i < 8; i++) await plus.click();
    assert.ok(await plus.isDisabled());
    await page.evaluate(async () => {
      const { mount, places, totalThousandths } = await import(
        "/mathematics/components/decimal-blocks.js"
      );
      const areas = places.map((p) => p.width * p.height);
      if (areas[0] / areas[1] !== 10 || areas[1] / areas[2] !== 10)
        throw Error("Area ratio");
      for (let t = 0; t < 10; t++)
        for (let h = 0; h < 10; h++)
          for (let u = 0; u < 10; u++)
            if (totalThousandths([t, h, u]) !== t * 100 + h * 10 + u)
              throw Error("Value");
      const baseline = Object.keys(JXG.boards).length;
      const a = document.createElement("div"),
        b = document.createElement("div");
      document.body.append(a, b);
      a.style.width = b.style.width = "500px";
      let saved;
      const first = mount(a, { onChange: (v) => (saved = v) }),
        second = mount(b, { disabled: true, initialCounts: [0, 0, 0] });
      first.restoreInput([9, 9, 9]);
      saved[0] = 0;
      if (
        first.getState().thousandths !== 999 ||
        second.getState().thousandths !== 0
      )
        throw Error("Isolation");
      const board = Object.values(JXG.boards).find(
        (v) => v.containerObj === a.querySelector(".decimal-board"),
      );
      if (
        board.objectsList.filter(
          (o) => o.elType === "polygon" && o.visPropCalc.visible,
        ).length !== 27
      )
        throw Error("Max blocks not visible");
      const objectCount = board.objectsList.length;
      for (let n = 0; n < 30; n++)
        first.restoreInput(n % 2 ? [9, 9, 9] : [0, 0, 0]);
      if (board.objectsList.length !== objectCount) throw Error("Object leak");
      let rejected = false;
      try {
        first.restoreInput([10, 0, 0]);
      } catch {
        rejected = true;
      }
      if (!rejected) throw Error("Invalid state accepted");
      if (!b.querySelector(".decimal-stepper button").disabled)
        throw Error("Read-only control");
      first.reset();
      if (first.getState().thousandths !== 111) throw Error("Reset");
      first.destroy();
      second.destroy();
      a.remove();
      b.remove();
      if (Object.keys(JXG.boards).length !== baseline)
        throw Error("Board cleanup");
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await demo.getByRole("button", { name: "Reset", exact: true }).click();
    await demo.screenshot({ path: "tests/decimal-mobile.png" });
    assert.equal(
      await page.locator("body").evaluate((n) => n.scrollWidth > innerWidth),
      false,
    );
    await demo
      .getByRole("button", { name: "Add one hundredth", exact: true })
      .tap();
    assert.equal(await demo.locator(".decimal-stepper output").nth(1).textContent(), "2");
    assert.doesNotMatch(await demo.innerText(), /0\.100|0\.010|0\.001|0\.121/);
    assert.deepEqual(errors, []);
    console.log(
      "PASS: decimal controls, keyboard, 0–9 bounds, feedback, reset, all 1000 values, exact area ratios, multiple boards, cleanup, mobile layout.",
    );
  } finally {
    await browser.close();
    server.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});

