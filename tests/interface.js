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
  const actionName = (actionType, localValue = "") =>
    element(
      ':not([inert] *)[data-act="' + actionType + '"]' + (localValue ? '[data-v="' + localValue + '"]' : ""),
    ).click();
  const field = (count) => element('[name="' + count + '"]');
  const save = () => element('button[type="submit"]').click();
  const value = (plannerData) => browserPage.evaluate(plannerData);
  const state = () => value("JSON.parse(localStorage.getItem(storeKey))");
  const fit = async () => {
    let overflow = await value(
      "Array.from(document.querySelectorAll('#device,#page,.sheet,.inner,#tabs')).filter(element=>element.scrollWidth>element.clientWidth+2).map(element=>[element.id,element.className,element.scrollWidth,element.clientWidth])",
    );
    assert.deepEqual(overflow, []);
  };
  try {
    await browserPage.goto(fileAddress(path.resolve("app/assets/index.html")).href);
    assert.equal((await state()).tasks.length, 5);
    await actionName("guideBlank");
    assert.equal((await state()).tasks.length, 0);
    assert.equal((await state()).settings.card, false);
    await browserPage.reload();
    assert.equal(await value("modal"), "");
    await actionName("settings");
    await actionName("guide");
    assert.equal(await browserPage.locator('[data-act="guideBlank"]').count(), 0);
    await value("localStorage.clear()");
    await browserPage.reload();
    await actionName("guideSkip");
    await browserPage.reload();
    assert.equal(await value("modal"), "");
    await actionName("samples");
    await actionName("removeAsk");
    await actionName("remove");
    assert.equal((await state()).tasks.length, 0);
    await actionName("nav", "areas");
    await actionName("areaedit");
    await field("name").fill("Café & evening shifts");
    await field("goal").fill("4");
    await field("why").fill("A steadier start");
    await save();
    await actionName("add");
    await field("title").fill("Set up <counter>");
    await field("repeat").selectOption("weekly");
    await field("mini").fill("Pick up the keys");
    await field("cue").fill("Once inside");
    await field("steps").fill("Turn lights on\nCheck milk");
    await field("time").fill("09:15");
    await save();
    await actionName("nav", "today");
    await fit();
    assert.ok((await browserPage.locator("body").innerText()).includes("Set up <counter>"));
    await actionName("start");
    await actionName("pause");
    await actionName("focusStep");
    await actionName("extend");
    let plannerData = await state();
    assert.ok(plannerData.focus.left > 800000);
    await browserPage.reload();
    await actionName("resume");
    assert.ok((await browserPage.locator(".focusCue").innerText()).includes("Check milk"));
    await actionName("park");
    await field("text").fill("Reorder supplies");
    await save();
    assert.equal(await value("plannerState.journal[today()].text"), "Reorder supplies");
    await actionName("finishSession");
    await actionName("completeSession");
    await actionName("undo");
    await actionName("resume");
    await actionName("stop");
    await actionName("detail");
    await actionName("pattern");
    await fit();
    await actionName("close");
    await actionName("detail");
    await actionName("reschedule");
    await actionName("later", "30");
    await field("date").fill(await value("today()"));
    await save();
    await actionName("detail");
    await actionName("tiny");
    await actionName("nav", "progress");
    await actionName("story");
    await actionName("close");
    await actionName("journal");
    await browserPage.locator('[name="energy"][value="low"]').check();
    await field("text").fill("Putting the keys by the door helped");
    await save();
    await actionName("span", "28");
    await fit();
    assert.equal(await value("results(plannerState,'',today()).small"), 1);
    await actionName("nav", "plan");
    await actionName("mode", "routines");
    await actionName("edit");
    await actionName("pauseTask");
    await actionName("edit");
    await actionName("pauseTask");
    await actionName("edit");
    await actionName("archive");
    assert.equal((await state()).tasks[0].archived, true);
    await browserPage.locator("summary").click();
    await actionName("edit");
    await actionName("archive");
    assert.equal((await state()).tasks[0].archived, false);
    const previous = await state();
    await browserPage.evaluate(() => window.readBackup('{"version":1}'));
    assert.deepEqual(await state(), previous);
    await browserPage.evaluate(() => window.readBackup(JSON.stringify(initial())));
    await actionName("restore");
    assert.equal((await state()).tasks.length, 5);
    await actionName("settings");
    for (let taskKey of ["large", "dark", "plain", "clock24", "single", "hideTimer"])
      await field(taskKey).check();
    await save();
    await browserPage.setViewportSize({
      width: 330,
      height: 675,
    });
    for (let routine of ["today", "plan", "areas", "progress"]) {
      await actionName("nav", routine);
      await fit();
      await actionName("add");
      await fit();
      await actionName("close");
    }
    await actionName("nav", "today");
    await actionName("start");
    await fit();
    assert.equal(await browserPage.locator(".dial .timer").textContent(), "In focus");
    await actionName("stop");
    await actionName("showall");
    await actionName("detail");
    await actionName("skip");
    assert.equal(
      await value("Object.values(plannerState.logs).filter(entry=>entry.status==='skip').length"),
      1,
    );
    await browserPage.evaluate(() => {
      localStorage.clear();
    });
    await browserPage.reload();
    await fit();
    await actionName("guidePick", "2");
    await fit();
    await field("title").fill("Review <notes>");
    await field("repeat").selectOption("weekly");
    await fit();
    await browserPage.locator("#weekdays input:checked").uncheck();
    await save();
    assert.match(await element(".error").innerText(), /Pick at least one day/);
    for (const calendarDay of [2, 6])
      await browserPage.locator('#weekdays input[value="' + calendarDay + '"]').check();
    await save();
    await actionName("guideBack");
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
    await actionName("dismissCoach");
    await browserPage.reload();
    assert.equal(await value("modal"), "");
    await actionName("settings");
    await actionName("guide");
    await actionName("guideKeep");
    await save();
    assert.equal((await state()).tasks.length, 1);
    assert.equal(await value("validBackup(plannerState)"), true);
    await browserPage.evaluate(() => {
      let localPlannerData = initial();
      localPlannerData.logs[localPlannerData.tasks[1].id + "@" + today()] = {
        status: "done",
        area: "home",
        title: "Kitchen",
      };
      localStorage.setItem(storeKey, JSON.stringify(localPlannerData));
    });
    await browserPage.reload();
    await actionName("guidePick", "own");
    await field("title").fill("Pack bag");
    await save();
    await save();
    assert.equal((await state()).tasks.length, 6);
    assert.equal(Object.keys((await state()).logs).length, 1);
    await actionName("dismissCoach");
    await actionName("add");
    await field("title").fill("Keep this draft");
    await value("window.kotsuBack()");
    await actionName("continueEdit");
    assert.equal(await field("title").inputValue(), "Keep this draft");
    await field("time").fill("07:00");
    await field("remind").check();
    await save();
    assert.match(await element(".error").innerText(), /quiet hours/);
    await field("time").fill("08:00");
    await field("lead").selectOption("5");
    assert.match(await element("#muted").innerText(), /advance warning/);
    await actionName("close");
    await actionName("discard");
    await actionName("settings");
    assert.match(await element(".policy").textContent(), /unencrypted/);
    await actionName("close");
    await actionName("nav", "progress");
    await actionName("span", "28");
    assert.equal(await browserPage.locator(".dayTotal").count(), 28);
    await actionName("nav", "today");
    const good = await state();
    await value(
      "window.oldSave=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('Full')}",
    );
    await actionName("toggle");
    assert.deepEqual(await state(), good);
    assert.match(await element(".warn").innerText(), /Couldn’t save/);
    await value("Storage.prototype.setItem=window.oldSave");
    await actionName("toggle");
    assert.equal(await value("failed"), false);
    await browserPage.evaluate(() => localStorage.setItem("kotsukotsu-v1", "{broken"));
    await browserPage.reload();
    assert.equal(await value("unreadable"), true);
    assert.equal(await value("localStorage.getItem(storeKey)"), "{broken");
    await browserPage.evaluate((sourceText) => window.readBackup(sourceText), JSON.stringify(good));
    await actionName("restore");
    assert.equal(await value("unreadable"), false);
    await fit();
    await actionName("add");
    await field("title").fill("Check tyres");
    await value(
      "window.oldSave=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error('Full')}",
    );
    await save();
    assert.equal(await field("title").inputValue(), "Check tyres");
    assert.match(await element(".error").innerText(), /edits are still here/);
    await value("Storage.prototype.setItem=window.oldSave");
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
    await value(
      "plannerState.settings.card=true;plannerState.coach=false;readBackup(JSON.stringify(plannerState))",
    );
    await actionName("restore");
    assert.equal(await value("window.didRestore"), true);
    assert.equal(await value("window.requestCount"), 1);
    assert.ok(await element(".coach [data-act=permission]").isVisible());
    await value(
      "plannerState.coach=plannerState.tasks[0].id;plannerState.tasks[0].repeat='once';plannerState.tasks[0].start=addDays(today(),-2);render()",
    );
    assert.doesNotMatch(await element(".coach").textContent(), /Monday|Next on/);
    await value("localStorage.clear()");
    await browserPage.reload();
    assert.equal((await state()).settings.clock24, true);
    await value("plannerState.settings.clock24=false;persist()");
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
