"use strict";

const test = require("node:test"),
  assert = require("node:assert/strict");
const model = require("../app/assets/model"),
  planTransfer = require("../app/assets/plan");
const routine = {
  title: "Learn the chorus",
  area: "Music",
  days: ["Thu", "Mon"],
  minutes: 10,
  time: "18:00",
  steps: ["Tune up"],
  mini: "Play one bar",
};
const file = (...routines) =>
  JSON.stringify({
    format: planTransfer.format,
    routines,
  });
const parse = (...items) => planTransfer.parse(file(...items));
const select = (...items) => new Set(items);
test("the instructions include working examples, accept code fences and keep alerts off", () => {
  const example = planTransfer.prompt().split("examples:\n")[1].split("\n")[0];
  const parsedPlan = planTransfer.parse("```json\n" + example + "\n```");
  assert.equal(parsedPlan.rows.length, 2);
  assert.ok(parsedPlan.rows.every((resultRow) => !resultRow.value.remind));
  assert.equal(parsedPlan.rows[1].value.repeat, "once");
  assert.equal(parsedPlan.rows[0].value.repeat, "weekly");
});
test("the prompt reads the date on each copy", (testContext) => {
  const clock = testContext.mock.method(model, "today", () => "2027-01-02");
  assert.match(planTransfer.prompt(), /^Today is 2027-01-02/);
  clock.mock.mockImplementation(() => "2027-01-03");
  assert.match(planTransfer.prompt(), /^Today is 2027-01-03/);
});
test("offer only new dates when continuing a class that ends soon", () => {
  const plannerData = model.initial(true),
    today = model.today(),
    end = model.addDays(today, 14);
  const old = parse({
    ...routine,
    until: end,
  });
  let sequence = 0;
  const existing = planTransfer.merge(plannerData, old, select(0), false, () => String(++sequence)).next;
  const more = parse(routine);
  const [row] = planTransfer.analyse(more, existing, false);
  assert.equal(row.disabled, false);
  assert.equal(row.renewAfter, end);
  assert.equal(row.value.start, model.addDays(end, 1));
  assert.equal(more.rows[0].value.start, today);
  const { next } = planTransfer.merge(existing, more, select(0), false, () => String(++sequence));
  for (let index = 0; index < 30; index++) {
    const calendarDay = model.addDays(today, index);
    assert.equal(
      next.tasks.filter((scheduledRoutine) => model.occurs(scheduledRoutine, calendarDay)).length,
      Number(model.occurs(more.rows[0].value, calendarDay)),
    );
  }
  assert.equal(planTransfer.analyse(more, next, false)[0].duplicate, true);
  assert.equal(planTransfer.analyse(old, existing, false)[0].duplicate, true);
  assert.ok(model.validBackup(next));
});
test("reject full backup, invalid dates, times, oversized plans, unknown fields and privilege-bearing rows", () => {
  for (const bad of [
    {
      days: [],
    },
    {
      days: ["Tue", "Tue"],
    },
    {
      minutes: 1.5,
    },
    {
      title: " ",
    },
    {
      time: "7:45",
    },
    {
      time: "12:65",
    },
    {
      date: "2028-02-29",
    },
    {
      days: undefined,
      date: "2027-02-29",
    },
    {
      steps: [false],
    },
    {
      steps: Array(31).fill("a"),
    },
    {
      steps: Array(25).fill("a".repeat(159)),
    },
    {
      id: "fake",
    },
    {
      area: {},
    },
    {
      remind: true,
    },
    {
      settings: {},
    },
    {
      start: "2029-01-01",
      until: "2028-01-01",
    },
  ]) {
    assert.throws(
      () =>
        parse(routine, {
          ...routine,
          ...bad,
        }),
      /Routine 2/,
    );
  }
  assert.throws(() => planTransfer.parse(JSON.stringify(model.initial())), /backup/);
  assert.throws(() => planTransfer.parse("x".repeat(270000)), /256 KB/);
  assert.throws(() => parse(...Array(101).fill(routine)), /100/);
  assert.throws(
    () => planTransfer.parse(file(routine).replace('"title":', '"__proto__":{},"title":')),
    /Unexpected/,
  );
});
test("import is additive, case-insensitive and idempotent", () => {
  const state = model.initial(true);
  const old = model.fromTemplate(2),
    calendarDay = model.today(),
    taskKey = old.id + "@" + calendarDay;
  state.tasks.push(old);
  state.journal[calendarDay] = {
    text: "Keep this",
    energy: "steady",
  };
  state.logs[taskKey] = {
    steps: [0],
  };
  state.focus = {
    key: taskKey,
    duration: 5000,
    end: Date.now() + 5000,
    left: 0,
  };
  state.settings.large = true;
  const original = structuredClone(state);
  const parsedPlan = parse(
    routine,
    {
      ...routine,
      days: ["Mon", "Thu"],
      title: " LEARN  THE CHORUS ",
    },
    {
      ...routine,
      title: "New",
      area: "music",
    },
    {
      ...routine,
      title: "Study",
      area: "LEARNING",
    },
  );
  const all = select(0, 1, 2, 3);
  const { next, count } = planTransfer.merge(state, parsedPlan, all, false, () => "music");
  assert.deepEqual(state, original);
  assert.equal(count, 3);
  assert.equal(next.areas.length, state.areas.length + 1);
  assert.ok(model.validBackup(next));
  for (const key of ["settings", "logs", "journal", "focus", "versions"])
    assert.deepEqual(next[key], state[key]);
  assert.ok(planTransfer.analyse(parsedPlan, next, false).every((resultRow) => resultRow.duplicate));
  assert.throws(() => planTransfer.merge(state, parsedPlan, all, true, () => "override"), /examples/);
});
test("only untouched examples can go, optional choices and past dates are respected", () => {
  const plannerData = model.initial();
  const parsedPlan = parse(
    routine,
    {
      ...routine,
      title: "Later",
      source: "optional",
    },
    {
      ...routine,
      days: undefined,
      date: model.addDays(model.today(), -1),
    },
  );
  const { next, count } = planTransfer.merge(plannerData, parsedPlan, select(0, 2), true, () => "music");
  assert.equal(next.tasks.length, 1);
  assert.equal(count, 1);
  assert.ok(model.validBackup(next));
  assert.equal(parsedPlan.rows[2].past, true);
  assert.equal(plannerData.tasks.length, 5);
});
test("warn on overlaps with saved and new routines, excluding adjacent times", () => {
  const plannerData = model.initial(true),
    existingRoutine = model.fromTemplate(2);
  existingRoutine.time = "18:00";
  existingRoutine.minutes = 10;
  plannerData.tasks.push(existingRoutine);
  const parsedPlan = parse(
    {
      ...routine,
      time: "18:05",
    },
    {
      ...routine,
      time: "18:15",
    },
    {
      ...routine,
      time: "18:16",
    },
  );
  const hits = planTransfer.clashes(parsedPlan.rows, plannerData, select(0, 1, 2), false);
  assert.equal(hits.get(0), existingRoutine.title);
  assert.ok(hits.has(2));
  assert.equal(planTransfer.clashes(parsedPlan.rows, plannerData, select(1), false).size, 0);
  assert.equal(planTransfer.clashes(parsedPlan.rows, plannerData, select(1, 0), false).size, 1);
});
test("adjacent terms with the same slot, ended, archived and paused matches", () => {
  const today = model.today(),
    tomorrow = model.addDays(today, 1);
  const currentTerm = {
      ...routine,
      days: "daily",
      until: today,
    },
    nextTerm = {
      ...routine,
      days: "daily",
      start: tomorrow,
    };
  const parsedPlan = parse(currentTerm, nextTerm, nextTerm),
    plannerData = model.initial(true);
  assert.deepEqual(
    planTransfer.analyse(parsedPlan, plannerData, false).map((resultRow) => resultRow.duplicate),
    [false, false, true],
  );
  const old = {
    ...parsedPlan.rows[0].value,
    area: "home",
    title: routine.title,
    start: model.addDays(today, -10),
    until: "",
  };
  plannerData.tasks.push(old);
  const next = parse({
    ...nextTerm,
    area: "Home",
  });
  old.archived = true;
  assert.equal(planTransfer.analyse(next, plannerData, false)[0].duplicate, false);
  old.archived = false;
  old.paused = true;
  assert.equal(planTransfer.analyse(next, plannerData, false)[0].matchPaused, true);
  old.paused = false;
  old.until = model.addDays(today, -1);
  assert.equal(planTransfer.analyse(next, plannerData, false)[0].duplicate, false);
});
test("prose outside a single plan is allowed, ambiguous plans are refused", () => {
  const sourceText = file(routine),
    block = "~~~json\n" + sourceText + "\n~~~";
  assert.equal(planTransfer.parse("Hello\n" + sourceText + "\nAny changes?").rows.length, 1);
  const fenced = block.replaceAll("~~~", String.fromCharCode(96).repeat(3));
  assert.equal(planTransfer.parse("Hello\n" + fenced + "\nAny changes?").rows.length, 1);
  assert.throws(() => planTransfer.parse(fenced + "\n" + fenced));
});
test("removing an import keeps work in progress, edits and history", () => {
  const parsedPlan = parse(
    ...["Focus", "Finished", "Edited", "Unused"].map((title) => ({
      ...routine,
      title,
      days: "daily",
    })),
  );
  const plannerData = model.initial(true);
  let sequence = 0;
  const { next, batch } = planTransfer.merge(
    plannerData,
    parsedPlan,
    select(0, 1, 2, 3),
    false,
    () => "id" + ++sequence,
  );
  const [focusedRoutine, completedRoutine, editedRoutine] = next.tasks;
  next.focus = {
    key: focusedRoutine.id + "@" + model.today(),
    end: Date.now() + 10000,
    duration: 10000,
    left: 0,
  };
  next.logs[completedRoutine.id + "@" + model.today()] = {
    title: completedRoutine.title,
    area: completedRoutine.area,
    status: "done",
  };
  model.revise(next, editedRoutine, {
    ...editedRoutine,
    title: "Keep my edit",
  });
  const saved = planTransfer.removal(next, batch);
  assert.equal(saved.count, 1);
  assert.equal(saved.kept, 3);
  assert.deepEqual(saved.next.focus, next.focus);
  assert.deepEqual(saved.next.logs, next.logs);
  assert.equal(saved.next.tasks[2].title, "Keep my edit");
  assert.ok(model.validBackup(saved.next));
  assert.equal(next.tasks.length, 4);
  const fresh = planTransfer.merge(plannerData, parsedPlan, select(0), false, () => String(++sequence));
  assert.deepEqual(planTransfer.removal(fresh.next, fresh.batch).next.areas, plannerData.areas);
});
