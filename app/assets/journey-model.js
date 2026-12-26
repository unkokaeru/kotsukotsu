"use strict";

const Journey = (() => {
  const format = "kotsukotsu.journey/2",
    legacy = "kotsukotsu.journey/1",
    limit = 2000;
  const isObject = (record) => record && typeof record === "object" && !Array.isArray(record);
  const text = (inputText, maximumLength) =>
    typeof inputText === "string" &&
    inputText.length <= maximumLength &&
    !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(inputText);
  const isIdentifier = (inputText) =>
    typeof inputText === "string" &&
    /^[a-zA-Z0-9_-]{1,64}$/.test(inputText) &&
    !(inputText in Object.prototype);
  const key = (inputText) => inputText.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
  const isCalendarDate = (inputText) =>
    /^\d{4}-\d\d-\d\d$/.test(inputText) &&
    new Date(inputText + "T12:00:00Z").toISOString().slice(0, 10) === inputText;
  function recordDate(inputText) {
    if (inputText === "undated") return true;
    if (!text(inputText, 10) || !/^(19|20|21)\d\d(?:-\d\d(?:-\d\d)?)?$/.test(inputText)) return false;
    try {
      return isCalendarDate(
        inputText + (inputText.length === 4 ? "-01-01" : inputText.length === 7 ? "-01" : ""),
      );
    } catch {
      return false;
    }
  }
  const fail = (message) => {
    throw Error(message);
  };
  const blank = () => ({
    name: "",
    avatar: "cat",
    roles: "",
    gear: "",
    party: "",
    plain: false,
    equipped: "",
    paths: [],
    chapters: {},
  });
  const fields = (record, names) =>
    isObject(record) && Object.keys(record).every((fieldName) => names.includes(fieldName));
  const isOptionalText = (inputText, maximumLength) =>
    inputText === undefined || text(inputText, maximumLength);
  const pathKeys = ["name", "role", "nodes", "skill"],
    nodeKeys = ["name", "title", "challenge", "after", "tip", "target", "kind", "within"];
  const step = (milestone) => milestone.kind === "step";

  /** Parent rows precede children, so deep outlines need no recursion. */
  function outline(journeyPath) {
    const rows = journeyPath.nodes.map((milestone, nodeIndex) => ({
      index: nodeIndex,
      milestone,
      children: [],
      total: 0,
      done: 0,
      depth: 0,
      locked: false,
    }));
    const roots = [];
    for (const row of rows) {
      if (row.milestone.within == null) {
        roots.push(row);
        continue;
      }
      const parent = rows[row.milestone.within];
      parent.children.push(row);
      row.depth = parent.depth + 1;
      row.locked = parent.locked || !!parent.milestone.when;
    }
    for (let rowIndex = rows.length - 1; rowIndex >= 0; rowIndex--) {
      const outlineRow = rows[rowIndex],
        parent = rows[outlineRow.milestone.within];
      if (parent) {
        parent.total += 1 + outlineRow.total;
        parent.done += Number(!!outlineRow.milestone.when) + outlineRow.done;
      }
    }
    const next = rows
      .filter(
        (outlineRow) =>
          !outlineRow.milestone.when &&
          outlineRow.total === outlineRow.done &&
          (outlineRow.milestone.after == null || rows[outlineRow.milestone.after].milestone.when),
      )
      .sort(
        (firstItem, secondItem) =>
          (firstItem.milestone.due || "z").localeCompare(secondItem.milestone.due || "z") ||
          firstItem.index - secondItem.index,
      )[0];
    return {
      rows,
      roots,
      next,
    };
  }
  function checkPath(journeyPath, saved, identifiers) {
    const identity = (record) =>
      !saved || (isIdentifier(record.id) && !identifiers.has(record.id) && identifiers.add(record.id));
    const prior = (value, nodeIndex) =>
      value == null || (Number.isInteger(value) && value >= 0 && value < nodeIndex);
    if (
      !fields(journeyPath, [...pathKeys, ...(saved ? ["id"] : ["optional"])]) ||
      (!saved && journeyPath.optional !== undefined && typeof journeyPath.optional !== "boolean") ||
      !identity(journeyPath) ||
      !text(journeyPath.name, 80) ||
      !journeyPath.name.trim() ||
      !isOptionalText(journeyPath.role, 60) ||
      !isOptionalText(journeyPath.skill, 60) ||
      !Array.isArray(journeyPath.nodes) ||
      journeyPath.nodes.length > limit
    )
      return false;
    if (
      !journeyPath.nodes.every(
        (milestone, nodeIndex) =>
          fields(milestone, [
            ...nodeKeys,
            ...(saved
              ? ["id", "link", "proof", "when", "context", "due"]
              : ["context", "routine", "proposal"]),
          ]) &&
          identity(milestone) &&
          text(milestone.name, 100) &&
          milestone.name.trim() &&
          text(milestone.challenge, 320) &&
          milestone.challenge.trim() &&
          (step(milestone)
            ? (milestone.title === undefined || milestone.title === "") && milestone.proposal === undefined
            : (milestone.kind === undefined || milestone.kind === "title" || milestone.kind === "legacy") &&
              text(milestone.title, 80) &&
              milestone.title.trim() &&
              milestone.within == null) &&
          (milestone.proposal === undefined ||
            (fields(milestone.proposal, ["date", "evidence"]) &&
              recordDate(milestone.proposal.date) &&
              text(milestone.proposal.evidence, 1000) &&
              milestone.proposal.evidence.trim())) &&
          isOptionalText(milestone.routine, 200) &&
          isOptionalText(milestone.tip, 240) &&
          isOptionalText(milestone.context, 280) &&
          prior(milestone.after, nodeIndex) &&
          prior(milestone.within, nodeIndex) &&
          (milestone.target === undefined ||
            (Number.isInteger(milestone.target) && milestone.target > 0 && milestone.target <= 9999)) &&
          (!saved ||
            ((milestone.link === undefined || milestone.link === "" || isIdentifier(milestone.link)) &&
              (milestone.due === undefined ||
                milestone.due === "" ||
                (text(milestone.due, 10) && milestone.due.length === 10 && recordDate(milestone.due))) &&
              isOptionalText(milestone.proof, 1000) &&
              (milestone.when === undefined ||
                milestone.when === "" ||
                (recordDate(milestone.when) && milestone.proof?.trim())))),
      )
    )
      return false;
    return outline(journeyPath).rows.every(
      (outlineRow) =>
        (!outlineRow.milestone.when || outlineRow.done === outlineRow.total) &&
        (!outlineRow.milestone.proposal || !outlineRow.total),
    );
  }
  function valid(journeyData) {
    try {
      if (journeyData === undefined) return true;
      const identifiers = new Set();
      return (
        fields(journeyData, Object.keys(blank())) &&
        text(journeyData.name, 60) &&
        text(journeyData.roles, 200) &&
        text(journeyData.gear, 200) &&
        text(journeyData.party, 200) &&
        [
          "cat",
          "leaf",
          "star",
          "sun",
          "moon",
          "book",
          "cup",
          "heart",
          "house",
          "case",
          "apple",
          "drop",
        ].includes(journeyData.avatar) &&
        typeof journeyData.plain === "boolean" &&
        text(journeyData.equipped, 80) &&
        Array.isArray(journeyData.paths) &&
        journeyData.paths.length <= 200 &&
        journeyData.paths.every((journeyPath) => checkPath(journeyPath, true, identifiers)) &&
        isObject(journeyData.chapters) &&
        Object.entries(journeyData.chapters).every(
          ([periodKey, value]) =>
            (periodKey === "undated" || /^\d{4}(-(?:0[1-9]|1[0-2]))?$/.test(periodKey)) && text(value, 1600),
        )
      );
    } catch {
      return false;
    }
  }
  function parse(sourceText) {
    if (typeof sourceText !== "string" || new TextEncoder().encode(sourceText).length > 262144)
      fail("Choose a journey smaller than 256 KB.");
    let data;
    try {
      data = JSON.parse(sourceText);
    } catch {
      fail("Check that the journey JSON is complete.");
    }
    if (
      !fields(data, ["format", "paths"]) ||
      ![format, legacy].includes(data.format) ||
      !Array.isArray(data.paths) ||
      !data.paths.length ||
      data.paths.length > 40
    )
      fail("Use a kotsukotsu journey with 1 to 40 paths.");
    const names = new Set();
    data.paths.forEach((journeyPath, pathIndex) => {
      if (!checkPath(journeyPath, false) || !journeyPath.nodes.length)
        fail(
          "Check path " +
            (pathIndex + 1) +
            ". Each step needs a name and challenge. A title needs a name for the award and must be at the top level. Parents must come earlier. Results, IDs and history cannot be imported.",
        );
      if (
        data.format === legacy &&
        journeyPath.nodes.some((milestone) => milestone.kind !== undefined || milestone.within !== undefined)
      )
        fail("Use journey/2 for steps and titles.");
      for (const milestone of journeyPath.nodes) milestone.kind ??= "legacy";
      if (names.has(key(journeyPath.name))) fail("Use a different name for each path.");
      names.add(key(journeyPath.name));
    });
    return data.paths;
  }
  function share(journeyPath) {
    if (!journeyPath.nodes.length) fail("Add a quest first.");
    let output = JSON.stringify(
      {
        format,
        paths: [
          {
            name: journeyPath.name,
            role: journeyPath.role,
            skill: journeyPath.skill,
            nodes: journeyPath.nodes.map((milestone) =>
              Object.fromEntries(
                nodeKeys
                  .filter((fieldName) => milestone[fieldName] !== undefined)
                  .map((fieldName) => [fieldName, milestone[fieldName]]),
              ),
            ),
          },
        ],
      },
      null,
      2,
    );
    if (new TextEncoder().encode(output).length > 262144) output = JSON.stringify(JSON.parse(output));
    parse(output);
    return output;
  }
  function matchRoutine(milestone, tasks) {
    if (!milestone.routine) return;
    const matches = tasks.filter(
      (candidateRoutine) =>
        !candidateRoutine.archived &&
        !candidateRoutine.sample &&
        key(candidateRoutine.title) === key(milestone.routine),
    );
    return matches.length === 1 ? matches[0] : undefined;
  }
  function merge(current, paths, createIdentifier, tasks = []) {
    const journeyData = current || blank(),
      names = new Set(journeyData.paths.map((journeyPath) => key(journeyPath.name))),
      added = [];
    for (const journeyPath of parse(
      JSON.stringify({
        format,
        paths,
      }),
    )) {
      if (names.has(key(journeyPath.name))) continue;
      names.add(key(journeyPath.name));
      const { optional, ...path } = journeyPath;
      added.push({
        ...path,
        id: createIdentifier(),
        nodes: journeyPath.nodes.map((milestone) => {
          const { routine, proposal, ...rest } = milestone;
          return {
            ...rest,
            id: createIdentifier(),
            link: matchRoutine(milestone, tasks)?.id || "",
          };
        }),
      });
    }
    if (!added.length) fail("Those paths are already in your journey.");
    const next = {
      ...journeyData,
      paths: [...journeyData.paths, ...added],
    };
    if (!valid(next)) fail("There is room for 200 paths. Try fewer at a time.");
    return next;
  }
  function removeNode(path, index) {
    const promoted = path.nodes[index].within;
    const shift = (referenceIndex) =>
      referenceIndex == null ? null : referenceIndex > index ? referenceIndex - 1 : referenceIndex;
    return path.nodes
      .filter((unused, nodeIndex) => nodeIndex !== index)
      .map((milestone) => ({
        ...milestone,
        after: shift(milestone.after === index ? null : milestone.after),
        within: shift(milestone.within === index ? promoted : milestone.within),
      }));
  }
  function facts(state, until, period = "") {
    const journeyData = state.journey || blank();
    const include = (calendarDay) => calendarDay <= until && calendarDay.startsWith(period);
    const logs = Object.entries(state.logs)
      .filter(
        ([entryKey, checkIn]) => include(entryKey.slice(-10)) && ["done", "mini"].includes(checkIn.status),
      )
      .map(([entryKey, checkIn]) => ({
        day: entryKey.slice(-10),
        task: entryKey.slice(0, -11),
        area: checkIn.area,
        title: checkIn.title,
        small: checkIn.status === "mini",
      }))
      .sort((firstLog, secondLog) => firstLog.day.localeCompare(secondLog.day));
    const wins = journeyData.paths
      .flatMap((journeyPath) =>
        journeyPath.nodes
          .filter(
            (milestone) =>
              !step(milestone) &&
              milestone.when &&
              (milestone.when === "undated" ? !period || period === "undated" : include(milestone.when)),
          )
          .map((milestone) => ({
            ...milestone,
            path: journeyPath.name,
            role: journeyPath.role,
          })),
      )
      .sort((firstWin, secondWin) => firstWin.when.localeCompare(secondWin.when));
    const countBy = (records, groupBy) => {
      const countsByGroup = new Map();
      for (const value of records) {
        let groupKey = groupBy(value);
        countsByGroup.set(groupKey, (countsByGroup.get(groupKey) || 0) + 1);
      }
      return countsByGroup;
    };
    const areas = countBy(logs, (checkIn) => checkIn.area),
      counts = countBy(logs, (checkIn) => checkIn.task);
    const days = [...new Set(logs.map((checkIn) => checkIn.day))];
    const small = logs.filter((checkIn) => checkIn.small).length;
    const comeBack = days.find(
      (calendarDay, dayIndex) =>
        dayIndex && Date.parse(calendarDay) - Date.parse(days[dayIndex - 1]) >= 8 * 86400000,
    );
    return {
      logs,
      wins,
      areas,
      counts,
      days,
      small,
      comeBack,
    };
  }
  function earned(journeyFacts) {
    return journeyFacts.wins.filter((milestone) => milestone.kind === "title" && milestone.proof?.trim());
  }
  const tiers = [
    ["Stone", 0],
    ["Bronze", 50],
    ["Silver", 200],
    ["Gold", 500],
    ["Mythril", 1000],
  ];
  function rank(experiencePoints) {
    let tierIndex = 0;
    while (tiers[tierIndex + 1] && experiencePoints >= tiers[tierIndex + 1][1]) tierIndex++;
    const [name, start] = tiers[tierIndex],
      next = tiers[tierIndex + 1];
    return {
      index: tierIndex,
      name,
      start,
      next: next?.[0],
      end: next?.[1],
    };
  }
  function experience(plannerData, journeyFacts, until) {
    const skills = new Map(),
      areas = new Map(),
      paths = new Map();
    const getSkill = (name) => {
      const skillKey = key(name);
      if (!skills.has(skillKey))
        skills.set(skillKey, {
          name: name.trim(),
          experiencePoints: 0,
          links: new Set(),
        });
      return skills.get(skillKey);
    };
    let steps = 0;
    for (const [identifier, checkInCount] of journeyFacts.areas) areas.set(identifier, checkInCount * 10);
    for (const linkedRoutine of plannerData.tasks)
      if (linkedRoutine.skill?.trim()) getSkill(linkedRoutine.skill).links.add(linkedRoutine.id);
    for (const journeyPath of plannerData.journey?.paths || []) {
      const skill = getSkill(journeyPath.skill?.trim() || journeyPath.name),
        links = new Set();
      let experiencePoints = 0;
      for (const outlineRow of outline(journeyPath).rows) {
        const milestone = outlineRow.milestone;
        if (milestone.link) {
          links.add(milestone.link);
          skill.links.add(milestone.link);
        } else if (
          step(milestone) &&
          !outlineRow.total &&
          milestone.when &&
          milestone.when !== "undated" &&
          milestone.when <= until
        ) {
          steps++;
          experiencePoints += 10;
          skill.experiencePoints += 10;
        }
      }
      for (const identifier of links) experiencePoints += (journeyFacts.counts.get(identifier) || 0) * 10;
      paths.set(journeyPath.id, experiencePoints);
    }
    for (const skillProgress of skills.values())
      for (const identifier of skillProgress.links)
        skillProgress.experiencePoints += (journeyFacts.counts.get(identifier) || 0) * 10;
    return {
      areas,
      paths,
      skills: [...skills.values()]
        .filter((item) => item.experiencePoints)
        .sort((firstSkill, secondSkill) => secondSkill.experiencePoints - firstSkill.experiencePoints),
      steps,
      total: (steps + journeyFacts.logs.length) * 10,
    };
  }
  function prose(plannerData, period, until) {
    const journeyFacts = facts(plannerData, until, period),
      lines = [];
    const number = (quantity, word) => quantity + " " + word + (quantity === 1 ? "" : "s");
    const stamp = (calendarDay) =>
      new Date(calendarDay + "T12:00:00").toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
      });
    if (journeyFacts.logs.length) {
      const first = journeyFacts.logs[0],
        day = stamp(first.day);
      const best = [...journeyFacts.counts].sort((firstItem, secondItem) => secondItem[1] - firstItem[1])[0];
      const last = journeyFacts.logs.filter((checkIn) => checkIn.task === best[0]).at(-1);
      lines.push(
        "On " +
          day +
          " you " +
          (first.small ? "chose the smaller version of " : "checked off ") +
          "“" +
          first.title +
          "”.",
      );
      if (journeyFacts.logs.length > 1) {
        const names = plannerData.areas
          .filter((lifeArea) => journeyFacts.areas.has(lifeArea.id))
          .map((lifeArea) => lifeArea.name);
        const breadth = names.length > 1 ? " across " + number(names.length, "part") + " of your life" : "";
        lines.push(
          "You made " +
            number(journeyFacts.logs.length, "check-in") +
            " on " +
            (journeyFacts.days.length === 1
              ? "that day"
              : number(journeyFacts.days.length, "different day")) +
            breadth +
            ".",
        );
        if (best[1] > 1)
          lines.push(
            "One familiar thread was “" +
              last.title +
              "”. You recorded it " +
              (best[1] === 2 ? "twice" : number(best[1], "time")) +
              ".",
          );
        if (journeyFacts.small > 1 || (journeyFacts.small && !first.small))
          lines.push(
            "You chose a smaller version " +
              (journeyFacts.small === 1 ? "once" : number(journeyFacts.small, "time")) +
              ".",
          );
        if (journeyFacts.comeBack)
          lines.push(
            "On " +
              stamp(journeyFacts.comeBack) +
              ", after a gap in the record, you picked things up with “" +
              journeyFacts.logs.find((checkIn) => checkIn.day === journeyFacts.comeBack).title +
              "”.",
          );
      }
    }
    if (period === "undated" && journeyFacts.wins.length) {
      lines.push(
        "Your record holds " +
          number(journeyFacts.wins.length, "milestone") +
          " without exact dates. They belong to your story even without a place on the calendar.",
      );
      for (const journeyPath of [...new Set(journeyFacts.wins.map((milestone) => milestone.path))].slice(
        0,
        4,
      )) {
        const items = journeyFacts.wins.filter((milestone) => milestone.path === journeyPath);
        lines.push(
          "In " +
            journeyPath +
            " you recorded “" +
            items[0].name +
            "”" +
            (items.length > 1 ? " and " + number(items.length - 1, "other milestone") : "") +
            ".",
        );
      }
    } else if (journeyFacts.wins.length) {
      if (journeyFacts.wins.length > 3)
        lines.push(
          "You recorded " + number(journeyFacts.wins.length, "milestone") + ". Here are the latest three.",
        );
      for (const collection of journeyFacts.wins
        .filter((milestone) => milestone.when !== "undated")
        .slice(-3))
        lines.push(
          (collection.when.length === 10
            ? "On " + stamp(collection.when)
            : "In " +
              (collection.when.length === 4
                ? collection.when
                : new Date(collection.when + "-01T12:00:00").toLocaleDateString("en-GB", {
                    month: "long",
                    year: "numeric",
                  }))) +
            " you marked “" +
            collection.name +
            "” complete in " +
            collection.path +
            ".",
        );
    }
    const note = plannerData.journey?.chapters?.[period];
    if (note) lines.push(note);
    return lines;
  }
  return {
    format,
    recordDate,
    blank,
    valid,
    parse,
    key,
    merge,
    share,
    matchRoutine,
    removeNode,
    facts,
    earned,
    prose,
    limit,
    outline,
    step,
    experience,
    rank,
    tiers,
  };
})();
if (typeof module !== "undefined") module.exports = Journey;
