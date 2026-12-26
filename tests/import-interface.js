"use strict";

const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL: fileAddress } = require("node:url");
const fileSystem = require("node:fs");
const zlib = require("node:zlib");
const { launch } = require("./browser");
const planTransfer = require("../app/assets/plan");
const one = {
  area: "Music",
  title: "Tune <guitar>",
  minutes: 10,
  time: "18:00",
  days: "daily",
  steps: ["Check strings"],
  mini: "One note",
  source: "fixed",
};
const sample = JSON.stringify({
  format: planTransfer.format,
  name: "A small plan",
  notes: ["Keep Friday <free>"],
  routines: [
    one,
    {
      ...one,
      title: "Refresher",
      time: "18:05",
      source: "optional",
    },
  ],
});
const packed = "K1." + zlib.gzipSync(sample).toString("base64url");
(async () => {
  const browser = await launch();
  try {
    const browserPage = await browser.newPage({
      viewport: {
        width: 360,
        height: 710,
      },
      hasTouch: true,
      isMobile: true,
    });
    const errors = [];
    browserPage.on("pageerror", (error) => errors.push(error.message));
    browserPage.setDefaultTimeout(3800);
    const evaluatePage = (plannerData) => browserPage.evaluate(plannerData);
    const actionName = (actionType) =>
      browserPage
        .locator('#overlay [data-act="' + actionType + '"]')
        .first()
        .click();
    const state = () => evaluatePage("JSON.parse(localStorage.getItem(storeKey))");
    const fit = async () =>
      assert.ok(
        await evaluatePage(
          "['#device','.inner','.sheet'].every(selector=>findElement(selector).scrollWidth<=findElement(selector).clientWidth+2)",
        ),
      );
    const paste = async (plannerData) => {
      await browserPage.fill("#planRaw", plannerData);
      await browserPage.click("#planTextForm button");
    };
    await browserPage.goto(fileAddress(path.resolve("app/assets/index.html")).href);
    let before = await state();
    await actionName("bring");
    await fit();
    await paste("{");
    assert.ok(await browserPage.locator(".error").isVisible());
    await paste(JSON.stringify(before));
    assert.match(await browserPage.locator(".error").textContent(), /backup/);
    await paste(sample);
    await fit();
    assert.equal(await browserPage.locator("#planRows input:checked").count(), 1);
    assert.equal(await browserPage.locator("#planRows guitar").count(), 0);
    assert.equal(await browserPage.locator("#planRows input").count(), 2);
    await actionName("planAll");
    assert.equal(await browserPage.locator(".clash:not(:empty)").count(), 2);
    await actionName("planNone");
    assert.ok(await browserPage.locator('[data-act="planAdd"]').isDisabled());
    await actionName("planBack");
    assert.equal(await browserPage.inputValue("#planRaw"), sample);
    await browserPage.click("#planTextForm button");
    assert.equal(await browserPage.locator("#planRows input:checked").count(), 0);
    await evaluatePage("window.openReminder(plannerState.tasks[0].id+'@'+today(),true)");
    await actionName("continueEdit");
    assert.equal(await evaluatePage("modal"), "reviewPlan");
    await actionName("planBack");
    await evaluatePage("window.kotsuBack()");
    await actionName("continueEdit");
    await evaluatePage("window.kotsuBack()");
    await actionName("discard");
    assert.equal(await evaluatePage("modal"), "guide");
    assert.deepEqual(await state(), before);
    await actionName("bring");
    await paste(packed);
    await browserPage.waitForSelector('[data-act="planAdd"]');
    await evaluatePage(
      "window.oldSave=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('No space')}",
    );
    await actionName("planAdd");
    assert.deepEqual(await state(), before);
    await evaluatePage("Storage.prototype.setItem=window.oldSave");
    await actionName("planAdd");
    await browserPage.click('[data-act="undo"]');
    assert.deepEqual(await state(), before);
    await actionName("bring");
    await paste(packed);
    await actionName("planAdd");
    const saved = await state();
    assert.equal(saved.tasks.length, 1);
    assert.equal(saved.tasks[0].title, one.title);
    assert.deepEqual(saved.settings, before.settings);
    await browserPage.reload();
    assert.equal(await evaluatePage("modal"), "");
    await evaluatePage("settings()");
    await actionName("bring");
    await paste(sample);
    assert.equal(await browserPage.locator("#planRows input:disabled").count(), 1);
    assert.ok(await browserPage.locator('[data-act="planAdd"]').isDisabled());
    await evaluatePage("window.kotsuBack()");
    await evaluatePage("window.kotsuBack()");
    await actionName("discard");
    assert.equal(await evaluatePage("modal"), "settings");
    await actionName("close");
    await evaluatePage(
      "plannerState.settings.dark=plannerState.settings.large=plannerState.settings.plain=true;commit();importPlan()",
    );
    await browserPage.setViewportSize({
      width: 320,
      height: 640,
    });
    await fit();
    await paste(sample);
    await fit();
    await actionName("planAll");
    await actionName("planAdd");
    assert.equal((await state()).tasks.length, 2);
    await evaluatePage("settings()");
    await actionName("imports");
    await actionName("planRemove");
    await actionName("planRemoveConfirmed");
    assert.equal((await state()).tasks.length, 1);
    await evaluatePage("importPlan()");
    await paste("K1.bad-code");
    await browserPage.waitForSelector(".error:visible");
    await evaluatePage("localStorage.clear()");
    await browserPage.reload();
    await actionName("bring");
    await browserPage.click("#showPrompt summary");
    assert.equal(
      (await browserPage.inputValue("#planPrompt")).slice(0, 19),
      "Today is " + (await evaluatePage("today()")),
    );
    await paste(
      JSON.stringify({
        format: planTransfer.format,
        routines: [
          {
            ...one,
            until: await evaluatePage("addDays(today(),7)"),
          },
        ],
      }),
    );
    await actionName("planAdd");
    await evaluatePage("importPlan()");
    await paste(sample);
    assert.equal(await browserPage.locator("#planRows input:checked").count(), 0);
    assert.match(await browserPage.locator("#planRows").textContent(), /Continue after/);
    await browserPage.locator("#planRows input").first().check();
    await actionName("planAdd");
    const renewed = await state();
    assert.equal(renewed.tasks[1].start, await evaluatePage("addDays(today(),8)"));
    const input = process.argv[2];
    if (input) {
      // Local QA only. Never print, upload or screenshot the user's entries.
      const sourceText = fileSystem.readFileSync(input, "utf8");
      await evaluatePage("localStorage.clear()");
      await browserPage.reload();
      await actionName("bring");
      await paste(sourceText);
      await browserPage.waitForSelector('[data-act="planAdd"]');
      await fit();
      const count = await browserPage.locator("#planRows input:checked").count();
      assert.ok(count > 0);
      assert.equal(await browserPage.locator(".clash:not(:empty)").count(), 0);
      await actionName("planAdd");
      await browserPage.reload();
      assert.equal((await state()).tasks.length, count);
      assert.ok(await evaluatePage("validBackup(plannerState)"));
      await evaluatePage("importPlan()");
      await paste(sourceText);
      await browserPage.waitForSelector('[data-act="planAdd"]');
      assert.equal(await browserPage.locator("#planRows input:checked").count(), 0);
      console.log("Private plan passed preview, save, reopen and re-import with", count, "selected rows.");
    }
    assert.equal(errors.length, 0);
    console.log(
      "Passed file format, code, review, selection, rollback, retry, deduplication, layout and navigation checks.",
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
