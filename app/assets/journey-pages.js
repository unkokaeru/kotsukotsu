"use strict";
function createJourneyPages({
  currentJourney,
  facts,
  titleOf,
  journeyButton,
  count,
  label,
  group,
  display,
  displayWhen,
  legacy,
  row,
  parent,
  bank,
}) {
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
      experienceSummary = Journey.experience(plannerState, journeyFacts, today());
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
                ${!data.plain && (goal || experienceSummary.paths.get(journeyPath.id)) ? `<small class="journeyTrail">${escapeMarkup([goal?.title, experienceSummary.paths.get(journeyPath.id) ? experienceSummary.paths.get(journeyPath.id) + " XP" : ""].filter(Boolean).join(" · "))}</small>` : ""}</div>${icon("right", 18)}`,
          "panel journeyPath",
          journeyPath.id,
        );
      })
      .join("");
    display(
      "Journey",
      profile(journeyFacts) +
        (data.plain ? "" : experienceCard(experienceSummary)) +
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
        (data.plain && experienceSummary.areas.size
          ? group(
              plannerState.areas
                .filter((lifeArea) => experienceSummary.areas.has(lifeArea.id))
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
  return { entry, paths, tree, quest, titles, earlier, shelf, light, experience };
}
