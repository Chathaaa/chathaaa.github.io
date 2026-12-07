const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const fs = require("node:fs");
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 1,
  });
  await page.setContent(
    "<style>body{margin:0}</style>" +
      fs.readFileSync("preview-card.svg", "utf8"),
  );
  await page.screenshot({ path: "preview-card.png" });
  await browser.close();
})();
