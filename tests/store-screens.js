"use strict";
const { launch } = require("./browser");
const { pathToFileURL: fileAddress } = require("node:url");
const path = require("node:path");
const fileSystem = require("node:fs");
const assert = require("node:assert/strict");

async function captureStoreScreens() {
  fileSystem.mkdirSync(".tools", { recursive: true });
  require("./store-demo");
  const demo = fileSystem.readFileSync(".tools/demo-plan.json", "utf8");
  const browser = await launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 432, height: 768 },
      deviceScaleFactor: 2.5,
      isMobile: true,
      hasTouch: true,
    });
    page.setDefaultTimeout(3000);
    const capture = async (name) => {
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.evaluate(() => document.getElementById("device").scrollWidth), 432);
      await page.screenshot({ path: ".tools/" + name + ".png", animations: "disabled" });
    };
    await page.goto(fileAddress(path.resolve("app/assets/index.html")).href);
    await capture("welcome");
    await page.evaluate((text) => localStorage.setItem(storeKey, text), demo);
    await page.reload();
    await capture("today");
    for (const section of ["plan", "areas", "progress"]) {
      await page.locator('#tabs [data-value="' + section + '"]').click();
      await capture(section);
    }
    await page.locator('#tabs [data-value="today"]').click();
    await page.locator('.next [data-action="start"]').click();
    await page.locator('[data-action="finishSession"]').waitFor();
    await capture("focus-step");
  } finally {
    await browser.close();
  }
}
captureStoreScreens().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
