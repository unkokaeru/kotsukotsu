const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL: fileAddress } = require("node:url");
const { launch } = require("./browser");
(async () => {
  const browser = await launch();
  const browserPage = await browser.newPage({
    viewport: {
      width: 412,
      height: 850,
    },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  browserPage.setDefaultTimeout(3000);
  browserPage.on("pageerror", (error) => {
    errors.push(error);
    console.error(error);
  });
  const element = (selector) => browserPage.locator(selector).first();
  const clickAction = (actionType, actionValue = "") =>
    element(
      ':not([inert] *)[data-action="' +
        actionType +
        '"]' +
        (actionValue ? '[data-value="' + actionValue + '"]' : ""),
    ).click();
  const field = (fieldName) => element('[name="' + fieldName + '"]');
  const save = () => element('button[type="submit"]').click();
  const evaluatePage = (expression) => browserPage.evaluate(expression);
  const state = () => evaluatePage("JSON.parse(localStorage.getItem(storeKey))");
  const fit = async () => {
    let overflow = await evaluatePage(
      "Array.from(document.querySelectorAll('#device,#page,.sheet,.inner,#tabs')).filter(element=>element.scrollWidth>element.clientWidth+2).map(element=>[element.id,element.className,element.scrollWidth,element.clientWidth])",
    );
    assert.deepEqual(overflow, []);
  };
  try {
    await browserPage.goto(fileAddress(path.resolve("app/assets/index.html")).href);
    assert.equal((await state()).tasks.length, 5);
    await clickAction("guideBlank");
    assert.equal((await state()).tasks.length, 0);
    assert.equal((await state()).settings.card, false);
    await browserPage.reload();
    assert.equal(await evaluatePage("modal"), "");
    await clickAction("settings");
    await clickAction("guide");
    assert.equal(await browserPage.locator('[data-action="guideBlank"]').count(), 0);
    await evaluatePage("localStorage.clear()");
    await browserPage.reload();
    await clickAction("guideSkip");
    await browserPage.reload();
    assert.equal(await evaluatePage("modal"), "");
    await clickAction("samples");
    await clickAction("removeAsk");
    await clickAction("remove");
    assert.equal((await state()).tasks.length, 0);
    await clickAction("nav", "areas");
    await clickAction("areaedit");
    await field("name").fill("Café & evening shifts");
    await field("goal").fill("4");
    await field("why").fill("A steadier start");
    await save();
    await clickAction("add");
    await field("title").fill("Set up <counter>");
    await field("repeat").selectOption("weekly");
    await field("mini").fill("Pick up the keys");
    await field("cue").fill("Once inside");
    await field("steps").fill("Turn lights on\nCheck milk");
    await field("time").fill("09:15");
    await save();
    await clickAction("nav", "today");
    await fit();
    assert.ok((await browserPage.locator("body").innerText()).includes("Set up <counter>"));
    await clickAction("start");
    await clickAction("pause");
    await clickAction("focusStep");
    await clickAction("extend");
    let plannerData = await state();
    assert.ok(plannerData.focus.left > 800000);
    await browserPage.reload();
    await clickAction("resume");
    assert.ok((await browserPage.locator(".focusCue").innerText()).includes("Check milk"));
    await clickAction("park");
    await field("text").fill("Reorder supplies");
    await save();
    assert.equal(await evaluatePage("plannerState.journal[today()].text"), "Reorder supplies");
    await clickAction("finishSession");
    await clickAction("completeSession");
    await clickAction("undo");
    await clickAction("resume");
    await clickAction("stop");
    await clickAction("detail");
    await clickAction("pattern");
    await fit();
    await clickAction("close");
    await clickAction("detail");
    await clickAction("reschedule");
    await clickAction("later", "30");
    await field("date").fill(await evaluatePage("today()"));
    await save();
    await clickAction("detail");
    await clickAction("tiny");
    await clickAction("nav", "progress");
    await clickAction("story");
    await clickAction("close");
    await clickAction("journal");
    await browserPage.locator('[name="energy"][value="low"]').check();
    await field("text").fill("Putting the keys by the door helped");
    await save();
    await clickAction("span", "28");
    await fit();
    assert.equal(await evaluatePage("results(plannerState,'',today()).small"), 1);
    await clickAction("nav", "plan");
    await clickAction("mode", "routines");
    await clickAction("edit");
    await clickAction("pauseTask");
    await clickAction("edit");
    await clickAction("pauseTask");
    await clickAction("edit");
    await clickAction("archive");
    assert.equal((await state()).tasks[0].archived, true);
    await browserPage.locator("summary").click();
    await clickAction("edit");
    await clickAction("archive");
    assert.equal((await state()).tasks[0].archived, false);
    const previous = await state();
    await browserPage.evaluate(() => window.readBackup('{"version":1}'));
    assert.deepEqual(await state(), previous);
    await browserPage.evaluate(() => window.readBackup(JSON.stringify(initial())));
    await clickAction("restore");
    assert.equal((await state()).tasks.length, 5);
    await clickAction("settings");
    assert.equal(await field("hideJourney").isChecked(), false);
    for (let settingName of ["large", "dark", "plain", "clock24", "single", "hideTimer"])
      await field(settingName).check();
    await save();
    assert.equal((await state()).settings.hideJourney, false);
    await clickAction("settings");
    await field("hideJourney").check();
    await save();
    await clickAction("settings");
    assert.equal(await field("hideJourney").isChecked(), true);
    await save();
    assert.equal((await state()).settings.hideJourney, true);
    await browserPage.setViewportSize({
      width: 330,
      height: 675,
    });
    for (let routine of ["today", "plan", "areas", "progress"]) {
      await clickAction("nav", routine);
      await fit();
      await clickAction("add");
      await fit();
      await clickAction("close");
    }
    await clickAction("nav", "today");
    await clickAction("start");
    await fit();
    assert.equal(await browserPage.locator(".dial .timer").textContent(), "In focus");
    await clickAction("stop");
    await clickAction("showall");
    await clickAction("detail");
    await clickAction("skip");
    assert.equal(
      await evaluatePage("Object.values(plannerState.logs).filter(entry=>entry.status==='skip').length"),
      1,
    );
    await browserPage.evaluate(() => {
      localStorage.clear();
    });
    await browserPage.reload();
    await fit();
    await clickAction("guidePick", "2");
    await fit();
    await field("title").fill("Review <notes>");
    await field("repeat").selectOption("weekly");
    await fit();
    await browserPage.locator("#weekdays input:checked").uncheck();
    await save();
    assert.match(await element(".error").innerText(), /Pick at least one day/);
    for (const weekday of [2, 6])
      await browserPage.locator('#weekdays input[value="' + weekday + '"]').check();
    await save();
    await clickAction("close");
    assert.equal(await element("#discardPanel").isVisible(), true);
    await clickAction("continueEdit");
    assert.equal(await element("#guidePrompt").isVisible(), true);
    await clickAction("guideBack");
    assert.equal(await field("title").inputValue(), "Review <notes>");
    assert.equal(await browserPage.locator("#weekdays input:checked").count(), 2);
    await save();
    await field("daily").check();
    await field("card").check();
    await field("dailyAt").fill("23:01");
    await save();
    assert.ok(await element(".error").isVisible());
    await field("dailyAt").fill("09:15");
    await save();
    assert.equal((await state()).tasks.length, 1);
    assert.deepEqual((await state()).tasks[0].days, [2, 6]);
    assert.equal((await state()).settings.card, true);
    assert.equal((await state()).settings.dailyAt, "09:15");
    await clickAction("dismissCoach");
    await browserPage.reload();
    assert.equal(await evaluatePage("modal"), "");
    await clickAction("settings");
    await clickAction("guide");
    await clickAction("guideKeep");
    await save();
    assert.equal((await state()).tasks.length, 1);
    assert.equal(await evaluatePage("validBackup(plannerState)"), true);
    await browserPage.evaluate(() => {
      let existingPlan = initial();
      existingPlan.logs[existingPlan.tasks[1].id + "@" + today()] = {
        status: "done",
        area: "home",
        title: "Kitchen",
      };
      localStorage.setItem(storeKey, JSON.stringify(existingPlan));
    });
    await browserPage.reload();
    await clickAction("guidePick", "own");
    await field("title").fill("Pack bag");
    await save();
    await save();
    assert.equal((await state()).tasks.length, 6);
    assert.equal(Object.keys((await state()).logs).length, 1);
    await clickAction("dismissCoach");
    await clickAction("add");
    await field("title").fill("Keep this draft");
    await evaluatePage("window.kotsuBack()");
    await clickAction("continueEdit");
    assert.equal(await field("title").inputValue(), "Keep this draft");
    await field("time").fill("07:00");
    await field("remind").check();
    await save();
    assert.match(await element(".error").innerText(), /quiet hours/);
    await field("time").fill("08:00");
    await field("lead").selectOption("5");
    assert.match(await element("#muted").innerText(), /advance warning/);
    await clickAction("close");
    await clickAction("discard");
    await clickAction("settings");
    assert.match(await element(".policy").textContent(), /unencrypted/);
    await clickAction("close");
    await clickAction("nav", "progress");
    await clickAction("span", "28");
    assert.equal(await browserPage.locator(".dayTotal").count(), 28);
    await clickAction("nav", "today");
    const good = await state();
    await evaluatePage(
      "window.oldSave=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('Full')}",
    );
    await clickAction("toggle");
    assert.deepEqual(await state(), good);
    assert.match(await element(".warn").innerText(), /Couldn’t save/);
    await evaluatePage("Storage.prototype.setItem=window.oldSave");
    await clickAction("toggle");
    assert.equal(await evaluatePage("failed"), false);
    await browserPage.evaluate(() => localStorage.setItem("kotsukotsu-v1", "{broken"));
    await browserPage.reload();
    assert.equal(await evaluatePage("unreadable"), true);
    assert.equal(await evaluatePage("localStorage.getItem(storeKey)"), "{broken");
    await browserPage.evaluate((sourceText) => window.readBackup(sourceText), JSON.stringify(good));
    await clickAction("restore");
    assert.equal(await evaluatePage("unreadable"), false);
    await fit();
    await clickAction("add");
    await field("title").fill("Check tyres");
    await evaluatePage(
      "window.oldSave=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('Full')}",
    );
    await save();
    assert.equal(await field("title").inputValue(), "Check tyres");
    assert.match(await element(".error").innerText(), /edits are still here/);
    await evaluatePage("Storage.prototype.setItem=window.oldSave");
    await save();
    assert.equal((await state()).tasks.at(-1).title, "Check tyres");
    await browserPage.addInitScript(() => {
      window.requestCount = 0;
      window.Kotsu = {
        uses24HourClock: () => true,
        theme() {},
        allowed: () => false,
        cardAllowed: () => false,
        cardHidden: () => false,
        load: () => localStorage.getItem("kotsukotsu-v1"),
        request() {
          window.requestCount++;
        },
        save(sourceText) {
          localStorage.setItem("kotsukotsu-v1", sourceText);
          return true;
        },
        restore(sourceText) {
          window.didRestore = true;
          return this.save(sourceText);
        },
      };
    });
    await browserPage.reload();
    await evaluatePage(
      "plannerState.settings.card=true;plannerState.coach=false;readBackup(JSON.stringify(plannerState))",
    );
    await clickAction("restore");
    assert.equal(await evaluatePage("window.didRestore"), true);
    assert.equal(await evaluatePage("window.requestCount"), 1);
    assert.ok(await element(".coach [data-action=permission]").isVisible());
    await evaluatePage(
      "plannerState.coach=plannerState.tasks[0].id;plannerState.tasks[0].repeat='once';plannerState.tasks[0].start=addDays(today(),-2);render()",
    );
    assert.doesNotMatch(await element(".coach").textContent(), /Monday|Next on/);
    await evaluatePage("localStorage.clear()");
    await browserPage.reload();
    assert.equal((await state()).settings.clock24, true);
    await evaluatePage("plannerState.settings.clock24=false;persist()");
    await browserPage.reload();
    assert.equal((await state()).settings.clock24, false);
    assert.deepEqual(errors, []);
    console.log("Passed Comet UI workflows with isolated data and mobile viewports.");
  } catch (error) {
    console.log((await browserPage.locator("body").innerText()).slice(-800));
    require("node:fs").mkdirSync(".tools", {
      recursive: true,
    });
    await browserPage.screenshot({
      path: ".tools/test-failure.png",
    });
    throw error;
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
