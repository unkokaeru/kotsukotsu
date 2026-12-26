"use strict";

const test = require("node:test"),
  assert = require("node:assert/strict");
const journeyModel = require("../app/assets/journey-model"),
  library = require("../app/assets/library"),
  plannerModel = require("../app/assets/model");
const { format } = journeyModel;
let sequence = 0;
const createIdentifier = () => "q" + ++sequence,
  get = () => journeyModel.merge(undefined, library.paths, createIdentifier);
test("all starter trees are valid and every library idea has a unique criterion and title", () => {
  const journeyData = get();
  assert.equal(journeyData.paths.length, 8);
  const rows = [
    ...library.paths.flatMap((journeyPath) =>
      journeyPath.nodes.filter((milestone) => milestone.kind === "title"),
    ),
    ...library.titles,
  ];
  assert.equal(rows.length, 32);
  assert.equal(new Set(rows.map((item) => item.title)).size, 32);
  assert.ok(rows.every((milestone) => milestone.name && milestone.challenge && milestone.title));
  for (const journeyPath of library.paths) {
    assert.equal(journeyPath.nodes[0].kind, "title");
    assert.ok(
      journeyPath.nodes
        .slice(1)
        .every(
          (milestone) =>
            journeyModel.step(milestone) && !milestone.title && Number.isInteger(milestone.within),
        ),
    );
  }
  assert.ok(journeyModel.valid(journeyData));
  assert.throws(() => journeyModel.merge(journeyData, library.paths, createIdentifier), /already/);
});
test("sharing is a projection that cannot carry private evidence or status", () => {
  const journeyData = get(),
    journeyPath = journeyData.paths[1],
    milestone = journeyPath.nodes[2];
  Object.assign(milestone, {
    context: "PRIVATE",
    proof: "PRIVATE",
    when: "2024-03-01",
    link: "PRIVATE",
    target: 7,
  });
  const output = journeyModel.share(journeyPath);
  for (const taskKey of ["PRIVATE", "2024-03-01", milestone.id])
    assert.ok(!output.includes('"' + taskKey + '"'));
  const imported = journeyModel.merge(undefined, journeyModel.parse(output), createIdentifier);
  assert.equal(imported.paths[0].nodes[2].target, 7);
  assert.equal(imported.paths[0].nodes[2].when, undefined);
  assert.notEqual(imported.paths[0].id, journeyPath.id);
  assert.throws(
    () =>
      journeyModel.parse(
        JSON.stringify({
          format,
          paths: [journeyPath],
        }),
      ),
    /Results/,
  );
});
test("invalid journeys, cycles and results are rejected, including malformed backups", () => {
  const journeyPath = library.paths[0];
  for (const patch of [
    {
      after: 1,
    },
    {
      after: -1,
    },
    {
      when: "2021-01-01",
    },
    {
      proof: "invalid",
    },
    {
      id: "__proto__",
    },
    {
      target: 0,
    },
    {
      name: "",
    },
    {
      link: "id",
    },
    {
      title: "x".repeat(81),
    },
  ]) {
    assert.throws(() =>
      journeyModel.parse(
        JSON.stringify({
          format,
          paths: [
            {
              ...journeyPath,
              nodes: [
                {
                  ...journeyPath.nodes[0],
                  ...patch,
                },
              ],
            },
          ],
        }),
      ),
    );
  }
  const plannerData = plannerModel.initial(true);
  assert.ok(plannerModel.validBackup(plannerData));
  plannerData.journey = get();
  assert.ok(plannerModel.validBackup(plannerData));
  plannerData.journey.paths[0].nodes[2].id = plannerData.journey.paths[0].id;
  assert.equal(plannerModel.validBackup(plannerData), false);
  plannerData.journey = get();
  plannerData.journey.paths[0].nodes[0].when = "2022-02-29";
  assert.equal(plannerModel.validBackup(plannerData), false);
  plannerData.journey = get();
  plannerData.journey.paths[0].nodes[0].when = "2022-02-28";
  assert.equal(plannerModel.validBackup(plannerData), false);
  plannerData.journey.paths[0].nodes[0].proof = "Recorded result";
  assert.equal(plannerModel.validBackup(plannerData), false);
  for (const milestone of plannerData.journey.paths[0].nodes)
    Object.assign(milestone, {
      when: "2022-02-28",
      proof: "Complete",
    });
  assert.ok(plannerModel.validBackup(JSON.parse(JSON.stringify(plannerData))));
});
test("removing a branch keeps the remaining parents correctly indexed", () => {
  const journeyPath = get().paths[0];
  const nodes = journeyModel.removeNode(journeyPath, 1);
  assert.equal(nodes[1].within, 0);
  assert.equal(nodes[2].within, 0);
  assert.equal(nodes[5].within, 4);
  assert.ok(
    journeyModel.valid({
      ...journeyModel.blank(),
      paths: [
        {
          ...journeyPath,
          nodes,
        },
      ],
    }),
  );
});
test("biography is bounded by the period and updates after undo, without journal leakage", () => {
  const plannerData = plannerModel.initial(true);
  plannerData.journey = get();
  const milestone = plannerData.journey.paths[0].nodes[0];
  Object.assign(milestone, {
    when: "2026-01-08",
    proof: "Private URL",
    link: "t1",
  });
  plannerData.journal["2026-01-03"] = {
    text: "Private journal",
    energy: "low",
  };
  plannerData.journey.chapters["2026"] = "My own words.";
  for (const calendarDay of ["2025-12-31", "2026-01-01", "2026-01-12", "2026-02-01", "2027-05-01"])
    plannerData.logs["t1@" + calendarDay] = {
      title: "Study",
      status: "mini",
      area: "study",
    };
  const journeyFacts = journeyModel.facts(plannerData, "2026-12-12", "2026");
  assert.equal(journeyFacts.counts.get("t1"), 3);
  assert.equal(journeyFacts.small, 3);
  assert.equal(journeyFacts.wins.length, 1);
  assert.equal(journeyFacts.comeBack, "2026-01-12");
  const story = journeyModel.prose(plannerData, "2026", "2026-12-12").join(" ");
  assert.match(story, /My own words/);
  assert.doesNotMatch(story, /Private/);
  assert.ok(story.includes(milestone.name));
  assert.equal(journeyModel.facts(plannerData, "2026-12-12", "2026-01").days.length, 2);
  delete plannerData.logs["t1@2026-01-12"];
  delete milestone.when;
  assert.equal(journeyModel.facts(plannerData, "2026-12-12", "2026-01").days.length, 1);
  assert.equal(journeyModel.facts(plannerData, "2026-12-12", "2026").wins.length, 0);
  assert.equal(
    journeyModel.prose(plannerData, "2026-01", "2026-12-12").join("").includes(milestone.name),
    false,
  );
});
test("practice alone never grants a credential or projects an earned record", () => {
  const plannerData = plannerModel.initial(true);
  plannerData.journey = get();
  for (let index = 0; index < 110; index++)
    plannerData.logs["x@" + plannerModel.addDays("2023-01-01", index)] = {
      title: "Study",
      status: "done",
      area: "study",
    };
  const journeyFacts = journeyModel.facts(plannerData, "2026-12-12");
  assert.equal(journeyFacts.wins.length, 0);
  assert.equal(journeyModel.earned(journeyFacts).length, 0);
  assert.equal(journeyModel.experience(plannerData, journeyFacts, "2026-12-12").total, 1100);
});
test("proposals and matching hints are private and cannot award items without review", () => {
  const journeyPath = {
    name: "Languages",
    optional: true,
    nodes: [
      {
        name: "Play",
        title: "Friend",
        challenge: "Play",
        proposal: {
          date: "2019-08",
          evidence: "A private note",
        },
        routine: "Piano",
      },
    ],
  };
  const routine = {
    title: "piano",
    id: "xx",
  };
  const journeyData = journeyModel.merge(null, [journeyPath], createIdentifier, [routine]);
  assert.equal(journeyData.paths[0].nodes[0].when, undefined);
  assert.equal(journeyData.paths[0].nodes[0].link, "xx");
  assert.equal(
    journeyModel.merge(null, [journeyPath], createIdentifier, [routine, routine]).paths[0].nodes[0].link,
    "",
  );
  assert.doesNotMatch(journeyModel.share(journeyData.paths[0]), /Piano|private note|proposal/);
  assert.ok(["2026", "2026-04", "2024-02-29", "undated"].every(journeyModel.recordDate));
  assert.ok(["2026-02-29", "2026-13", "NaN", "201"].every((item) => !journeyModel.recordDate(item)));
  journeyPath.nodes[0].proposal.date = "2024-13";
  assert.throws(() => journeyModel.merge(null, [journeyPath], createIdentifier));
});
test("held sessions are validated and do not take over the next slot", () => {
  const plannerData = plannerModel.initial(),
    routine = plannerData.tasks[0],
    taskKey = routine.id + "@" + plannerModel.today(),
    checkIn = (plannerData.logs[taskKey] = {
      held: {
        duration: 5000,
        left: 1250,
      },
    });
  assert.ok(plannerModel.validBackup(plannerData));
  assert.notEqual(
    plannerModel.choose(plannerModel.schedule(plannerData, plannerModel.today()), null, plannerModel.today())
      .key,
    taskKey,
  );
  checkIn.held.left = 6000;
  assert.equal(plannerModel.validBackup(plannerData), false);
  checkIn.held.left = 1200;
  checkIn.status = "done";
  checkIn.title = routine.title;
  checkIn.area = routine.area;
  assert.equal(plannerModel.validBackup(plannerData), false);
});
test("XP counts small and full check-ins once, even across repeated links and skills", () => {
  const plannerData = plannerModel.initial(),
    routine = plannerData.tasks[0],
    calendarDay = "2024-10-01";
  routine.skill = "Drawing";
  const steps = [
    {
      kind: "step",
      name: "Series",
      challenge: "Finish it",
    },
    {
      kind: "step",
      name: "One",
      challenge: "One",
      within: 0,
    },
    {
      kind: "step",
      name: "Two",
      challenge: "Two",
      within: 0,
    },
  ];
  plannerData.journey = journeyModel.merge(
    null,
    [
      {
        name: "Portfolio",
        skill: " drawing ",
        nodes: steps,
      },
      {
        name: "Project",
        skill: "Painting",
        nodes: steps,
      },
    ],
    createIdentifier,
  );
  for (const journeyPath of plannerData.journey.paths)
    for (const milestone of journeyPath.nodes) milestone.link = routine.id;
  for (const [index, status] of ["done", "mini", "skip", "open", "done"].entries())
    plannerData.logs[routine.id + "@" + plannerModel.addDays(calendarDay, index)] = {
      title: routine.title,
      area: routine.area,
      status,
    };
  const experiencePoints = () =>
    journeyModel.experience(plannerData, journeyModel.facts(plannerData, "2024-10-04"), "2024-10-04");
  assert.equal(experiencePoints().total, 20);
  assert.deepEqual(
    experiencePoints().skills.map((record) => record.experiencePoints),
    [20, 20],
  );
  assert.equal(experiencePoints().areas.get(routine.area), 20);
  for (const milestone of plannerData.journey.paths[0].nodes)
    Object.assign(milestone, {
      when: calendarDay,
      proof: "Finished",
    });
  assert.equal(experiencePoints().total, 20);
  delete plannerData.journey.paths[0].nodes[1].link;
  assert.equal(experiencePoints().total, 30);
  assert.equal(experiencePoints().steps, 1);
  delete plannerData.logs[routine.id + "@" + calendarDay];
  assert.equal(experiencePoints().total, 20);
  assert.equal(journeyModel.earned(journeyModel.facts(plannerData, calendarDay)).length, 0);
  assert.deepEqual(
    [0, 49, 50, 199, 200, 500, 999, 1000, 1010].map((value) => journeyModel.rank(value).name),
    ["Stone", "Stone", "Bronze", "Bronze", "Silver", "Gold", "Gold", "Mythril", "Mythril"],
  );
});
test("deep projects, required branches, due dates and safe sharing", () => {
  const journeyPath = {
    name: "Build",
    nodes: [
      {
        kind: "title",
        title: "Builder",
        name: "House",
        challenge: "Hand over the keys",
      },
    ],
  };
  for (let index = 1; index < 2000; index++)
    journeyPath.nodes.push({
      name: "Part " + index,
      challenge: "Finish",
      kind: "step",
      within: index - 1,
    });
  const journeyData = journeyModel.merge(null, [journeyPath], createIdentifier),
    query = journeyData.paths[0];
  assert.equal(journeyModel.outline(query).roots[0].total, 1999);
  assert.equal(journeyModel.outline(query).rows.at(-1).depth, 1999);
  assert.equal(journeyModel.parse(journeyModel.share(query))[0].nodes.length, 2000);
  Object.assign(query.nodes[0], {
    when: "2024",
    proof: "Document",
  });
  assert.equal(journeyModel.valid(journeyData), false);
  for (const milestone of query.nodes)
    Object.assign(milestone, {
      when: "2024",
      proof: "Document",
    });
  assert.equal(journeyModel.valid(journeyData), true);
  query.nodes[1].due = "2024-02-30";
  assert.equal(journeyModel.valid(journeyData), false);
  query.nodes[1].due = "2024-02-29";
  assert.equal(journeyModel.valid(journeyData), true);
  assert.ok(!journeyModel.share(query).includes("2024-02-29"));
  query.nodes.push({
    ...query.nodes.at(-1),
    id: createIdentifier(),
  });
  assert.equal(journeyModel.valid(journeyData), false);
  const projectPath = get().paths[0];
  projectPath.nodes[4].due = "2030-04-02";
  assert.equal(journeyModel.outline(projectPath).next.index, 4);
  projectPath.nodes[4].within = 5;
  assert.throws(() => journeyModel.parse(journeyModel.share(projectPath)));
});
test("legacy titles wait for review, automatic badges never confer a title", () => {
  const prior = {
    format: "kotsukotsu.journey/1",
    paths: [
      {
        name: "Old",
        nodes: [
          {
            name: "Once",
            title: "Reader",
            challenge: "Read a page",
          },
        ],
      },
    ],
  };
  const plannerData = plannerModel.initial(true);
  plannerData.journey = journeyModel.merge(null, journeyModel.parse(JSON.stringify(prior)), createIdentifier);
  const milestone = plannerData.journey.paths[0].nodes[0];
  Object.assign(milestone, {
    when: "undated",
    proof: "Finished",
  });
  plannerData.journey.equipped = "badge-seed";
  const wins = () => journeyModel.earned(journeyModel.facts(plannerData, plannerModel.today()));
  assert.equal(wins().length, 0);
  delete milestone.kind;
  assert.ok(plannerModel.validBackup(plannerData));
  assert.equal(wins().length, 0);
  milestone.kind = "title";
  assert.equal(wins().length, 1);
  assert.ok(plannerModel.validBackup(plannerData));
  const template = JSON.parse(journeyModel.share(plannerData.journey.paths[0]));
  template.paths[0].nodes[0].kind = "step";
  assert.throws(() => journeyModel.parse(JSON.stringify(template)));
  const query = structuredClone(library.paths[0]);
  query.nodes[0].proposal = {
    date: "2024",
    evidence: "premature",
  };
  assert.throws(() => journeyModel.merge(null, [query], createIdentifier));
});
