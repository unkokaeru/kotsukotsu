"use strict";

const JourneyView = (() => {
  const currentJourney = () => plannerState.journey || Journey.blank();
  const facts = () => Journey.facts(plannerState, today());
  const path = (identifier) => currentJourney().paths.find((journeyPath) => journeyPath.id === identifier);
  const parent = (identifier) =>
    currentJourney().paths.find((journeyPath) =>
      journeyPath.nodes.some((milestone) => milestone.id === identifier),
    );
  const node = (identifier) => parent(identifier)?.nodes.find((milestone) => milestone.id === identifier);
  const titleOf = (journeyFacts) =>
    Journey.earned(journeyFacts).find((milestone) => milestone.id === currentJourney().equipped)?.title;
  const label = (adventureLabel, plain) => (currentJourney().plain ? plain : adventureLabel);
  const count = (quantity, word) => quantity + " " + word + (quantity === 1 ? "" : "s");
  const journeyButton = (actionType, buttonText, buttonStyle = "soft wide", buttonValue = "") =>
    actionButton("journey:" + actionType, buttonText, buttonStyle, buttonValue);
  const row = (actionType, identifier, head, info, imageName = "star") =>
    journeyButton(
      actionType,
      sprite(imageName, 26) +
        `<div class="grow"><b>${escapeMarkup(head)}</b>${supportingText(escapeMarkup(info))}</div>` +
        icon("right", 16),
      "journeyRow",
      identifier,
    );
  const group = (content) => `<div class="panel journeyGroup">${content}</div>`;
  const note = (headingText, identifier, inputText = "", limit = 320, rows = 3) =>
    `<label class="field">${escapeMarkup(headingText)}<textarea name="${identifier}" rows="${rows}" maxlength="${limit}">${escapeMarkup(inputText)}</textarea></label>`;
  const input = (headingText, identifier, value = "", maximumLength = 80, required = false) =>
    field(
      headingText,
      identifier,
      value,
      "text",
      `maxlength="${maximumLength}" ${required ? "required" : ""}`,
    );
  const todayYear = () => today().slice(0, 4);
  const displayWhen = (calendarDay) =>
    calendarDay === "undated"
      ? "Date unknown"
      : calendarDay.length === 10
        ? formatDate(calendarDay, {
            day: "numeric",
            month: "short",
            year: "numeric",
          })
        : periodName(calendarDay);
  const periodName = (calendarDay) =>
    calendarDay === "undated"
      ? "Beyond the calendar"
      : calendarDay.length === 4
        ? calendarDay
        : formatDate(calendarDay + "-01", {
            month: "long",
            year: "numeric",
          });
  const menu = (items, value) => optionMarkup(items, value);
  const tabs = ["Paths", "Titles", "Life story"];
  let view = "",
    key = "",
    previous = null,
    review = null,
    copy = "",
    period = "",
    draftTitle = null;
  function display(name, body, up = null) {
    previous = up;
    const markup = up
      ? journeyButton("Back", icon("left", 16) + escapeMarkup(up[2] || "Back"), "text journeyBack")
      : `<div class="segment journeyTabs">${tabs.map((headingText, index) => journeyButton(["Paths", "Titles", "Book"][index], index === 1 ? label(headingText, "Records") : headingText, view === ["Paths", "Titles", "Book"][index] ? "on" : "")).join("")}</div>`;
    modalView("journey", name, markup + body, "setup journey");
  }
  function entry() {
    const data = currentJourney(),
      journeyFacts = facts(),
      name = data.name || "Your journey",
      equippedTitle = titleOf(journeyFacts);
    return journeyButton(
      "Paths",
      sprite(data.avatar, 36) +
        `<div class="grow"><h3>${escapeMarkup(name)}</h3>${supportingText(escapeMarkup(!data.plain && equippedTitle ? equippedTitle : data.paths.length ? count(data.paths.length, "path") + " · " + count(journeyFacts.wins.length, "milestone") + " · Life story" : label("Skill trees, titles & your life story", "Paths, records & your life story")))}</div>` +
        icon("right", 17),
      "panel story journeyEntry",
    );
  }
  const back = () => (previous ? show(...previous) : closeView());
  function profile(journeyFacts) {
    const data = currentJourney(),
      equippedTitle = titleOf(journeyFacts),
      roles = [
        ...new Set(
          [...data.roles.split(","), ...data.paths.map((journeyPath) => journeyPath.role || "")]
            .map((routine) => routine.trim())
            .filter(Boolean),
        ),
      ];
    return `<section class="panel journeyHero${plannerState.settings.plain || data.plain ? " flat" : ""}">
            ${line(`<div class="journeyAvatar">${sprite(data.avatar, 42)}</div>`, journeyButton("Profile", icon("edit", 16) + " Profile", "soft"))}
            <h2>${escapeMarkup(data.name || "Your journey")}</h2>
            ${equippedTitle && !data.plain ? `<b class="journeyEquipped">${sprite("star", 18)} ${escapeMarkup(equippedTitle)}</b>` : ""}
            ${roles.length ? supportingText(escapeMarkup(roles.join(" · "))) : supportingText("Choose a project or record a past achievement.")}
            ${data.gear || data.party ? `<details><summary>${label("Equipment & party", "Tools & support")}</summary>${supportingText(escapeMarkup([data.gear, data.party].filter(Boolean).join("\n")))}</details>` : ""}
        </section>`;
  }
  function meter(experiencePoints) {
    const rankDetails = Journey.rank(experiencePoints);
    return `<div class="journeyMeter">${line(`<strong>${rankDetails.name}</strong>`, `<b>${experiencePoints.toLocaleString()} XP</b>`)}
          ${rankDetails.end ? bar(experiencePoints - rankDetails.start, rankDetails.end - rankDetails.start) + supportingText(rankDetails.end - experiencePoints + " XP to " + rankDetails.next) : supportingText("Highest tier · practice continues")}</div>`;
  }
  function experienceCard(experienceSummary) {
    const rankDetails = Journey.rank(experienceSummary.total);
    return journeyButton(
      "Experience",
      `<span class="journeyStone gem${rankDetails.index}" aria-hidden="true">${sprite("star", 23)}</span><div class="grow">${meter(experienceSummary.total)}</div>${icon("right", 16)}`,
      "journeyExperience",
    );
  }
  function experience() {
    const journeyFacts = facts(),
      experienceSummary = Journey.experience(plannerState, journeyFacts, today());
    const rows = (experienceRows) =>
      group(
        experienceRows
          .map(
            ([name, experiencePoints, imageName]) =>
              `<div class="journeyRow">${sprite(imageName, 26)}<div class="grow"><b>${escapeMarkup(name)}</b>${meter(experiencePoints)}</div></div>`,
          )
          .join(""),
      );
    display(
      "Practice history",
      `<section class="panel journeyBox">${meter(experienceSummary.total)}
            <p>${count(journeyFacts.logs.length, "check-in")} · ${count(experienceSummary.steps, "project step")}</p>
            ${supportingText("Your tier shows how much you’ve logged here. It says nothing about your ability. There’s no streak to lose.")}
            <details><summary>How XP works</summary>
            <p>Every full or small check-in earns 10 XP. A finished project step earns 10 XP if it has no smaller steps or linked routine. A linked routine counts through its check-ins. Titles and past awards carry no points.</p>
            <p>${Journey.tiers.map(([name, minimum]) => name + " " + minimum).join(" · ")} XP</p>
            <p>Skill and area totals are different views of your history. Linking one routine twice to the same skill counts it once. The overall total counts each check-in once across all skills. Edits and undo recalculate these totals.</p></details></section>
            <h3 class="section">Skills</h3>${supportingText("Name a skill on a routine or path. Matching names combine past practice. An unnamed path uses its own name.")}
            ${experienceSummary.skills.length ? rows(experienceSummary.skills.map((skillProgress) => [skillProgress.name, skillProgress.experiencePoints, "leaf"])) : ""}
            <h3 class="section">Life areas</h3>${supportingText("Areas appear after the first check-in.")}
            ${rows(plannerState.areas.filter((lifeArea) => experienceSummary.areas.has(lifeArea.id)).map((lifeArea) => [lifeArea.name, experienceSummary.areas.get(lifeArea.id), lifeArea.icon]))}`,
      ["Paths"],
    );
  }
  const targetDate = (milestone) =>
    milestone?.due && !milestone.when
      ? " · " +
        formatDate(milestone.due, {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "";
  function paths() {
    const data = currentJourney(),
      journeyFacts = facts(),
      experiencePoints = Journey.experience(plannerState, journeyFacts, today());
    const items = data.paths
      .map((journeyPath) => {
        const done = journeyPath.nodes.filter((milestone) => milestone.when).length;
        const outline = Journey.outline(journeyPath),
          next = outline.next?.milestone;
        const goal = journeyPath.nodes.find((milestone) => milestone.kind === "title" && !milestone.when);
        return journeyButton(
          "Tree",
          `<div class="grow">${line(`<b>${escapeMarkup(journeyPath.name)}</b>`, `<small>${done} / ${journeyPath.nodes.length}</small>`)}
                ${bar(done, journeyPath.nodes.length)}${supportingText(escapeMarkup(next ? "Next · " + next.name + targetDate(next) : journeyPath.nodes.length ? "All recorded" : "Add your first step"))}
                ${!data.plain && (goal || experiencePoints.paths.get(journeyPath.id)) ? `<small class="journeyTrail">${escapeMarkup([goal?.title, experiencePoints.paths.get(journeyPath.id) ? experiencePoints.paths.get(journeyPath.id) + " XP" : ""].filter(Boolean).join(" · "))}</small>` : ""}</div>${icon("right", 18)}`,
          "panel journeyPath",
          journeyPath.id,
        );
      })
      .join("");
    display(
      "Journey",
      profile(journeyFacts) +
        (data.plain ? "" : experienceCard(experiencePoints)) +
        line(
          title(label("Skill trees", "Paths")),
          journeyButton("NewPath", icon("plus", 15) + " New", "text"),
          "section",
        ) +
        (items || supportingText("Start with a big goal. Break it into steps as you go.")) +
        journeyButton(
          "Presets",
          "Browse " + Library.paths.length + " starter paths",
          items ? "soft wide" : "primary wide",
        ) +
        journeyButton("Import", "Import a journey", "outline wide") +
        journeyButton("Prompt", "Get a prompt for a chat app", "text wide") +
        (data.plain && experiencePoints.areas.size
          ? group(
              plannerState.areas
                .filter((lifeArea) => experiencePoints.areas.has(lifeArea.id))
                .map(
                  (lifeArea) =>
                    `<div class="journeyRow">${escapeMarkup(lifeArea.name)} · ${count(journeyFacts.areas.get(lifeArea.id), "check-in")}</div>`,
                )
                .join(""),
            )
          : ""),
    );
  }
  function branchMap(journeyPath) {
    if (
      plannerState.settings.plain ||
      journeyPath.nodes.length < 3 ||
      journeyPath.nodes.length > 14 ||
      !journeyPath.nodes.some((milestone) => milestone.within != null || milestone.after != null)
    )
      return "";
    const depth = [],
      columns = [];
    journeyPath.nodes.forEach((milestone, index) => {
      const predecessorIndex = milestone.within ?? milestone.after,
        nodeDepth = predecessorIndex == null ? 0 : depth[predecessorIndex] + 1;
      depth.push(nodeDepth);
      (columns[nodeDepth] ??= []).push(index);
    });
    const maximum = Math.max(...columns.map((columnEntries) => columnEntries.length));
    if (maximum > 5 || columns.length > 5) return "";
    const positions = journeyPath.nodes.map((milestone, index) => {
      const column = columns[depth[index]];
      return [
        ((depth[index] + 0.5) * 100) / columns.length,
        ((column.indexOf(index) + 0.5) * 100) / column.length,
      ];
    });
    const edges = journeyPath.nodes
      .map((milestone, index) => {
        const parentIndex = milestone.within ?? milestone.after;
        if (parentIndex == null) return "";
        const [parentLeft, parentTop] = positions[parentIndex],
          [childLeft, childTop] = positions[index],
          midpoint = (childLeft + parentLeft) / 2;
        return `<path vector-effect="non-scaling-stroke" d="M${parentLeft} ${parentTop} C${midpoint} ${parentTop} ${midpoint} ${childTop} ${childLeft} ${childTop}"/>`;
      })
      .join("");
    const pins = journeyPath.nodes
      .map((milestone, index) =>
        actionButton(
          "journey:Quest",
          String(index + 1),
          "journeyPin" + (milestone.when ? " achieved" : "") + (milestone.kind === "title" ? " goal" : ""),
          milestone.id,
          index + 1 + ". " + milestone.name + (milestone.when ? ", recorded" : ""),
          `style="left:${positions[index][0]}%;top:${positions[index][1]}%"`,
        ),
      )
      .join("");
    return `<div class="panel journeyMap" style="height:${maximum * 54 + 12}px"><svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">${edges}</svg>${pins}</div>`;
  }
  const legacy = (milestone) => !milestone.kind || milestone.kind === "legacy";
  function nodesView(journeyPath, rows, journeyFacts) {
    return rows
      .map(({ milestone, index, total, done }) => {
        const number = journeyFacts.counts.get(milestone.link) || 0;
        const info = milestone.when
          ? "Recorded · " + displayWhen(milestone.when)
          : total
            ? done + " / " + count(total, "step") + " complete"
            : milestone.link && original(milestone.link)
              ? number +
                " / " +
                (milestone.target || 1) +
                " check-ins" +
                (number >= (milestone.target || 1) ? " · Review" : "")
              : milestone.kind === "title"
                ? "Ready for evidence"
                : legacy(milestone)
                  ? "Earlier milestone"
                  : "Ready to work on";
        return journeyButton(
          "Quest",
          `<span class="journeyNode">${milestone.when ? icon("check", 18) : index + 1}</span><div class="grow">${!currentJourney().plain && milestone.kind === "title" ? `<small class="journeyTrail">${sprite("star", 16)} ${escapeMarkup(milestone.title)}</small>` : ""}<b>${escapeMarkup(milestone.name)}</b>${total ? bar(done, total) : ""}${supportingText(escapeMarkup(info + targetDate(milestone)))}</div>${icon("right", 15)}`,
          "journeyQuest" + (milestone.when ? " won" : ""),
          milestone.id,
        );
      })
      .join("");
  }
  function tree(journeyPath) {
    const journeyFacts = facts(),
      outline = Journey.outline(journeyPath);
    const done = journeyPath.nodes.filter((milestone) => milestone.when).length,
      goal = outline.roots.find(
        (outlineRow) => !outlineRow.milestone.when && outlineRow.milestone.kind === "title",
      );
    const next = outline.next;
    const roots = outline.roots;
    display(
      journeyPath.name,
      `${line(`<b>${done} of ${journeyPath.nodes.length} recorded</b>`, journeyButton("EditPath", "Edit path", "text", journeyPath.id))}${bar(done, journeyPath.nodes.length)}
            ${supportingText(escapeMarkup([journeyPath.role, journeyPath.skill].filter(Boolean).join(" · ")))}
            ${next && next.depth ? row("Quest", next.milestone.id, next.milestone.name, "Next step · " + journeyPath.nodes[next.milestone.within].name + targetDate(next.milestone), "leaf") : ""}
            ${branchMap(journeyPath)}
            ${journeyPath.nodes.length > 4 ? '<label class="field">Find a step<input type="search" id="journeyFind" placeholder="Search all branches"></label>' : ""}
            <div id="journeyResults" class="journeyTree">${nodesView(journeyPath, roots, journeyFacts)}</div>
            ${!journeyPath.nodes.length ? supportingText("Choose a final outcome or start with the work. Open any unfinished item to break it down.") : ""}
            ${goal ? journeyButton("Bulk", "Add steps to the goal", "primary wide", goal.milestone.id) : journeyButton("Goal", label("Plan a title", "Plan a major outcome"), "primary wide", journeyPath.id)}
            ${journeyButton("NewQuest", "Add a top-level step", "soft wide", journeyPath.id)}
            ${journeyPath.nodes.length ? journeyButton("Share", "Share this path", "outline wide", journeyPath.id) : ""}`,
      ["Paths", "", "All paths"],
    );
    if (findElement("#journeyFind"))
      findElement("#journeyFind").oninput = (event) => {
        const query = Journey.key(event.target.value);
        const found = query
          ? outline.rows.filter((outlineRow) =>
              Journey.key(
                [outlineRow.milestone.name, outlineRow.milestone.title, outlineRow.milestone.challenge].join(
                  " ",
                ),
              ).includes(query),
            )
          : roots;
        findElement("#journeyResults").innerHTML =
          nodesView(journeyPath, found, journeyFacts) || supportingText("No match in this path.");
      };
  }
  function quest(milestone) {
    const journeyPath = parent(milestone.id),
      prerequisite = journeyPath.nodes[milestone.after],
      data = currentJourney(),
      journeyFacts = facts(),
      routine = original(milestone.link),
      total = journeyFacts.counts.get(milestone.link) || 0;
    const { rows } = Journey.outline(journeyPath),
      outlineRow = rows[journeyPath.nodes.indexOf(milestone)],
      up = journeyPath.nodes[milestone.within],
      step = Journey.step(milestone),
      ready = outlineRow.total === outlineRow.done;
    const route = up ? ["Quest", up.id, up.name] : ["Tree", journeyPath.id, journeyPath.name];
    display(
      step
        ? "Project step"
        : milestone.kind === "title"
          ? label("Title", "Major outcome")
          : "Earlier milestone",
      `
            ${up ? journeyButton("Tree", icon("steps", 16) + escapeMarkup(journeyPath.name) + " · All branches", "text wide", journeyPath.id) : ""}
            <div class="panel journeyBox">
            ${!data.plain && !step ? `<div class="eyebrow">${legacy(milestone) ? "Earlier name" : milestone.when ? "Earned" : "Title"} · ${escapeMarkup(milestone.title)}</div>` : ""}
            ${title(milestone.name)}${targetDate(milestone) ? supportingText(escapeMarkup("Target" + targetDate(milestone))) : ""}${milestone.challenge !== milestone.name ? `<p>${escapeMarkup(milestone.challenge)}</p>` : ""}${milestone.tip ? supportingText(escapeMarkup(milestone.tip)) : ""}
            ${milestone.context ? `<p class="inset">${escapeMarkup(milestone.context)}</p>` : ""}
            ${outlineRow.total ? bar(outlineRow.done, outlineRow.total) + supportingText(outlineRow.done + " of " + count(outlineRow.total, "step") + " complete") : ""}</div>
            ${prerequisite ? row("Quest", prerequisite.id, prerequisite.name, "Suggested first · " + (prerequisite.when ? "Recorded" : "Optional"), "leaf") : ""}
            ${routine ? `<div class="panel journeyBox"><b>${escapeMarkup(routine.title)}</b>${bar(total, milestone.target || 1)}${supportingText("All-time practice · " + total + " of " + (milestone.target || 1) + " check-ins. You decide when the work is complete.")}${routine.paused || routine.archived ? supportingText("Routine paused or archived.") : schedule(plannerState, today()).some((index) => index.id === routine.id) ? journeyButton("Practice", "Open today’s routine", "soft wide", routine.id) : ""}</div>` : milestone.link ? supportingText("This routine is gone. You can link another in Edit.") : ""}
            ${milestone.when ? `<h3>Recorded · ${escapeMarkup(displayWhen(milestone.when))}</h3>${supportingText(escapeMarkup(milestone.proof))}${!data.plain && milestone.kind === "title" ? equipButton(milestone.id) : ""}${journeyButton("Record", "Edit record", "soft wide", milestone.id)}${journeyButton("Portfolio", "Preview a portfolio note", "outline wide", milestone.id)}` : ready ? (step ? journeyButton("Done", "Complete step" + (!data.plain && !milestone.link && !outlineRow.total ? " · +10 XP" : ""), "primary wide", milestone.id) : journeyButton("Record", milestone.kind === "title" ? label("Confirm title with evidence", "Record evidence") : "Record what I did", "primary wide", milestone.id)) : supportingText("Finish the remaining steps first.")}
            ${!milestone.when ? journeyButton("Bulk", icon("plus", 16) + "Break into steps", "soft wide", milestone.id) : ""}
            ${outlineRow.children.length ? `<div class="journeyTree">${nodesView(journeyPath, outlineRow.children, journeyFacts)}</div>` : ""}
            ${journeyButton("EditQuest", "Edit & link routine", "outline wide", milestone.id)}
            ${milestone.when && !outlineRow.locked ? journeyButton("Reopen", "Reopen milestone", "text wide", milestone.id) : ""}
            ${outlineRow.locked ? supportingText("Reopen the completed parent first to remove or reopen this step.") : journeyButton("Remove", "Remove from path", "text wide", milestone.id)}`,
      route,
    );
  }
  function equipButton(identifier) {
    return journeyButton(
      "Equip",
      currentJourney().equipped === identifier ? "Take off title" : "Wear this title",
      "primary wide",
      identifier,
    );
  }
  function titles() {
    const journeyFacts = facts(),
      data = currentJourney(),
      rewards = data.plain ? journeyFacts.wins : Journey.earned(journeyFacts);
    const earlier = journeyFacts.wins.filter(legacy);
    const list = rewards
      .slice()
      .reverse()
      .map((milestone) =>
        row(
          "Quest",
          milestone.id,
          label(milestone.title, milestone.name),
          (!data.plain && data.equipped === milestone.id ? "Wearing · " : "") +
            label(milestone.name, displayWhen(milestone.when)),
        ),
      )
      .join("");
    display(
      label("Titles", "Records"),
      `${line(title(count(rewards.length, label("title", "record"))), journeyButton("Goal", "Add your own", "text"), "section")}
            ${supportingText(label("Save a title for a major accomplishment. Finish its steps and record the evidence. No amount of XP awards a title.", "Record major outcomes here. Use project steps for everyday work."))}
            ${list ? group(list) : ""}${journeyButton("Shelf", label("Browse distinctions", "Browse outcomes"), "primary wide")}
            ${!data.plain && earlier.length ? journeyButton("Earlier", "Review " + count(earlier.length, "earlier record"), "soft wide") : ""}`,
    );
  }
  function earlier() {
    const entries = facts().wins.filter(legacy);
    display(
      "Earlier records",
      form(
        "journeyForm",
        `<p>Earlier versions named every milestone. Your dates and evidence are safe. Select only the major achievements you want to keep as titles.</p>
          ${entries.map((milestone) => `<label class="journeyPick"><input type="checkbox" name="keep" value="${escapeMarkup(milestone.id)}"><span>${escapeMarkup(milestone.title)}${supportingText(escapeMarkup(milestone.name + " · " + displayWhen(milestone.when)))}${supportingText(escapeMarkup(milestone.proof))}</span></label>`).join("")}`,
        "Confirm selected titles",
      ),
      ["Titles"],
    );
  }
  const bank = [
    ...Library.titles,
    ...Library.paths.map((journeyPath) => ({
      ...journeyPath.nodes[0],
      group: "Project outcomes",
    })),
  ];
  function shelf() {
    display(
      label("Title ideas", "Milestone ideas"),
      `<p>${bank.length} examples. Choose a major outcome you can back up with evidence. You can add steps after saving.</p>
            <label class="field">Search<input id="journeySearch" type="search" placeholder="Try degree, book or service"></label>
            ${selectField("Category", "journeyGroup", optionMarkup([["", "All categories"], ...[...new Set(bank.map((milestone) => milestone.group))].map((category) => [category, category])], ""))}
            <div id="journeyMatches" aria-live="polite"></div>`,
      ["Titles"],
    );
    const filter = () => {
      const term = Journey.key(findElement("#journeySearch").value),
        groupEntry = findElement('[name="journeyGroup"]').value;
      const matches = bank.flatMap((milestone, index) =>
        (!groupEntry || groupEntry === milestone.group) &&
        Journey.key(
          [
            currentJourney().plain ? "" : milestone.title,
            milestone.name,
            milestone.challenge,
            milestone.group,
          ].join(" "),
        ).includes(term)
          ? [
              row(
                "Idea",
                String(index),
                label(milestone.title, milestone.name),
                label(milestone.name, milestone.group),
              ),
            ]
          : [],
      );
      findElement("#journeyMatches").innerHTML = matches.length
        ? group(matches.join(""))
        : supportingText("No matching ideas.") + journeyButton("Goal", "Write your own", "soft wide");
    };
    findElement("#journeySearch").oninput = filter;
    findElement('[name="journeyGroup"]').onchange = filter;
    filter();
  }
  function book() {
    const journeyFacts = facts(),
      data = currentJourney();
    const dates = [
      ...journeyFacts.logs.map((checkIn) => checkIn.day),
      ...journeyFacts.wins
        .filter((achievement) => achievement.when !== "undated")
        .map((achievement) => achievement.when),
      ...Object.keys(plannerState.journal),
      ...Object.keys(data.chapters).filter((calendarDay) => calendarDay !== "undated"),
      today(),
    ];
    const years = [...new Set(dates.map((calendarDay) => calendarDay.slice(0, 4)))].sort().reverse();
    if (journeyFacts.wins.some((milestone) => milestone.when === "undated") || data.chapters.undated)
      years.push("undated");
    if (!period || !years.includes(period === "undated" ? period : period.slice(0, 4))) period = todayYear();
    const year = period === "undated" ? period : period.slice(0, 4);
    const months = [
      ...new Set(
        dates
          .filter((calendarDay) => calendarDay.startsWith(year) && calendarDay.length >= 7)
          .map((calendarDay) => calendarDay.slice(0, 7)),
      ),
    ]
      .sort()
      .reverse();
    if (period.length > 4 && !months.includes(period)) period = year;
    const periodFacts = Journey.facts(plannerState, today(), period),
      lines = Journey.prose(plannerState, period, today());
    const notes = Object.keys(plannerState.journal)
      .filter((calendarDay) => calendarDay.startsWith(period) && calendarDay <= today())
      .sort()
      .reverse();
    const energy = notes.filter((calendarDay) => plannerState.journal[calendarDay].energy);
    const low = energy.filter((calendarDay) => plannerState.journal[calendarDay].energy === "low");
    const checkDays = new Set(
      periodFacts.logs.filter((checkIn) => checkIn.small).map((checkIn) => checkIn.day),
    );
    const snapshot =
      low.length >= 3
        ? `<p class="inset">On ${low.filter((calendarDay) => checkDays.has(calendarDay)).length} of the ${low.length} days you marked low energy, you recorded a small version. ${journeyButton("Light", "Review today’s lighter options", "text wide")}</p>`
        : "";
    display(
      "Life story",
      `<div class="journeyPeriods">${selectField(
        "Year",
        "journeyYear",
        menu(
          years.map((verticalPosition) => [
            verticalPosition,
            verticalPosition === "undated" ? "Undated" : verticalPosition,
          ]),
          year,
        ),
      )}${selectField(
        "Chapter",
        "journeyMonth",
        menu(
          [
            [year, year === "undated" ? "Undated" : "Whole year"],
            ...months.map((calendarDay) => [
              calendarDay,
              formatDate(calendarDay + "-01", {
                month: "long",
              }),
            ]),
          ],
          period,
        ),
      )}</div>
            <article class="panel journeyPaper"><div class="eyebrow">${count(periodFacts.days.length, "active day")} · ${count(periodFacts.wins.length, "milestone")}</div>
            ${title(periodName(period))}${lines.length ? lines.map((checkIn) => `<p>${escapeMarkup(checkIn)}</p>`).join("") : `<p>Your check-ins and dated milestones will write this chapter. You can start with a memory of your own.</p>`}
            ${journeyButton("Memory", data.chapters[period] ? "Edit my words" : "Add my own words", "outline wide")}</article>
            ${supportingText("Written on your device from recorded dates. Edits and undo update the story. Journal entries stay separate.")}
            ${lines.length ? journeyButton("CopyStory", "Preview chapter to copy", "text wide") : ""}${snapshot}
            ${
              periodFacts.wins.length
                ? title("Milestones", 3) +
                  group(
                    periodFacts.wins
                      .slice()
                      .reverse()
                      .map((milestone) =>
                        row(
                          "Quest",
                          milestone.id,
                          milestone.name,
                          displayWhen(milestone.when) + " · " + milestone.path,
                        ),
                      )
                      .join(""),
                  )
                : ""
            }
            ${
              periodFacts.days.length
                ? `<details><summary>Days in this chapter</summary>${group(
                    periodFacts.days
                      .slice()
                      .reverse()
                      .map((calendarDay) =>
                        row("Day", calendarDay, longDate(calendarDay), "Review the saved day", "sun"),
                      )
                      .join(""),
                  )}</details>`
                : ""
            }
            ${notes.length ? `<details><summary>Reflections · ${notes.length}</summary>${notes.map((calendarDay) => journeyButton("Note", longDate(calendarDay), "text wide", calendarDay)).join("")}</details>` : ""}`,
    );
    findElement('[name="journeyYear"]').onchange = (event) => {
      period = event.target.value;
      book();
    };
    findElement('[name="journeyMonth"]').onchange = (event) => {
      period = event.target.value;
      book();
    };
  }
  function editor(type, identifier) {
    const data = currentJourney();
    const panel = (heading, body, saveAs, up) => display(heading, form("journeyForm", body, saveAs), up);
    if (type === "Profile")
      return panel(
        "Your profile",
        input("Name or nickname", "name", data.name, 60) +
          selectField(
            "Companion symbol",
            "avatar",
            optionMarkup(
              icons.map((iconName) => [iconName, iconName[0].toUpperCase() + iconName.slice(1)]),
              data.avatar,
            ),
          ) +
          input("Other roles · separate with commas", "roles", data.roles, 200) +
          supportingText("Path roles also appear on your profile.") +
          input("Equipment · tools you use", "gear", data.gear, 200) +
          input("Party · people or groups who help", "party", data.party, 200) +
          supportingText("Private on this device. Use nicknames and keep backups safe.") +
          check(
            "plain",
            "Simple language",
            data.plain,
            "Hide fantasy titles and levels. Keep paths, records and your story.",
          ),
        "Save profile",
        ["Paths"],
      );
    if (type === "Memory")
      return panel(
        periodName(period),
        note("What do you want to remember?", "text", data.chapters[period], 1600, 8) +
          supportingText("These words appear in the chapter. Clear the field to remove them."),
        "Save memory",
        ["Book"],
      );
    if (type === "NewPath" || type === "EditPath") {
      const editedPath = path(identifier);
      panel(
        editedPath ? "Edit path" : "New path",
        input("Path name", "name", editedPath?.name, 80, true) +
          input("Role · optional", "role", editedPath?.role, 60) +
          input("Skill · optional", "skill", editedPath?.skill, 60) +
          supportingText(
            "Use a skill like Writing to combine practice across paths and routines. Leave blank to use the path name.",
          ),
        "Save path",
        editedPath ? ["Tree", editedPath.id] : ["Paths"],
      );
      if (editedPath)
        findElement(".journey .inner").insertAdjacentHTML(
          "beforeend",
          journeyButton("DeletePath", "Remove path", "text wide", editedPath.id),
        );
      return;
    }
    if (type === "Record") {
      const achievement = node(identifier);
      return panel(
        "Record achievement",
        title(achievement.name, 3) +
          `<p>${escapeMarkup(achievement.challenge)}</p>` +
          field(
            "When did you do it?",
            "when",
            achievement.when === "undated" ? "" : achievement.when || today(),
            "text",
            'maxlength="10" placeholder="YYYY-MM-DD"',
            "Use YYYY, YYYY-MM or YYYY-MM-DD. Leave blank if unknown.",
          ) +
          note("What did you do? Include a result or reference.", "proof", achievement.proof, 1000, 4) +
          supportingText(
            "Use the real award name for a qualification. Avoid certificate numbers. This record is self-reported.",
          ) +
          check("confirm", "I’ve met this requirement", false),
        "Save achievement",
        ["Quest", identifier],
      );
    }
    if (type === "Bulk") {
      const owner = node(identifier);
      return panel(
        "Break into steps",
        title(owner.name, 3) +
          supportingText(
            "One step per line. You can open any step to add more levels. Each branch needs finishing before its parent.",
          ) +
          note("Steps", "lines", "", 30000, 8) +
          supportingText("Up to 100 characters per step. You can also paste a list."),
        "Add steps",
        ["Quest", identifier],
      );
    }
    const editing = type === "EditQuest",
      milestone = editing ? node(identifier) : draftTitle || {};
    const journeyPath = editing ? parent(identifier) : path(identifier),
      goal = type === "Goal" || (editing && !Journey.step(milestone));
    const options = journeyPath
      ? journeyPath.nodes.slice(0, editing ? journeyPath.nodes.indexOf(milestone) : journeyPath.nodes.length)
      : [];
    const routines = plannerState.tasks.filter(
      (routine) => !routine.archived || routine.id === milestone.link,
    );
    const choices = options.flatMap((possibleParent, index) =>
      !possibleParent.when || milestone.within === index
        ? [[String(index), index + 1 + ". " + possibleParent.name]]
        : [],
    );
    panel(
      editing ? "Edit milestone" : goal ? label("Major title", "Major outcome") : "New step",
      (journeyPath
        ? supportingText(escapeMarkup(journeyPath.name))
        : selectField(
            "Path",
            "path",
            optionMarkup(
              [
                ["", "Personal milestones"],
                ...data.paths
                  .filter((availablePath) => Journey.key(availablePath.name) !== "personal milestones")
                  .map((availablePath) => [availablePath.id, availablePath.name]),
              ],
              "",
            ),
          )) +
        input(goal ? "Major accomplishment" : "Step", "name", milestone.name, 100, true) +
        (goal
          ? input(label("Title to unlock", "Record label"), "title", milestone.title, 80, true) +
            supportingText("Use a title for something you would still be proud of years from now.")
          : "") +
        (legacy(milestone) && editing
          ? check(
              "promote",
              "Treat as a major accomplishment",
              false,
              "Select only for a significant outcome. Existing evidence will count.",
            )
          : "") +
        (goal &&
        journeyPath &&
        !editing &&
        journeyPath.nodes.some((candidateNode) => candidateNode.within == null && Journey.step(candidateNode))
          ? check(
              "wrap",
              "Include existing top-level steps",
              true,
              "Finish these branches before you record this title.",
            )
          : "") +
        (!goal && choices.length
          ? selectField(
              "Part of",
              "within",
              optionMarkup(
                [["", "Top level"], ...choices],
                milestone.within == null ? "" : String(milestone.within),
              ),
            )
          : "") +
        note(
          goal ? "What evidence will show you achieved it?" : "What counts as done? · optional",
          "challenge",
          milestone.challenge,
        ) +
        note("First step or resource · optional", "tip", milestone.tip, 240, 2) +
        field(
          "Target date · optional",
          "due",
          milestone.due || "",
          "date",
          'min="1900-01-01" max="2199-12-31"',
          "Earlier dates bring ready steps forward. Dates stay private and don’t schedule alerts.",
        ) +
        (options.length
          ? selectField(
              "Suggested first · optional",
              "after",
              optionMarkup(
                [
                  ["", "No suggestion"],
                  ...options.map((optionNode, index) => [String(index), optionNode.name]),
                ],
                milestone.after == null ? "" : String(milestone.after),
              ),
            )
          : "") +
        selectField(
          "Practice routine · optional",
          "link",
          optionMarkup(
            [
              ["", "None"],
              ...routines.map((routine) => [
                routine.id,
                routine.title + " · " + area(routine.area).name + " · " + clock(routine.time),
              ]),
            ],
            milestone.link || "",
          ),
        ) +
        field(
          "Review after this many check-ins",
          "target",
          milestone.target || 1,
          "number",
          'required min="1" max="9999"',
          "All recorded dates count. Linked steps use practice XP from the routine.",
        ) +
        (milestone.context ? note("Private context", "context", milestone.context, 280) : "") +
        (milestone.when
          ? supportingText("Edits change the existing record too. Reopen it first if the requirement is new.")
          : ""),
      goal ? "Save milestone" : "Save step",
      editing
        ? ["Quest", identifier]
        : draftTitle
          ? ["Shelf"]
          : journeyPath
            ? ["Tree", journeyPath.id]
            : ["Titles"],
    );
  }
  function preview(name, what, body, up) {
    copy = body;
    display(
      name,
      `<p>${escapeMarkup(what)}</p><label class="field">Text to copy<textarea readonly id="journeyCopy" rows="11">${escapeMarkup(body)}</textarea></label>${journeyButton("Copy", "Copy text", "primary wide")}<div role="status" id="journeyCopied"></div>`,
      up,
    );
  }
  function light() {
    const list = schedule(plannerState, today()).filter(
      (routine) => routine.mini && !closed(routine.log) && !routine.log.held,
    );
    display(
      "Lighter options",
      `<p>Choose a smaller version for today. Times and reminders stay as planned.</p>${list.length ? group(list.map((routine) => row("Practice", routine.id, routine.title, routine.mini, "leaf")).join("")) : supportingText("Add a small version in a routine’s More options.")}`,
      ["Book"],
    );
  }
  function show(type, identifier = "") {
    view = type;
    key = identifier;
    const data = currentJourney(),
      journeyFacts = facts();
    switch (type) {
      case "ImportBack":
        planDraft = review.importDraft;
        review = null;
        return importPlan(true);
      case "Paths":
        return paths();
      case "Tree":
        return path(identifier) ? tree(path(identifier)) : show("Paths");
      case "Quest":
        return node(identifier) ? quest(node(identifier)) : show("Paths");
      case "Titles":
        return titles();
      case "Shelf":
        return shelf();
      case "Book":
        return book();
      case "Light":
        return light();
      case "Prompt":
        return preview(
          "Journey prompt",
          "Paste these instructions into a chat app. Only this text is copied. You decide what to tell it.",
          'Help me design a kotsukotsu project. Ask about my outcome, evidence, and the phases, deliverables and smallest useful actions. Give everyday work kind "step". Reserve kind "title" for a rare, substantial achievement such as a degree or an entire published book. One title per major project, always at the root. Never invent achievements. Return only JSON like {"format":"kotsukotsu.journey/2","paths":[{"name":"A book","skill":"Writing","nodes":[{"kind":"title","name":"Publish a book","title":"Author of Record","challenge":"Publish a finished full-length book for readers."},{"kind":"step","name":"Manuscript","challenge":"Complete the full text.","within":0},{"kind":"step","name":"Opening chapter","challenge":"Revise chapter one.","within":1}]}]}. Up to 40 uniquely named paths (80 characters), optional skill or role (60), up to 2000 nodes each. Each needs name (100), challenge (320), kind and only for titles a title (80). Optional within is the zero-based index of an earlier parent. Nest freely. Optional tip (240), after (earlier suggestion), routine (200), target (1–9999). No IDs, evidence or results. Keep under 256 KiB.',
          ["Paths"],
        );
      case "Earlier":
        return earlier();
      case "Experience":
        return experience();
      case "Presets":
        return display(
          "Choose a path",
          supportingText(
            "Each path leads to one major outcome. Change the outline to match your own project.",
          ) +
            group(
              Library.paths
                .map((journeyPath, index) =>
                  row(
                    "Preset",
                    String(index),
                    journeyPath.name,
                    journeyPath.nodes[0].title,
                    ["book", "star", "book", "leaf", "house", "heart", "cup", "sun"][index],
                  ),
                )
                .join(""),
            ) +
            journeyButton("NewPath", "Make a custom path", "outline wide"),
          ["Paths"],
        );
      case "Preset": {
        const journeyPath = Library.paths[+identifier],
          existing = data.paths.find(
            (existingPath) => Journey.key(existingPath.name) === Journey.key(journeyPath.name),
          );
        return display(
          journeyPath.name,
          supportingText(
            escapeMarkup(
              label(
                "Final title · " + journeyPath.nodes[0].title,
                "Finish the steps and confirm the result.",
              ),
            ),
          ) +
            group(
              journeyPath.nodes
                .map(
                  (milestone, index) =>
                    `<div class="journeyRow"><div class="grow"><b>${index + 1}. ${escapeMarkup(milestone.name)}</b>${supportingText(escapeMarkup(milestone.challenge))}${milestone.within == null ? "" : supportingText("Part of " + (milestone.within + 1))}</div></div>`,
                )
                .join(""),
            ) +
            (existing
              ? journeyButton("Tree", "Open saved path", "primary wide", existing.id)
              : journeyButton("Take", "Add this path", "primary wide", identifier)),
          ["Presets"],
        );
      }
      case "Share": {
        const journeyPath = path(identifier);
        return preview(
          "Share a path",
          "Check for personal details in names, roles, skills and instructions. Results, dates, private context and routine links stay on your device. Paste into Import a plan.",
          Journey.share(journeyPath),
          ["Tree", identifier],
        );
      }
      case "Portfolio": {
        const milestone = node(identifier);
        return preview(
          "Portfolio note",
          "Only the text below goes to your clipboard. Check names and details before sharing.",
          [milestone.name, displayWhen(milestone.when), milestone.proof].join("\n"),
          ["Quest", identifier],
        );
      }
      case "CopyStory":
        return preview(
          "Copy chapter",
          "Check the text, including your personal memories. No separate journal entries are copied.",
          [periodName(period), ...Journey.prose(plannerState, period, today())].join("\n\n"),
          ["Book"],
        );
      case "Bulk":
      case "Goal":
      case "NewPath":
      case "EditPath":
      case "Profile":
      case "Record":
      case "Memory":
      case "NewQuest":
      case "EditQuest":
        return editor(type, identifier);
    }
  }
  function persistJourney(data, next, identifier = "", message = "") {
    if (!Journey.valid(data))
      return notice(
        "Check the fields, branch order and unfinished steps. Each path holds up to 2,000 items.",
      );
    const old = plannerState.journey;
    plannerState.journey = data;
    if (!persist()) {
      plannerState.journey = old;
      render();
      return findElement("#journeyForm")
        ? formError("Couldn’t save. The previous version is safe.")
        : notice("Couldn’t save your changes.");
    }
    render();
    show(next, identifier);
    if (message) notice(message);
  }
  const clone = () => JSON.parse(JSON.stringify(currentJourney()));
  const find = (data, identifier) =>
    data.paths.flatMap((journeyPath) => journeyPath.nodes).find((milestone) => milestone.id === identifier);
  function save(element) {
    const formData = new FormData(element),
      formValues = Object.fromEntries(
        [...formData].map(([fieldName, fieldValue]) => [fieldName, fieldValue.trim()]),
      );
    const data = clone(),
      journeyPath = data.paths.find((candidatePath) => candidatePath.id === key),
      milestone = find(data, key);
    switch (view) {
      case "Profile":
        Object.assign(data, {
          name: formValues.name,
          avatar: formValues.avatar,
          roles: formValues.roles,
          gear: formValues.gear,
          party: formValues.party,
          plain: !!formValues.plain,
        });
        return persistJourney(data, "Paths");
      case "Memory":
        if (formValues.text) data.chapters[period] = formValues.text;
        else delete data.chapters[period];
        return persistJourney(data, "Book");
      case "NewPath":
      case "EditPath": {
        if (!formValues.name) return formError("Name your path.");
        if (
          data.paths.some(
            (otherPath) =>
              otherPath !== journeyPath && Journey.key(otherPath.name) === Journey.key(formValues.name),
          )
        )
          return formError("You already have a path with this name.");
        const editedPath = journeyPath || {
          id: createIdentifier(),
          nodes: [],
        };
        if (!journeyPath) data.paths.push(editedPath);
        Object.assign(editedPath, {
          name: formValues.name,
          role: formValues.role,
          skill: formValues.skill,
        });
        return persistJourney(data, "Tree", editedPath.id);
      }
      case "Record":
        if (!formValues.proof || !formValues.confirm)
          return formError("Describe the result and confirm you met the requirement.");
        if (formValues.when && (!Journey.recordDate(formValues.when) || formValues.when > today()))
          return formError("Use a real year, month or date through today.");
        milestone.proof = formValues.proof;
        milestone.when = formValues.when || "undated";
        return persistJourney(data, "Quest", key);
      case "Earlier": {
        const chosen = new Set(formData.getAll("keep"));
        if (!chosen.size) return formError("Select a major achievement to keep as a title.");
        for (const reviewedPath of data.paths)
          for (const reviewedMilestone of reviewedPath.nodes)
            if (chosen.has(reviewedMilestone.id) && reviewedMilestone.when && legacy(reviewedMilestone))
              reviewedMilestone.kind = "title";
        return persistJourney(data, "Titles");
      }
      case "Bulk": {
        const owner = data.paths.find((candidatePath) => candidatePath.nodes.includes(milestone));
        if (!owner || milestone.when) return formError("Reopen this item first.");
        const lines = formValues.lines
          .split(/\r?\n/)
          .map((stepText) => stepText.trim())
          .filter(Boolean);
        if (!lines.length || lines.some((stepText) => stepText.length > 100))
          return formError("Add a step on each line, up to 100 characters each.");
        if (lines.length + owner.nodes.length > Journey.limit)
          return formError("This path has room for " + (Journey.limit - owner.nodes.length) + " more steps.");
        const within = owner.nodes.indexOf(milestone);
        for (const name of lines)
          owner.nodes.push({
            kind: "step",
            name,
            challenge: name,
            id: createIdentifier(),
            within,
          });
        return persistJourney(data, "Quest", key);
      }
      case "Goal":
      case "NewQuest":
      case "EditQuest": {
        const isGoal = view === "Goal" || (milestone && !Journey.step(milestone));
        if (!formValues.name || (isGoal && (!formValues.title || !formValues.challenge)))
          return formError("Enter the accomplishment, title and evidence needed.");
        let owner = milestone
          ? data.paths.find((candidatePath) => candidatePath.nodes.includes(milestone))
          : journeyPath ||
            data.paths.find((candidate) =>
              formValues.path
                ? candidate.id === formValues.path
                : Journey.key(candidate.name) === "personal milestones",
            );
        if (!owner) {
          owner = {
            id: createIdentifier(),
            name: "Personal milestones",
            role: "",
            nodes: [],
          };
          data.paths.push(owner);
        }
        const editedMilestone = milestone || {
          id: createIdentifier(),
        };
        if (!milestone && owner.nodes.length >= Journey.limit)
          return formError("This path is full. Start another path.");
        const kind = isGoal
          ? milestone && legacy(milestone) && !formValues.promote
            ? "legacy"
            : "title"
          : "step";
        Object.assign(editedMilestone, {
          name: formValues.name,
          kind,
          title: formValues.title || "",
          challenge: formValues.challenge || formValues.name,
          due: formValues.due,
          tip: formValues.tip,
          after: formValues.after ? +formValues.after : null,
          within: formValues.within ? +formValues.within : null,
          link: formValues.link,
          target: +formValues.target,
          context: formValues.context || "",
        });
        if (!milestone && formValues.wrap) {
          if (editedMilestone.after != null)
            return formError("Clear the suggested first step when grouping existing branches.");
          for (const outlineRow of owner.nodes) {
            if (outlineRow.after != null) outlineRow.after++;
            if (outlineRow.within != null) outlineRow.within++;
            else if (Journey.step(outlineRow)) outlineRow.within = 0;
          }
          owner.nodes.unshift(editedMilestone);
        } else if (!milestone) owner.nodes.push(editedMilestone);
        draftTitle = null;
        return persistJourney(data, "Quest", editedMilestone.id);
      }
    }
  }
  function reviewFile(paths, importDraft) {
    review = {
      paths,
      importDraft,
    };
    const names = new Set(currentJourney().paths.map((journeyPath) => Journey.key(journeyPath.name)));
    const records = paths.flatMap((journeyPath, index) =>
      names.has(Journey.key(journeyPath.name))
        ? []
        : journeyPath.nodes.flatMap((milestone, milestoneIndex) =>
            milestone.proposal &&
            (milestone.proposal.date === "undated" || milestone.proposal.date <= today())
              ? [
                  {
                    milestone,
                    index,
                    milestoneIndex,
                  },
                ]
              : [],
          ),
    );
    const proposals = records.length
      ? `<section class="panel journeyBox"><h3>Past achievements</h3>
            <p>Check dates and evidence. Untick anything uncertain. These stay open unless you confirm the list.</p>
            ${records
              .map(
                ({ milestone, index, milestoneIndex }) =>
                  `<label class="journeyPick"><input type="checkbox" data-path="${index}" name="achievement" value="${milestoneIndex}" checked><span>${escapeMarkup(milestone.name)}${supportingText(escapeMarkup(displayWhen(milestone.proposal.date) + " · " + milestone.proposal.evidence))}</span></label>`,
              )
              .join("")}
            ${check("attest", "I confirm the selected achievements", false, "Only confirm records you know are accurate.")}</section>`
      : "";
    const rows = paths
      .map((journeyPath, index) => {
        const known = names.has(Journey.key(journeyPath.name));
        return `<section class="panel journeyBox">
                <label class="journeyPick"><input name="pathChoice" type="checkbox" value="${index}" ${known ? "disabled" : journeyPath.optional ? "" : "checked"}><span>${escapeMarkup(journeyPath.name)}${supportingText(known ? "Already saved" : (journeyPath.optional ? "Optional · " : "") + count(journeyPath.nodes.length, "milestone"))}</span></label>
                <details><summary>Review entries</summary>${journeyPath.nodes.map((milestone) => `<p><b>${escapeMarkup(milestone.name)}</b>${currentJourney().plain || !milestone.title ? "" : supportingText(escapeMarkup(milestone.title))}${milestone.within == null ? "" : supportingText(escapeMarkup("Part of " + journeyPath.nodes[milestone.within].name))}${supportingText(escapeMarkup(milestone.challenge))}${milestone.tip ? supportingText(escapeMarkup(milestone.tip)) : ""}${milestone.context ? supportingText(escapeMarkup(milestone.context)) : ""}${milestone.routine ? supportingText(escapeMarkup((Journey.matchRoutine(milestone, plannerState.tasks) ? "Link practice · " : "No unique match · ") + milestone.routine)) : ""}</p>`).join("")}</details>
                </section>`;
      })
      .join("");
    view = "ImportReview";
    key = "";
    review.link = paths.some((journeyPath) =>
      journeyPath.nodes.some((milestone) => Journey.matchRoutine(milestone, plannerState.tasks)),
    );
    display(
      "Review journey",
      `<p>Only the paths you select will be added. Existing routines can count towards practice if their names match. You can edit these links later.</p>${records.length ? "<p>Review past achievements below the paths. Without your confirmation, they stay open.</p>" : ""}${untouched() ? check("clearStarters", "Remove unused examples", true, "Only untouched starter routines will go.") : ""}${review.link ? check("linkPractice", "Use matching routines", true, "See Review entries to check the links.") : ""}${rows}${proposals}${journeyButton("Accept", "Add selected paths", "primary wide")}<p id="journeyError" role="alert"></p>`,
      ["ImportBack"],
    );
    const update = (event) => {
      if (findElement('[name="linkPractice"]')) review.link = findElement('[name="linkPractice"]').checked;
      const attest = findElement('[name="attest"]');
      if (attest && event && ["pathChoice", "achievement"].includes(event.target.name))
        attest.checked = false;
      for (const element of document.querySelectorAll('[name="achievement"]')) {
        element.disabled = !findElement('[name="pathChoice"][value="' + element.dataset.path + '"]').checked;
        element.parentElement.hidden = element.disabled;
      }
      const selectionCount = document.querySelectorAll('[name="pathChoice"]:checked').length;
      const wins = attest?.checked
        ? document.querySelectorAll('[name="achievement"]:checked:not(:disabled)').length
        : 0;
      const acceptButton = findElement('[data-action="journey:Accept"]');
      acceptButton.disabled = !selectionCount;
      acceptButton.textContent = selectionCount
        ? "Add " + count(selectionCount, "path") + (wins ? " · " + count(wins, "achievement") : " · all open")
        : "No new paths selected";
    };
    findElement(".journey").onchange = update;
    update();
  }
  function accept() {
    if (!review) return;
    try {
      if (review.importDraft.existing !== savedText || review.importDraft.day !== today())
        throw Error("Your plan or the date changed. Go back and preview again.");
      const before = plannerState;
      const paths = [...document.querySelectorAll('[name="pathChoice"]:checked')].map(
        (element) => review.paths[+element.value],
      );
      const data = Journey.merge(
        plannerState.journey,
        paths,
        createIdentifier,
        review.link ? plannerState.tasks : [],
      );
      if (findElement('[name="attest"]')?.checked) {
        for (const element of document.querySelectorAll('[name="achievement"]:checked:not(:disabled)')) {
          const journeyPath = review.paths[+element.dataset.path],
            source = journeyPath.nodes[+element.value].proposal;
          if (source.date !== "undated" && source.date > today()) throw Error("Check the date again.");
          const saved = data.paths.find(
            (existingPath) => Journey.key(existingPath.name) === Journey.key(journeyPath.name),
          );
          if (!saved || plannerState.journey?.paths.includes(saved))
            throw Error("Review changed paths again.");
          Object.assign(saved.nodes[+element.value], {
            when: source.date,
            proof: source.evidence,
          });
        }
      }
      const clear = untouched() && findElement('[name="clearStarters"]')?.checked;
      plannerState = {
        ...plannerState,
        journey: data,
        guided: true,
        tasks: clear ? [] : plannerState.tasks,
        versions: clear ? {} : plannerState.versions,
        settings: {
          ...plannerState.settings,
          hideJourney: false,
        },
      };
      delete plannerState.newInstall;
      if (!persist()) {
        plannerState = before;
        throw Error("Couldn’t save. Try again.");
      }
      const after = savedText;
      review = null;
      go("progress");
      notice("Added " + count(paths.length, "path") + " to Journey", () => {
        if (savedText !== after) return notice("Your plan changed. Use Edit path to remove a path.");
        plannerState = before;
        go("progress");
        if (commit("Import undone") && !plannerState.guided && !plannerState.focus) guide();
      });
    } catch (error) {
      findElement("#journeyError").textContent = error.message;
    }
  }
  async function handleAction(action, identifier, confirmed) {
    if (
      !confirmed &&
      ["Back", "DeletePath"].includes(action) &&
      protectDraft(() => handleAction(action, identifier, true))
    )
      return;
    try {
      if (action === "Back") return back();
      if (action === "Accept") return accept();
      if (action === "Import") return importPlan();
      if (action === "Copy") {
        try {
          if (native) native.copyInstructions(copy);
          else await navigator.clipboard.writeText(copy);
          findElement("#journeyCopied").textContent = "Copied";
        } catch {
          findElement("#journeyCopy")?.select();
          if (findElement("#journeyCopied"))
            findElement("#journeyCopied").textContent = "Use Copy on the selected text.";
        }
        return;
      }
      if (action === "Day") return go("today", identifier);
      if (action === "Note") return journal(identifier);
      if (action === "Practice") {
        go("today");
        return detail(identifier + "@" + today());
      }
      if (action === "Idea") {
        draftTitle = bank[+identifier];
        return show("Goal");
      }
      if (action === "NewQuest" || action === "Goal") draftTitle = null;
      if (action === "Done") {
        const data = clone(),
          milestone = find(data, identifier),
          journeyPath = data.paths.find((record) => record.nodes.includes(milestone));
        if (!milestone || milestone.when || !Journey.step(milestone)) return;
        const outlineRow = Journey.outline(journeyPath).rows[journeyPath.nodes.indexOf(milestone)];
        if (outlineRow.done !== outlineRow.total) return notice("Finish the smaller steps first.");
        milestone.when = today();
        milestone.proof = milestone.challenge;
        const up = journeyPath.nodes[milestone.within];
        return persistJourney(
          data,
          up ? "Quest" : "Tree",
          up?.id || journeyPath.id,
          !outlineRow.total && !milestone.link && !data.plain ? "Step complete · +10 XP" : "Step complete",
        );
      }
      if (action === "Take") {
        const data = Journey.merge(currentJourney(), [Library.paths[+identifier]], createIdentifier);
        return persistJourney(data, "Tree", data.paths.at(-1).id);
      }
      if (action === "Equip") {
        const data = clone();
        if (!Journey.earned(facts()).some((candidate) => candidate.id === identifier)) return show("Titles");
        data.equipped = data.equipped === identifier ? "" : identifier;
        return persistJourney(data, "Paths");
      }
      if (["DeletePath", "Reopen", "Remove"].includes(action)) {
        const deleting = action === "DeletePath",
          again = action === "Reopen";
        const notificationText = deleting
          ? "This removes this path and all its milestones, evidence and titles. Your routines stay."
          : again
            ? "This removes the completion date and evidence from the record and updates your story."
            : "This item and its record will be removed. Its steps move up one level. Your routines stay.";
        return display(
          deleting ? "Remove path?" : again ? "Reopen milestone?" : "Remove milestone?",
          `<p>${notificationText}</p>${journeyButton("Do" + action, again ? "Reopen" : "Remove", "outline wide", identifier)}`,
          [deleting ? "Tree" : "Quest", identifier, "Cancel"],
        );
      }
      if (["DoDeletePath", "DoReopen", "DoRemove"].includes(action)) {
        const data = clone(),
          journeyPath = data.paths.find(
            (candidatePath) =>
              candidatePath.id === identifier ||
              candidatePath.nodes.some((milestone) => milestone.id === identifier),
          );
        if (action === "DoDeletePath")
          data.paths = data.paths.filter((candidatePath) => candidatePath !== journeyPath);
        else if (action === "DoReopen") {
          const milestone = find(data, identifier);
          delete milestone.when;
          delete milestone.proof;
        } else
          journeyPath.nodes = Journey.removeNode(
            journeyPath,
            journeyPath.nodes.findIndex((milestone) => milestone.id === identifier),
          );
        if (
          !data.paths.some((candidatePath) =>
            candidatePath.nodes.some((milestone) => milestone.when && milestone.id === data.equipped),
          )
        )
          data.equipped = "";
        return persistJourney(data, action === "DoDeletePath" ? "Paths" : "Tree", journeyPath.id);
      }
      return show(action, identifier);
    } catch (error) {
      notice(error.message);
    }
  }
  function load(sourceText, importDraft) {
    if (!/"format"\s*:\s*"kotsukotsu\.journey\/[12]"/.test(sourceText)) return false;
    const first = sourceText.indexOf("{"),
      last = sourceText.lastIndexOf("}");
    const paths = Journey.parse(sourceText.slice(first, last + 1));
    importDraft.raw = sourceText;
    importDraft.plan = null;
    importDraft.day = today();
    importDraft.existing = savedText;
    reviewFile(paths, importDraft);
    return true;
  }
  return {
    entry,
    handleAction,
    save,
    load,
    back,
    light,
  };
})();
