"use strict";

const PlanTransfer = (() => {
  const core =
    typeof module !== "undefined"
      ? require("./model.js")
      : {
          task,
          occurs,
          today,
          addDays,
        };
  const format = "kotsukotsu.plan/1";
  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const symbols = [
    "drop",
    "house",
    "book",
    "heart",
    "case",
    "leaf",
    "star",
    "cup",
    "moon",
    "apple",
    "sun",
    "cat",
  ];
  const prompt =
    () => `Today is ${core.today()} in my local time. Help me turn my commitments and habits into an editable kotsukotsu plan. Ask me first about my fixed times, repeat days, goals, constraints and what makes starting difficult. Use my answers. Don’t look things up or contact anyone. If something is unclear, ask or leave it in notes. Keep names and sensitive details out unless I choose to include them.

Keep fixed commitments intact. Leave travel time and gaps. Put one thing at a time in a slot. Suggest a lighter version of effortful tasks. Avoid inventing dates, medical instructions or a full day of chores. Label proposed times "suggested", established commitments "fixed", and extras I could leave out "optional". Use local time.

Once I’ve answered, return only valid UTF-8 JSON I can paste, and if possible offer the same content as a file named my-plan.json. Use exactly this shape. Replace both examples:
{"format":"kotsukotsu.plan/1","name":"My week","notes":["Check meeting length"],"routines":[{"title":"Practise guitar","area":"Music","days":["Tue","Thu"],"time":"18:30","minutes":15,"source":"suggested","cue":"After dinner","steps":["Pick up my guitar","Play the chorus"],"mini":"Play one chord"},{"title":"Collect parcel","area":"Home","date":"2030-05-15","minutes":10,"source":"fixed"}]}

Use 1 to 100 routines. Each needs title (up to 80 characters), area (48), minutes (whole number 1–1440), and exactly one of days or date. Use days:"daily" or an array from Mon,Tue,Wed,Thu,Fri,Sat,Sun. For one-offs use date:"YYYY-MM-DD". Repeaters may have start and until dates in that format. Omit time for anytime, otherwise use HH:mm with a 24-hour clock. Optional cue, mini and up to 30 steps each have a 160 character limit, 3000 characters total for steps. Use at most 12 short notes (200 characters each), name up to 80. No other fields, IDs, logs, alerts or comments.`;
  const object = (item) => item !== null && typeof item === "object" && !Array.isArray(item);
  const key = (item) => item.trim().normalize("NFKC").replace(/\s+/g, " ").toLowerCase();
  const day = (item) =>
    typeof item === "string" && /^(19|20|21)\d\d-\d\d-\d\d$/.test(item) && core.addDays(item, 0) === item;
  const fail = (textValue) => {
    throw new Error(textValue);
  };
  function parse(input) {
    if (typeof input !== "string" || !input.trim()) fail("Paste your plan or choose a JSON file.");
    if (new TextEncoder().encode(input).length > 262144) fail("Choose a plan smaller than 256 KB.");
    let planData;
    const sourceText = input.trim();
    try {
      planData = JSON.parse(sourceText);
    } catch {
      const blocks = [...sourceText.matchAll(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/gi)];
      if (blocks.length > 1) fail("Paste one plan at a time.");
      const piece =
        blocks[0]?.[1] || sourceText.slice(sourceText.indexOf("{"), sourceText.lastIndexOf("}") + 1);
      try {
        planData = JSON.parse(piece);
      } catch {
        fail("This isn’t complete JSON. Copy everything from the first { through the final }.");
      }
    }
    if (object(planData) && planData.version === 1 && planData.tasks)
      fail("This is a full backup. Use Settings → Restore to replace your plan and history.");
    if (!object(planData) || planData.format !== format)
      fail("Use the kotsukotsu plan format. Copy the prompt below to get an example.");
    let prefix = "";
    function check(isValid, message) {
      if (!isValid) fail(prefix + message);
    }
    function fields(record, allowed) {
      const extra = Object.keys(record).find((taskKey) => !allowed.includes(taskKey));
      check(extra === undefined, "Unexpected field “" + String(extra).slice(0, 45) + "”.");
    }
    function label(value, maximumLength, name) {
      check(
        typeof value === "string" &&
          !!value.trim() &&
          value.trim().length <= maximumLength &&
          !/[\u0000-\u001f\u007f]/.test(value),
        name + " needs 1–" + maximumLength + " characters on one line.",
      );
      return value.trim();
    }
    const optional = (item, maximumLength, name) =>
      item === undefined || item === "" ? "" : label(item, maximumLength, name);
    fields(planData, ["name", "format", "notes", "routines"]);
    const name = optional(planData.name, 80, "Plan name") || "My plan";
    check(
      planData.notes === undefined || (Array.isArray(planData.notes) && planData.notes.length <= 12),
      "Use up to 12 notes.",
    );
    const notes = (planData.notes || []).map((item) => label(item, 200, "Note"));
    check(
      Array.isArray(planData.routines) && planData.routines.length >= 1 && planData.routines.length <= 100,
      "Include 1 to 100 routines.",
    );
    const rows = planData.routines.map((importRow, index) => {
      prefix = "Routine " + (index + 1) + " · ";
      check(object(importRow), "Use a JSON object.");
      fields(importRow, [
        "area",
        "title",
        "date",
        "days",
        "start",
        "until",
        "time",
        "minutes",
        "cue",
        "steps",
        "mini",
        "source",
        "icon",
      ]);
      const area = label(importRow.area, 48, "Area"),
        title = label(importRow.title, 80, "Title");
      const source = importRow.source === undefined ? "suggested" : importRow.source;
      check(
        ["fixed", "suggested", "optional"].includes(source),
        "Source must be fixed, suggested or optional.",
      );
      check(
        importRow.icon === undefined || symbols.includes(importRow.icon),
        "Remove the unrecognised icon.",
      );
      check(
        Number.isInteger(importRow.minutes) && importRow.minutes > 0 && importRow.minutes <= 1440,
        "Enter minutes as a whole number from 1 to 1440.",
      );
      const time = importRow.time === undefined ? "" : importRow.time;
      check(
        typeof time === "string" && (time === "" || /^([01]\d|2[0-3]):[0-5]\d$/.test(time)),
        "Use 24-hour time, for example 08:15.",
      );
      const once = importRow.date !== undefined;
      check(once !== (importRow.days !== undefined), "Use either days or date.");
      if (once)
        check(
          day(importRow.date) && importRow.start === undefined && importRow.until === undefined,
          "Use one date in YYYY-MM-DD format.",
        );
      else {
        check(importRow.start === undefined || day(importRow.start), "Start must be YYYY-MM-DD.");
        check(
          importRow.until === undefined ||
            (day(importRow.until) && (!importRow.start || importRow.start <= importRow.until)),
          "Check the end date.",
        );
        check(
          importRow.days === "daily" ||
            (Array.isArray(importRow.days) &&
              importRow.days.length > 0 &&
              importRow.days.length <= 7 &&
              importRow.days.every((calendarDay) => weekdays.includes(calendarDay)) &&
              new Set(importRow.days).size === importRow.days.length),
          "Use daily or a list of different weekdays, such as Mon and Wed.",
        );
      }
      const days = once
        ? []
        : importRow.days === "daily"
          ? [0, 1, 2, 3, 4, 5, 6]
          : importRow.days.map((calendarDay) => weekdays.indexOf(calendarDay)).sort();
      const start = once ? importRow.date : importRow.start || core.today(),
        until = importRow.until || "";
      check(
        importRow.steps === undefined || (Array.isArray(importRow.steps) && importRow.steps.length <= 30),
        "Use up to 30 steps.",
      );
      const steps = (importRow.steps || []).map((textValue) => label(textValue, 160, "Step"));
      check(steps.join("\n").length <= 3000, "Keep the full checklist under 3,000 characters.");
      const value = {
        ...core.task("", start),
        title,
        time,
        minutes: importRow.minutes,
        days,
        until,
        steps,
        repeat: once ? "once" : days.length === 7 ? "daily" : "weekly",
        cue: optional(importRow.cue, 160, "Cue"),
        mini: optional(importRow.mini, 160, "Small version"),
        planSource: source,
      };
      const first = start < core.today() ? core.today() : start;
      const past = !Array.from(
        {
          length: 7,
        },
        (localUnused, stepIndex) => core.addDays(first, stepIndex),
      ).some((calendarDay) => core.occurs(value, calendarDay));
      return {
        area,
        icon: importRow.icon || "star",
        value,
        source,
        past,
      };
    });
    return {
      name,
      notes,
      rows,
    };
  }
  function identity(lifeArea, routine) {
    const repeat =
      routine.repeat === "once"
        ? routine.start
        : routine.repeat === "weekly"
          ? [...routine.days].sort().join(",")
          : routine.repeat;
    return JSON.stringify([key(lifeArea), key(routine.title), routine.time, repeat]);
  }
  function analyse(plan, state, removeExamples) {
    const names = new Map(state.areas.map((lifeArea) => [lifeArea.id, lifeArea.name]));
    const seen = new Map(),
      now = core.today();
    function remember(identifier, routine) {
      if (!seen.has(identifier)) seen.set(identifier, []);
      seen.get(identifier).push(routine);
    }
    for (const routine of state.tasks) {
      if (
        routine.archived ||
        (removeExamples && routine.sample) ||
        (routine.until && routine.until < now) ||
        (routine.repeat === "once" && routine.start < now)
      )
        continue;
      remember(identity(names.get(routine.area), routine), routine);
    }
    return plan.rows.map((row) => {
      const isIdentifier = identity(row.area, row.value);
      let value = row.value,
        renewAfter = "";
      const hasNext = (routine) =>
        Array.from(
          {
            length: 7,
          },
          (localUnused, stepIndex) => core.addDays(routine.start, stepIndex),
        ).some((calendarDay) => core.occurs(routine, calendarDay));

      const overlaps = (routine) => {
        const start = [now, routine.start, value.start].sort().at(-1);
        for (let index = 0; index < 7; index++) {
          const calendarDay = core.addDays(start, index);
          if (
            core.occurs(
              routine.paused
                ? {
                    ...routine,
                    paused: false,
                  }
                : routine,
              calendarDay,
            ) &&
            core.occurs(value, calendarDay)
          )
            return true;
        }
        return false;
      };
      let match = seen.get(isIdentifier)?.find(overlaps);
      while (
        match?.until &&
        !match.paused &&
        match.area &&
        value.repeat !== "once" &&
        (!value.until || value.until > match.until)
      ) {
        const continuation = {
          ...value,
          start: core.addDays(match.until, 1),
        };
        if (!hasNext(continuation)) break;
        renewAfter = match.until;
        value = continuation;
        match = seen.get(isIdentifier)?.find(overlaps);
      }
      const duplicate = !!match;
      if (!row.past && !duplicate) remember(isIdentifier, value);
      return {
        ...row,
        value,
        renewAfter,
        matchPaused: !!match?.paused,
        duplicate,
        disabled: duplicate || row.past,
      };
    });
  }
  /** Compare the next week, each later start and every one-off date, including moved occurrences. */
  function clashes(rows, state, selected, removeExamples) {
    const all = state.tasks
      .filter((routine) => !routine.archived && !routine.paused && !(removeExamples && routine.sample))
      .map((routine) => ({
        routine,
        index: -1,
      }));
    rows.forEach(({ value: routine }, index) => {
      if (selected.has(index))
        all.push({
          routine,
          index,
        });
    });
    const hits = new Map(),
      dates = new Set();
    const now = core.today();
    const week = (calendarDay) => {
      for (let stepIndex = 0; stepIndex < 7; stepIndex++) dates.add(core.addDays(calendarDay, stepIndex));
    };
    week(now);
    for (const { routine } of all)
      if (routine.start > now) {
        if (routine.repeat === "once") dates.add(routine.start);
        else if (routine.repeat === "daily" || routine.repeat === "weekly") week(routine.start);
      }
    for (const calendarDay of dates) {
      const blocks = [];
      for (const { routine, index } of all) {
        if (!core.occurs(routine, calendarDay)) continue;
        const log = index < 0 ? state.logs[routine.id + "@" + calendarDay] : null;
        const time = log?.time ?? routine.time;
        if (!time || ["done", "skip", "mini"].includes(log?.status)) continue;
        const start = Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
        blocks.push({
          start,
          end: start + routine.minutes,
          index,
          title: routine.title,
        });
      }
      blocks.sort((firstItem, secondItem) => firstItem.start - secondItem.start);
      let latest = null;
      for (const block of blocks) {
        if (latest && block.start < latest.end) {
          if (block.index >= 0 && !hits.has(block.index)) hits.set(block.index, latest.title);
          if (latest.index >= 0 && !hits.has(latest.index)) hits.set(latest.index, block.title);
        }
        if (!latest || block.end > latest.end) latest = block;
      }
    }
    return hits;
  }
  function merge(state, plan, selected, removeExamples, createIdentifier) {
    if (
      removeExamples &&
      (!state.tasks.every((routine) => routine.sample) || state.focus || Object.keys(state.logs).length)
    )
      fail("Your examples have changed. Review this plan again.");
    const rows = analyse(plan, state, removeExamples);
    const areas = [...state.areas],
      tasks = removeExamples ? [] : [...state.tasks];
    const versions = removeExamples ? {} : state.versions;
    const batch = createIdentifier();
    let count = 0;
    rows.forEach((importRow, index) => {
      if (!selected.has(index) || importRow.disabled) return;
      let lifeArea = areas.find((item) => key(item.name) === key(importRow.area));
      if (!lifeArea) {
        lifeArea = {
          id: createIdentifier(),
          name: importRow.area,
          icon: importRow.icon,
          goal: 0,
          why: "",
          importBatch: batch,
        };
        areas.push(lifeArea);
      }
      tasks.push({
        ...importRow.value,
        area: lifeArea.id,
        importBatch: batch,
        importName: plan.name,
        importedOn: core.today(),
      });
      count++;
    });
    if (!count) fail("Select at least one new routine.");
    const next = {
      ...state,
      areas,
      tasks,
      versions,
      guided: true,
      coach: false,
    };
    delete next.newInstall;
    return {
      next,
      count,
      batch,
    };
  }
  /** Remove only unchanged, unused items. Preserve later activity even when the source was imported. */
  function removal(state, batch) {
    if (!batch) fail("Choose a saved import.");
    const members = state.tasks.filter((routine) => routine.importBatch === batch);
    if (!members.length) fail("This import is no longer available.");
    const active = new Set(Object.keys(state.logs).map((taskKey) => taskKey.split("@")[0]));
    if (state.focus) active.add(state.focus.key.split("@")[0]);
    const unused = new Set(
      members
        .filter((routine) => !active.has(routine.id) && !state.versions[routine.id]?.length)
        .map((routine) => routine.id),
    );
    const tasks = state.tasks
      .filter((routine) => !unused.has(routine.id))
      .map((routine) => {
        if (routine.importBatch !== batch) return routine;
        const { importBatch, importName, importedOn, ...kept } = routine;
        return kept;
      });
    const versions = {
      ...state.versions,
    };
    for (const identifier of unused) delete versions[identifier];
    const inUse = new Set(tasks.map((routine) => routine.area));
    for (const list of Object.values(versions))
      for (const localValue of list) inUse.add(localValue.task.area);
    for (const checkIn of Object.values(state.logs)) if (checkIn.area) inUse.add(checkIn.area);
    const areas = state.areas.filter((lifeArea) => lifeArea.importBatch !== batch || inUse.has(lifeArea.id));
    if (!areas.length) fail("Keep at least one life area.");
    return {
      next: {
        ...state,
        areas,
        tasks,
        versions,
      },
      count: unused.size,
      kept: members.length - unused.size,
    };
  }
  return {
    format,
    prompt,
    parse,
    analyse,
    merge,
    clashes,
    key,
    removal,
  };
})();
if (typeof module !== "undefined") module.exports = PlanTransfer;
