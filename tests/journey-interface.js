"use strict";

const assert = require("node:assert/strict"),
  path = require("node:path"),
  fileSystem = require("node:fs");
const { launch } = require("./browser"),
  { pathToFileURL: fileAddress } = require("node:url");
const journeyModel = require("../app/assets/journey-model"),
  library = require("../app/assets/library");
(async () => {
  const browser = await launch();
  const browserPage = await browser.newPage({
    viewport: {
      width: 390,
      height: 820,
    },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  browserPage.on("pageerror", (error) => errors.push(error.message));
  browserPage.setDefaultTimeout(3800);
  let privateMode = false;
  const first = (selector) => browserPage.locator(selector).first();
  const evaluatePage = (inputText) => browserPage.evaluate(inputText);
  const actionName = (actionType, value = "") =>
    first(
      ':not([inert] *)[data-act="' + actionType + '"]' + (value ? '[data-v="' + value + '"]' : ""),
    ).click();
  const field = (milestone) => first('[name="' + milestone + '"]');
  const save = () => first('button[type="submit"]').click();
  const fit = async () =>
    assert.ok(
      await evaluatePage(
        "['#device','#page','.sheet','.inner'].every(selector=>!findElement(selector)||findElement(selector).scrollWidth<=findElement(selector).clientWidth+2)",
      ),
    );
  const shot = async (milestone) => {
    if (process.env.KOTSU_SHOTS && !privateMode) {
      fileSystem.mkdirSync(".tools/qa14", {
        recursive: true,
      });
      await browserPage.screenshot({
        path: ".tools/qa14/" + milestone + ".png",
      });
    }
  };
  const paste = async (sourceText) => {
    await browserPage.fill("#planRaw", sourceText);
    await browserPage.click("#planTextForm button");
  };
  try {
    await browserPage.goto(fileAddress(path.resolve("app/assets/index.html")).href);
    await actionName("guideSkip");
    const oldPlan = await evaluatePage("JSON.stringify(plannerState.tasks)");
    await actionName("view");
    await actionName("pace");
    await first('input[value="rest"]').check();
    await shot("pace");
    await save();
    assert.equal(await evaluatePage("pace()"), "rest");
    assert.equal(await evaluatePage("JSON.stringify(plannerState.tasks)"), oldPlan);
    assert.equal(await evaluatePage('lightToday({planSource:"fixed"})'), false);
    await evaluatePage("plannerState.pace.date=addDays(today(),-1);commit()");
    assert.equal(await evaluatePage("pace()"), "auto");
    await actionName("start");
    const taskKey = await evaluatePage("plannerState.focus.key");
    await actionName("extend");
    await actionName("holdTask");
    await fit();
    await browserPage.reload();
    assert.ok(await browserPage.evaluate((localTaskKey) => !!plannerState.logs[localTaskKey].held, taskKey));
    await actionName("start");
    const secondKey = await evaluatePage("plannerState.focus.key");
    assert.notEqual(taskKey, secondKey);
    await actionName("close");
    await actionName("start", taskKey);
    await actionName("switch");
    assert.equal(await evaluatePage("plannerState.focus.key"), taskKey);
    assert.ok(
      await browserPage.evaluate((localTaskKey) => !!plannerState.logs[localTaskKey].held, secondKey),
    );
    await actionName("finishSession");
    assert.equal(await evaluatePage("plannerState.focus.end"), 0);
    await shot("outcome");
    await actionName("continueSession");
    await evaluatePage("plannerState.focus.end=Date.now()-5;tick()");
    assert.equal(await evaluatePage("modal"), "outcome");
    await actionName("extend");
    await actionName("finishSession");
    await actionName("stop");
    assert.ok(
      await browserPage.evaluate((localTaskKey) => !closed(plannerState.logs[localTaskKey] || {}), taskKey),
    );
    await actionName("start", secondKey);
    await actionName("finishSession");
    await actionName("completeSession");
    await actionName("nav", "today");
    await shot("today");
    await actionName("jrPaths");
    await fit();
    await actionName("jrXP");
    await fit();
    await shot("xp");
    await actionName("jrBack");
    await actionName("jrProfile");
    await field("name").fill("Sora");
    await field("roles").fill("Maker, Reader");
    await save();
    await actionName("jrPresets");
    await actionName("jrPreset", "0");
    await actionName("jrTake");
    await fit();
    await shot("tree");
    const isIdentifier = async (index) =>
      evaluatePage("plannerState.journey.paths[0].nodes[" + index + "].id");
    await actionName("jrQuest", await isIdentifier(0));
    assert.equal(await browserPage.locator('[data-act="jrRecord"]').count(), 0);
    await actionName("jrBulk");
    await field("lines").fill("New research\nViva");
    await save();
    await actionName("jrQuest", await isIdentifier(11));
    await actionName("jrBulk");
    await field("lines").fill("Prepare\nRevise");
    await save();
    await actionName("jrQuest", await isIdentifier(13));
    await actionName("jrDone");
    await actionName("jrQuest", await isIdentifier(14));
    await actionName("jrDone");
    await actionName("jrDone");
    await actionName("jrQuest", await isIdentifier(12));
    await actionName("jrDone");
    assert.equal(await evaluatePage("Journey.earned(Journey.facts(plannerState,today())).length"), 0);
    await actionName("jrQuest", await isIdentifier(1));
    await actionName("jrEditQuest");
    await field("link").selectOption({
      index: 1,
    });
    await save();
    await actionName("jrBack");
    await fit();
    await shot("branch");
    await actionName("jrQuest", await isIdentifier(4));
    await actionName("jrEditQuest");
    await field("due").fill("2030-05-01");
    await save();
    await actionName("jrTree");
    await browserPage.fill("#jFind", "intermediate");
    assert.equal(await browserPage.locator("#jResults .jQuest").count(), 1);
    await actionName("jrQuest", await isIdentifier(4));
    assert.equal(await evaluatePage("plannerState.journey.paths[0].nodes[4].due"), "2030-05-01");
    for (const index of [2, 3, 1, 4, 6, 8, 9, 10, 7, 5]) {
      await evaluatePage("JourneyView.act('Quest',plannerState.journey.paths[0].nodes[" + index + "].id)");
      await actionName("jrDone");
    }
    await evaluatePage("JourneyView.act('Quest',plannerState.journey.paths[0].nodes[0].id)");
    assert.equal(await evaluatePage("Journey.facts(plannerState,today()).wins.length"), 0);
    await actionName("jrRecord");
    await save();
    assert.ok(await first(".error").isVisible());
    await field("proof").fill("Private result");
    await field("confirm").check();
    await save();
    assert.equal(await evaluatePage("Journey.facts(plannerState,today()).wins.length"), 1);
    await actionName("jrEquip");
    await fit();
    await shot("profile");
    await actionName("jrXP");
    await fit();
    await shot("practice");
    await actionName("jrBack");
    await actionName("jrTree");
    await actionName("jrShare");
    const shared = await first("#jCopy").inputValue();
    assert.ok(!shared.includes("2030-05-01"));
    assert.ok(!shared.includes("Private result"));
    assert.ok(!shared.includes("Sora"));
    assert.equal(journeyModel.parse(shared)[0].nodes.length, 15);
    await actionName("jrBack");
    await evaluatePage("window.kotsuBack()");
    await actionName("jrBook");
    await actionName("jrMemory");
    await field("text").fill("My year in my own words.");
    await save();
    await fit();
    await shot("chapter");
    await actionName("jrCopyStory");
    assert.match(await first("#jCopy").inputValue(), /my own words/);
    await actionName("jrBack");
    await actionName("jrTitles");
    await actionName("jrShelf");
    await browserPage.fill("#jSearch", "doctorate");
    await actionName("jrIdea");
    await save();
    assert.equal(await evaluatePage("plannerState.journey.paths.length"), 2);
    await actionName("jrRecord");
    await field("proof").fill("Evidence of conferral");
    await field("confirm").check();
    await save();
    await actionName("jrReopen");
    await actionName("jrDoReopen");
    await actionName("jrQuest", await evaluatePage("plannerState.journey.paths[1].nodes[0].id"));
    await actionName("jrRemove");
    await actionName("jrDoRemove");
    assert.equal(await evaluatePage("plannerState.journey.paths[1].nodes.length"), 0);
    await actionName("jrBack");
    await actionName("jrNewPath");
    await field("name").fill("Weekend <art>");
    await save();
    await actionName("jrNewQuest");
    await field("name").fill("One drawing");
    await field("challenge").fill("Draw one animal");
    await save();
    await fit();
    await actionName("jrBack");
    await actionName("jrGoal");
    await field("name").fill("Solo show");
    await field("title").fill("Artist");
    await field("challenge").fill("Present an exhibition");
    await save();
    assert.equal(await evaluatePage("plannerState.journey.paths[2].nodes[1].within"), 0);
    assert.equal(await browserPage.locator('[data-act="jrRecord"]').count(), 0);
    await actionName("close");
    const old = await evaluatePage("savedText");
    await evaluatePage("localStorage.clear()");
    await browserPage.reload();
    await actionName("bring");
    await paste(shared);
    await actionName("jrAccept");
    await browserPage.reload();
    assert.equal(await evaluatePage("plannerState.journey.paths[0].nodes.length"), 15);
    assert.equal(await evaluatePage("Journey.facts(plannerState,today()).wins.length"), 0);
    await browserPage.evaluate((plannerData) => readBackup(plannerData), old);
    await actionName("restore");
    assert.ok(await evaluatePage("validBackup(plannerState)"));
    assert.equal(await evaluatePage("plannerState.journey.paths.length"), 3);
    await evaluatePage(
      "plannerState.settings.plain=true;plannerState.settings.large=true;plannerState.settings.dark=true;commit();go('progress')",
    );
    await browserPage.setViewportSize({
      width: 320,
      height: 650,
    });
    await actionName("jrPaths");
    await fit();
    await actionName("jrTree");
    await fit();
    await actionName("jrQuest");
    await fit();
    await actionName("jrBack");
    await actionName("jrBack");
    await actionName("jrProfile");
    await field("plain").check();
    await save();
    await actionName("jrTitles");
    await fit();
    await actionName("jrBook");
    await fit();
    await actionName("close");
    const sample = journeyModel.share(library.paths[1]);
    await evaluatePage("importPlan()");
    await paste(sample);
    await actionName("jrBack");
    await browserPage.click("#planTextForm button");
    await actionName("jrAccept");
    await actionName("undo");
    assert.equal(await evaluatePage("plannerState.journey.paths.length"), 3);
    const proposal = JSON.stringify({
      format: journeyModel.format,
      paths: [
        {
          name: "Archive",
          nodes: [
            {
              name: "Prior course",
              title: "Scholar",
              challenge: "Finish a course",
              proposal: {
                date: "2017",
                evidence: "Prior learning",
              },
            },
            {
              name: "Prior job",
              title: "Tutor",
              challenge: "Teach",
              proposal: {
                date: "2018-11",
                evidence: "Teacher",
              },
            },
          ],
        },
      ],
    });
    await evaluatePage("importPlan()");
    await paste(proposal);
    await field("attest").check();
    await first('[name="achievement"]').uncheck();
    assert.equal(await field("attest").isChecked(), false);
    await field("attest").check();
    await actionName("jrAccept");
    assert.equal(await evaluatePage("Journey.facts(plannerState,today(),'2018').wins.length"), 1);
    assert.equal(await evaluatePage("Journey.facts(plannerState,today(),'2017').wins.length"), 0);
    assert.equal(await evaluatePage("Journey.facts(plannerState,today(),'2018-11').wins.length"), 1);
    assert.equal(
      await evaluatePage("Journey.share(plannerState.journey.paths.at(-1)).includes('Teacher')"),
      false,
    );
    await evaluatePage("plannerState.journey.plain=false;commit();JourneyView.act('Titles')");
    await actionName("jrEarlier");
    await fit();
    assert.equal(await browserPage.locator('[name="keep"]:checked').count(), 0);
    await field("keep").check();
    await save();
    assert.equal(await evaluatePage("Journey.earned(Journey.facts(plannerState,today())).length"), 2);
    await actionName("close");
    await evaluatePage("go('today')");
    await fit();
    await evaluatePage("plannerState.settings.hideJourney=true;commit()");
    assert.equal(await browserPage.locator('[data-act="jrPaths"]').count(), 0);
    for (const input of process.argv.slice(2)) {
      privateMode = true;
      await evaluatePage("localStorage.clear()");
      await browserPage.reload();
      await actionName("guideBlank");
      await actionName("nav", "progress");
      await actionName("jrPaths");
      await actionName("jrImport");
      const sourceText = fileSystem.readFileSync(input, "utf8");
      await paste(sourceText);
      await browserPage.waitForSelector('[data-act="jrAccept"]');
      await fit();
      const milestone = await browserPage.locator('[name="pathChoice"]:checked').count();
      assert.ok(milestone > 0);
      const hasRecords = (await browserPage.locator('[name="attest"]').count()) > 0;
      const proposed = await browserPage.locator('[name="achievement"]:checked:not(:disabled)').count();
      if (hasRecords) await field("attest").check();
      await actionName("jrAccept");
      await browserPage.reload();
      assert.ok(await evaluatePage("validBackup(plannerState)"));
      assert.equal(await evaluatePage("Journey.facts(plannerState,today()).wins.length"), proposed);
      assert.equal(await evaluatePage("plannerState.journey.paths.length"), milestone);
      await evaluatePage("importPlan()");
      await paste(sourceText);
      await browserPage.waitForSelector('[data-act="jrAccept"]');
      assert.ok(await first('[data-act="jrAccept"]').isDisabled());
      console.log(
        "Private import passed review, save and duplicate checks.",
        milestone,
        "selected paths",
        proposed,
        "approved proposals",
      );
    }
    assert.deepEqual(errors, []);
    console.log(
      "Passed pause, switch, finish, journey, proof, tree exchange, backup, layout and biography checks.",
    );
  } catch (error) {
    if (!privateMode)
      console.log(
        await evaluatePage("modal"),
        (await browserPage.locator("body").innerText()).slice(-275),
        errors,
      );
    throw error;
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
