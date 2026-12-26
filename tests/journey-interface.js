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
  const evaluatePage = (expression) => browserPage.evaluate(expression);
  const clickAction = (actionType, value = "") =>
    first(
      ':not([inert] *)[data-action="' + actionType + '"]' + (value ? '[data-value="' + value + '"]' : ""),
    ).click();
  const field = (fieldName) => first('[name="' + fieldName + '"]');
  const save = () => first('button[type="submit"]').click();
  const fit = async () =>
    assert.ok(
      await evaluatePage(
        "['#device','#page','.sheet','.inner'].every(selector=>!findElement(selector)||findElement(selector).scrollWidth<=findElement(selector).clientWidth+2)",
      ),
    );
  const shot = async (screenshotName) => {
    if (process.env.KOTSU_SHOTS && !privateMode) {
      fileSystem.mkdirSync(".tools/journey-screenshots", {
        recursive: true,
      });
      await browserPage.screenshot({
        path: ".tools/journey-screenshots/" + screenshotName + ".png",
      });
    }
  };
  const paste = async (sourceText) => {
    await browserPage.fill("#planRaw", sourceText);
    await browserPage.click("#planTextForm button");
  };
  try {
    await browserPage.goto(fileAddress(path.resolve("app/assets/index.html")).href);
    await clickAction("guideSkip");
    const oldPlan = await evaluatePage("JSON.stringify(plannerState.tasks)");
    await clickAction("view");
    await clickAction("pace");
    await first('input[value="rest"]').check();
    await shot("pace");
    await save();
    assert.equal(await evaluatePage("pace()"), "rest");
    assert.equal(await evaluatePage("JSON.stringify(plannerState.tasks)"), oldPlan);
    assert.equal(await evaluatePage('lightToday({planSource:"fixed"})'), false);
    await evaluatePage("plannerState.pace.date=addDays(today(),-1);commit()");
    assert.equal(await evaluatePage("pace()"), "auto");
    await clickAction("start");
    const taskKey = await evaluatePage("plannerState.focus.key");
    await clickAction("extend");
    await clickAction("holdTask");
    await fit();
    await browserPage.reload();
    assert.ok(await browserPage.evaluate((sessionKey) => !!plannerState.logs[sessionKey].held, taskKey));
    await clickAction("start");
    const secondKey = await evaluatePage("plannerState.focus.key");
    assert.notEqual(taskKey, secondKey);
    await clickAction("close");
    await clickAction("start", taskKey);
    await clickAction("switch");
    assert.equal(await evaluatePage("plannerState.focus.key"), taskKey);
    assert.ok(await browserPage.evaluate((sessionKey) => !!plannerState.logs[sessionKey].held, secondKey));
    await clickAction("finishSession");
    assert.equal(await evaluatePage("plannerState.focus.end"), 0);
    await shot("outcome");
    await clickAction("continueSession");
    await evaluatePage("plannerState.focus.end=Date.now()-5;tick()");
    assert.equal(await evaluatePage("modal"), "outcome");
    await clickAction("extend");
    await clickAction("finishSession");
    await clickAction("stop");
    assert.ok(
      await browserPage.evaluate((sessionKey) => !closed(plannerState.logs[sessionKey] || {}), taskKey),
    );
    await clickAction("start", secondKey);
    await clickAction("finishSession");
    await clickAction("completeSession");
    await clickAction("nav", "today");
    await shot("today");
    await clickAction("journey:Paths");
    await fit();
    await clickAction("journey:Experience");
    await fit();
    await shot("xp");
    await clickAction("journey:Back");
    await clickAction("journey:Profile");
    await field("name").fill("Sora");
    await field("roles").fill("Maker, Reader");
    await save();
    await clickAction("journey:Presets");
    await clickAction("journey:Preset", "0");
    await clickAction("journey:Take");
    await fit();
    await shot("tree");
    const milestoneIdentifier = async (index) =>
      evaluatePage("plannerState.journey.paths[0].nodes[" + index + "].id");
    await clickAction("journey:Quest", await milestoneIdentifier(0));
    assert.equal(await browserPage.locator('[data-action="journey:Record"]').count(), 0);
    await clickAction("journey:Bulk");
    await field("lines").fill("New research\nViva");
    await save();
    await clickAction("journey:Quest", await milestoneIdentifier(11));
    await clickAction("journey:Bulk");
    await field("lines").fill("Prepare\nRevise");
    await save();
    await clickAction("journey:Quest", await milestoneIdentifier(13));
    await clickAction("journey:Done");
    await clickAction("journey:Quest", await milestoneIdentifier(14));
    await clickAction("journey:Done");
    await clickAction("journey:Done");
    await clickAction("journey:Quest", await milestoneIdentifier(12));
    await clickAction("journey:Done");
    assert.equal(await evaluatePage("Journey.earned(Journey.facts(plannerState,today())).length"), 0);
    await clickAction("journey:Quest", await milestoneIdentifier(1));
    await clickAction("journey:EditQuest");
    await field("link").selectOption({
      index: 1,
    });
    await save();
    await clickAction("journey:Back");
    await fit();
    await shot("branch");
    await clickAction("journey:Quest", await milestoneIdentifier(4));
    await clickAction("journey:EditQuest");
    await field("due").fill("2030-05-01");
    await save();
    await clickAction("journey:Tree");
    await browserPage.fill("#journeyFind", "intermediate");
    assert.equal(await browserPage.locator("#journeyResults .journeyQuest").count(), 1);
    await clickAction("journey:Quest", await milestoneIdentifier(4));
    assert.equal(await evaluatePage("plannerState.journey.paths[0].nodes[4].due"), "2030-05-01");
    for (const index of [2, 3, 1, 4, 6, 8, 9, 10, 7, 5]) {
      await evaluatePage(
        "JourneyView.handleAction('Quest',plannerState.journey.paths[0].nodes[" + index + "].id)",
      );
      await clickAction("journey:Done");
    }
    await evaluatePage("JourneyView.handleAction('Quest',plannerState.journey.paths[0].nodes[0].id)");
    assert.equal(await evaluatePage("Journey.facts(plannerState,today()).wins.length"), 0);
    await clickAction("journey:Record");
    await save();
    assert.ok(await first(".error").isVisible());
    await field("proof").fill("Private result");
    await field("confirm").check();
    await save();
    assert.equal(await evaluatePage("Journey.facts(plannerState,today()).wins.length"), 1);
    await clickAction("journey:Equip");
    await fit();
    await shot("profile");
    await clickAction("journey:Experience");
    await fit();
    await shot("practice");
    await clickAction("journey:Back");
    await clickAction("journey:Tree");
    await clickAction("journey:Share");
    const shared = await first("#journeyCopy").inputValue();
    assert.ok(!shared.includes("2030-05-01"));
    assert.ok(!shared.includes("Private result"));
    assert.ok(!shared.includes("Sora"));
    assert.equal(journeyModel.parse(shared)[0].nodes.length, 15);
    await clickAction("journey:Back");
    await evaluatePage("window.kotsuBack()");
    await clickAction("journey:Book");
    await clickAction("journey:Memory");
    await field("text").fill("My year in my own words.");
    await save();
    await fit();
    await shot("chapter");
    await clickAction("journey:CopyStory");
    assert.match(await first("#journeyCopy").inputValue(), /my own words/);
    await clickAction("journey:Back");
    await clickAction("journey:Titles");
    await clickAction("journey:Shelf");
    await browserPage.fill("#journeySearch", "doctorate");
    await clickAction("journey:Idea");
    await save();
    assert.equal(await evaluatePage("plannerState.journey.paths.length"), 2);
    await clickAction("journey:Record");
    await field("proof").fill("Evidence of conferral");
    await field("confirm").check();
    await save();
    await clickAction("journey:Reopen");
    await clickAction("journey:DoReopen");
    await clickAction("journey:Quest", await evaluatePage("plannerState.journey.paths[1].nodes[0].id"));
    await clickAction("journey:Remove");
    await clickAction("journey:DoRemove");
    assert.equal(await evaluatePage("plannerState.journey.paths[1].nodes.length"), 0);
    await clickAction("journey:Back");
    await clickAction("journey:NewPath");
    await field("name").fill("Weekend <art>");
    await save();
    await clickAction("journey:NewQuest");
    await field("name").fill("One drawing");
    await field("challenge").fill("Draw one animal");
    await save();
    await fit();
    await clickAction("journey:Back");
    await clickAction("journey:Goal");
    await field("name").fill("Solo show");
    await field("title").fill("Artist");
    await field("challenge").fill("Present an exhibition");
    await save();
    assert.equal(await evaluatePage("plannerState.journey.paths[2].nodes[1].within"), 0);
    assert.equal(await browserPage.locator('[data-action="journey:Record"]').count(), 0);
    await clickAction("close");
    const old = await evaluatePage("savedText");
    await evaluatePage("localStorage.clear()");
    await browserPage.reload();
    await clickAction("bring");
    await paste(shared);
    await clickAction("journey:Accept");
    await browserPage.reload();
    assert.equal(await evaluatePage("plannerState.journey.paths[0].nodes.length"), 15);
    assert.equal(await evaluatePage("Journey.facts(plannerState,today()).wins.length"), 0);
    await browserPage.evaluate((previousState) => readBackup(previousState), old);
    await clickAction("restore");
    assert.ok(await evaluatePage("validBackup(plannerState)"));
    assert.equal(await evaluatePage("plannerState.journey.paths.length"), 3);
    await evaluatePage(
      "plannerState.settings.plain=true;plannerState.settings.large=true;plannerState.settings.dark=true;commit();go('progress')",
    );
    await browserPage.setViewportSize({
      width: 320,
      height: 650,
    });
    await clickAction("journey:Paths");
    await fit();
    await clickAction("journey:Tree");
    await fit();
    await clickAction("journey:Quest");
    await fit();
    await clickAction("journey:Back");
    await clickAction("journey:Back");
    await clickAction("journey:Profile");
    await field("plain").check();
    await save();
    await clickAction("journey:Titles");
    await fit();
    await clickAction("journey:Book");
    await fit();
    await clickAction("close");
    const sample = journeyModel.share(library.paths[1]);
    await evaluatePage("importPlan()");
    await paste(sample);
    await clickAction("journey:Back");
    await browserPage.click("#planTextForm button");
    await clickAction("journey:Accept");
    await clickAction("undo");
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
    await clickAction("journey:Accept");
    assert.equal(await evaluatePage("Journey.facts(plannerState,today(),'2018').wins.length"), 1);
    assert.equal(await evaluatePage("Journey.facts(plannerState,today(),'2017').wins.length"), 0);
    assert.equal(await evaluatePage("Journey.facts(plannerState,today(),'2018-11').wins.length"), 1);
    assert.equal(
      await evaluatePage("Journey.share(plannerState.journey.paths.at(-1)).includes('Teacher')"),
      false,
    );
    await evaluatePage("plannerState.journey.plain=false;commit();JourneyView.handleAction('Titles')");
    await clickAction("journey:Earlier");
    await fit();
    assert.equal(await browserPage.locator('[name="keep"]:checked').count(), 0);
    await field("keep").check();
    await save();
    assert.equal(await evaluatePage("Journey.earned(Journey.facts(plannerState,today())).length"), 2);
    await clickAction("close");
    await evaluatePage("go('today')");
    await fit();
    await evaluatePage("plannerState.settings.hideJourney=true;commit()");
    assert.equal(await browserPage.locator('[data-action="journey:Paths"]').count(), 0);
    for (const input of process.argv.slice(2)) {
      privateMode = true;
      await evaluatePage("localStorage.clear()");
      await browserPage.reload();
      await clickAction("guideBlank");
      await clickAction("nav", "progress");
      await clickAction("journey:Paths");
      await clickAction("journey:Import");
      const sourceText = fileSystem.readFileSync(input, "utf8");
      await paste(sourceText);
      await browserPage.waitForSelector('[data-action="journey:Accept"]');
      await fit();
      const selectedPathCount = await browserPage.locator('[name="pathChoice"]:checked').count();
      assert.ok(selectedPathCount > 0);
      const hasRecords = (await browserPage.locator('[name="attest"]').count()) > 0;
      const proposed = await browserPage.locator('[name="achievement"]:checked:not(:disabled)').count();
      if (hasRecords) await field("attest").check();
      await clickAction("journey:Accept");
      await browserPage.reload();
      assert.ok(await evaluatePage("validBackup(plannerState)"));
      assert.equal(await evaluatePage("Journey.facts(plannerState,today()).wins.length"), proposed);
      assert.equal(await evaluatePage("plannerState.journey.paths.length"), selectedPathCount);
      await evaluatePage("importPlan()");
      await paste(sourceText);
      await browserPage.waitForSelector('[data-action="journey:Accept"]');
      assert.ok(await first('[data-action="journey:Accept"]').isDisabled());
      console.log(
        "Private import passed review, save and duplicate checks.",
        selectedPathCount,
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
