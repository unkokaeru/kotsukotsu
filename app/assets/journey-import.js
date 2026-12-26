"use strict";
function createJourneyImport({ navigation, currentJourney, displayWhen, count, display, journeyButton }) {
  function reviewFile(paths, importDraft) {
    navigation.review = {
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
    navigation.view = "ImportReview";
    navigation.identifier = "";
    navigation.review.link = paths.some((journeyPath) =>
      journeyPath.nodes.some((milestone) => Journey.matchRoutine(milestone, plannerState.tasks)),
    );
    display(
      "Review journey",
      `<p>Only the paths you select will be added. Existing routines can count towards practice if their names match. You can edit these links later.</p>${records.length ? "<p>Review past achievements below the paths. Without your confirmation, they stay open.</p>" : ""}${untouched() ? check("clearStarters", "Remove unused examples", true, "Only untouched starter routines will go.") : ""}${navigation.review.link ? check("linkPractice", "Use matching routines", true, "See Review entries to check the links.") : ""}${rows}${proposals}${journeyButton("Accept", "Add selected paths", "primary wide")}<p id="journeyError" role="alert"></p>`,
      ["ImportBack"],
    );
    const update = (event) => {
      if (findElement('[name="linkPractice"]'))
        navigation.review.link = findElement('[name="linkPractice"]').checked;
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
    if (!navigation.review) return;
    try {
      if (
        navigation.review.importDraft.existing !== savedText ||
        navigation.review.importDraft.day !== today()
      )
        throw Error("Your plan or the date changed. Go back and preview again.");
      const before = plannerState;
      const paths = [...document.querySelectorAll('[name="pathChoice"]:checked')].map(
        (element) => navigation.review.paths[+element.value],
      );
      const data = Journey.merge(
        plannerState.journey,
        paths,
        createIdentifier,
        navigation.review.link ? plannerState.tasks : [],
      );
      if (findElement('[name="attest"]')?.checked) {
        for (const element of document.querySelectorAll('[name="achievement"]:checked:not(:disabled)')) {
          const journeyPath = navigation.review.paths[+element.dataset.path],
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
      navigation.review = null;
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
  return { accept, load };
}
