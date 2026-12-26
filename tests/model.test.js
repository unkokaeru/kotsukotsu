const assert = require("node:assert/strict");
const test = require("node:test");
const {
  initial,
  task,
  occurs,
  schedule,
  choose,
  revise,
  results,
  validBackup,
  addDays,
  daysBetween,
  monday,
  today,
} = require("../app/assets/model.js");
test("Monday spans Sunday, leap year and DST", () => {
  assert.equal(monday("2026-12-27"), "2026-12-21");
  assert.equal(addDays("2024-03-01", -1), "2024-02-29");
  assert.equal(daysBetween("2026-03-06", "2026-03-10"), 4);
  assert.equal(daysBetween("2026-10-30", "2026-11-03"), 4);
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});
test("interval and inclusive limits across DST", () => {
  let routine = {
    ...task("home", "2026-03-06"),
    repeat: "interval",
    every: 2,
    until: "2026-03-10",
  };
  assert.deepEqual(
    ["04", "06", "07", "08", "09", "10", "12"].map((item) => occurs(routine, "2026-03-" + item)),
    [false, true, false, true, false, true, false],
  );
});
test("monthly uses last available day without drift", () => {
  let routine = {
    ...task("home", "2024-01-31"),
    repeat: "monthly",
  };
  assert.ok(occurs(routine, "2024-02-29"));
  assert.ok(occurs(routine, "2025-02-28"));
  assert.equal(occurs(routine, "2025-03-28"), false);
  assert.ok(occurs(routine, "2025-03-31"));
  assert.equal(
    occurs(
      {
        ...routine,
        paused: true,
      },
      "2025-03-31",
    ),
    false,
  );
  assert.equal(
    occurs(
      {
        ...routine,
        archived: true,
      },
      "2025-03-31",
    ),
    false,
  );
});
test("choose ongoing or upcoming before old items and respect explicit focus", () => {
  const calendarDay = today(),
    plannerData = initial(),
    items = schedule(plannerData, calendarDay);
  const pick = (time) => choose(items, null, calendarDay, new Date(calendarDay + "T" + time)).title;
  assert.equal(pick("08:05"), "Morning reset");
  assert.equal(pick("09:15"), "Reset the kitchen");
  assert.equal(pick("13:30"), "Study session");
  assert.equal(pick("17:01"), "Take a walk");
  assert.equal(pick("22:00"), "Check in with someone");
});
test("one-off and weekly", () => {
  let routine = {
    ...task("home", "2026-12-21"),
    repeat: "weekly",
    days: [2, 0],
  };
  assert.ok(occurs(routine, "2026-12-22") && occurs(routine, "2026-12-27"));
  assert.ok(!occurs(routine, "2026-12-23"));
  routine.repeat = "once";
  assert.ok(occurs(routine, routine.start) && !occurs(routine, "2026-12-22"));
});
test("area check-ins, small wins, skips, active focus and overrides", () => {
  const plannerData = initial(),
    calendarDay = today(),
    items = schedule(plannerData, calendarDay);
  assert.equal(items.length, 5);
  plannerData.logs[items[0].key] = {
    status: "skip",
  };
  plannerData.logs[items[1].key] = {
    status: "mini",
    title: items[1].title,
    area: items[1].area,
  };
  plannerData.logs[items[3].key] = {
    time: "00:02",
  };
  assert.equal(schedule(plannerData, calendarDay)[0].key, items[3].key);
  assert.equal(
    choose(
      schedule(plannerData, calendarDay),
      {
        key: items[4].key,
      },
      calendarDay,
    ).key,
    items[4].key,
  );
  assert.equal(results(plannerData, calendarDay, calendarDay).done, 1);
  assert.equal(results(plannerData, calendarDay, calendarDay, items[1].area).small, 1);
  assert.equal(results(plannerData, calendarDay, calendarDay, "work").done, 0);
  assert.equal(schedule(plannerData, addDays(calendarDay, 1))[0].title, items[0].title);
  assert.ok(validBackup(plannerData));
});
test("versioned edits protect earlier schedules and completed identities", () => {
  let plannerData = initial(true),
    calendarDay = today(),
    yesterday = addDays(calendarDay, -1);
  let routine = {
    ...task("home", yesterday),
    title: "Dishes",
  };
  plannerData.tasks.push(routine);
  plannerData.logs[routine.id + "@" + calendarDay] = {
    status: "done",
    title: "Dishes",
    area: "home",
  };
  revise(plannerData, routine, {
    ...routine,
    title: "Other",
    area: "people",
  });
  revise(plannerData, plannerData.tasks[0], {
    ...plannerData.tasks[0],
    archived: true,
  });
  assert.equal(schedule(plannerData, yesterday)[0].title, "Dishes");
  assert.equal(schedule(plannerData, calendarDay)[0].area, "home");
  assert.equal(schedule(plannerData, addDays(calendarDay, 1)).length, 0);
  assert.ok(validBackup(plannerData));
});
test("reject invalid imports without changing state", () => {
  let plannerData = initial();
  assert.ok(validBackup(JSON.parse(JSON.stringify(plannerData))));
  for (let mutate of [
    (item) => (item.tasks[0].id = "__proto__"),
    (item) => (item.tasks[0].start = "2025-02-29"),
    (item) => (item.tasks[1].time = "25:01"),
    (item) => item.areas.push(item.areas[0]),
    (item) => (item.tasks[0].area = "?"),
    (item) => (item.settings.from = "noon"),
    (item) =>
      (item.logs = {
        bad: {},
      }),
  ]) {
    let copy = structuredClone(plannerData);
    mutate(copy);
    assert.equal(validBackup(copy), false);
  }
  assert.equal(validBackup(null), false);
});
test("a pre-refactor export preserves small steps and rejects unrelated records", () => {
  const backup = structuredClone(require("./previous-backup.json"));
  assert.equal(validBackup(backup), true);
  assert.equal(results(backup, "2024-01-01", "2024-02-01").small, 1);
  backup.logs["missing@2024-01-31"] = backup.logs["first@2024-01-31"];
  assert.equal(validBackup(backup), false);
});
test("choosing the next routine uses the supplied local date and time", () => {
  const items = ["08:00", "15:00"].map((time) => ({ time, minutes: 10, log: {} }));
  assert.equal(choose(items, null, "2040-02-01", new Date(2040, 1, 1, 14)), items[1]);
  assert.equal(choose(items, null, "2040-02-02", new Date(2040, 1, 1, 14)), items[0]);
});
test("unknown repetition rules never resolve inherited properties", () => {
  assert.equal(occurs({ ...task("home"), repeat: "constructor" }, today()), false);
});
test("checking in leaves the held timer intact for undo", () => {
  const { updatedCheckIn } = require("../app/assets/model");
  const routine = {
    title: "Study",
    area: "study",
    log: { held: { duration: 60000, left: 2000 }, steps: [0] },
  };
  const checkIn = updatedCheckIn(routine, "toggle", 123);
  assert.deepEqual(checkIn, { title: "Study", area: "study", steps: [0], status: "done", when: 123 });
  assert.equal(routine.log.held.left, 2000);
  assert.deepEqual(updatedCheckIn({ ...routine, log: checkIn }, "toggle", 456), {
    status: "open",
    steps: [0],
  });
});
test("undo restores the prior check-in and focus without replacing another active timer", () => {
  const { applyTaskStatus } = require("../app/assets/model");
  const routine = { key: "study@2026-12-20", title: "Study", area: "study", log: { steps: [1] } };
  const focus = { key: routine.key, end: 2000, duration: 1000, left: 0 };
  const state = { logs: { [routine.key]: routine.log }, focus };
  const change = applyTaskStatus(state, routine, "toggle", 1500);
  assert.equal(change.next.focus, null);
  assert.equal(change.status, "done");
  assert.equal(change.earnedProgress, true);
  assert.equal(state.focus, focus);
  assert.deepEqual(state.logs[routine.key], { steps: [1] });
  assert.deepEqual(change.undo(change.next), state);
  const anotherFocus = { ...focus, key: "home@2026-12-20" };
  assert.equal(change.undo({ ...change.next, focus: anotherFocus }).focus, anotherFocus);
});
test("undo restores a held timer and removes a newly created check-in", () => {
  const { applyTaskStatus } = require("../app/assets/model");
  const key = "home@2026-12-20";
  for (const logs of [{}, { [key]: { held: { duration: 60000, left: 4000 } } }]) {
    const state = { logs, focus: null };
    const change = applyTaskStatus(
      state,
      { key, log: logs[key] || {}, title: "Water plants", area: "home" },
      "mini",
      1000,
    );
    assert.equal(change.next.logs[key].held, undefined);
    assert.deepEqual(change.undo(change.next), state);
  }
});
test("historical schedules use the supplied revision date", () => {
  const state = initial(true),
    routine = { ...task("home", "2040-01-01"), title: "Original" };
  state.tasks.push(routine);
  revise(state, routine, { ...routine, title: "Revised" }, "2040-02-01");
  assert.equal(schedule(state, "2040-01-31", "", "2040-02-01")[0].title, "Original");
  assert.equal(schedule(state, "2040-02-01", "", "2040-02-01")[0].title, "Revised");
});
test("the planner and Android reminders follow the same recurrence cases", () => {
  const scenarios = require("node:fs")
    .readFileSync(require("node:path").join(__dirname, "recurrence.csv"), "utf8")
    .trim()
    .split(/\r?\n/)
    .slice(1);
  for (const scenario of scenarios) {
    const [repeat, start, until, interval, weekdays, day, expected] = scenario.split(",");
    const days = weekdays ? weekdays.split(" ").map(Number) : [];
    assert.equal(
      occurs({ repeat, start, until, every: Number(interval), days }, day),
      expected === "true",
      scenario,
    );
  }
});
test("earlier exports preserve achievements, revisions, focus and held timers without hideTimer", () => {
  const backup = structuredClone(require("./previous-backup.json"));
  delete backup.settings.hideTimer;
  backup.journey = {
    ...require("../app/assets/journey-model").blank(),
    paths: [
      {
        id: "garden",
        name: "Garden",
        nodes: [
          {
            id: "seed",
            kind: "title",
            title: "Gardener",
            name: "Grow a plant",
            challenge: "Grow from seed",
            proof: "First leaf",
            when: "2024-02-10",
          },
        ],
      },
    ],
  };
  backup.versions.first = [{ before: "2024-02-01", task: { ...backup.tasks[0], title: "Water seeds" } }];
  backup.logs["first@2024-02-02"] = { held: { duration: 60000, left: 4000 } };
  backup.focus = { key: "first@2024-02-03", duration: 60000, left: 12000, end: 0 };
  assert.ok(validBackup(backup));
  assert.equal(schedule(backup, "2024-01-30", "", "2024-02-03").length, 0);
  assert.equal(schedule(backup, "2024-02-02", "", "2024-02-03")[0].log.held.left, 4000);
  backup.focus.key = "first@2024-02-02";
  assert.equal(validBackup(backup), false);
});
