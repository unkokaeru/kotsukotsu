"use strict";

let planDraft = null;
const planCount = (quantity, word = "routine") => quantity + " " + word + (quantity === 1 ? "" : "s");
function importPlan(back = false) {
  if (!back)
    planDraft = {
      origin: modal,
      raw: "",
      plan: null,
    };
  modalView(
    "bring",
    "Import a plan",
    `<div class="bringIntro">
        ${title("Routines or a journey")}
        <p>Choose a file or paste a plan, skill tree or title collection. Review it before adding anything.</p>
        ${actionButton("planFile", icon("plus", 18) + "Choose JSON file", "primary wide")}
        <form id="planTextForm" autocomplete="off">
        <label class="field">Or paste here<textarea id="planRaw" name="raw" spellcheck="false" autocapitalize="off" maxlength="262144" rows="3" placeholder="Paste your chat reply or JSON here">${escapeMarkup(planDraft.raw)}</textarea></label>
        <p role="alert" class="error" hidden></p>
        <button type="submit" class="soft wide">Preview plan</button></form>
        <section class="panel prompt"><h3>Ask a chat app to make a plan</h3>
        <p>Copy these instructions into any chat app. Tell it what your week looks like, then bring its reply back here.</p>
        ${actionButton("copyPrompt", "Copy prompt", "outline wide")}
        ${supportingText("Only the instructions are copied. Your routines and notes stay here.")}
        <details id="showPrompt"><summary>Read the prompt</summary><textarea id="planPrompt" rows="9" readonly aria-label="Plan prompt">${escapeMarkup(PlanTransfer.prompt())}</textarea></details></section>
        ${supportingText("For a full backup with your history, use Restore in Settings.")}</div>`,
    "setup",
  );
  if (planDraft.raw) findElement("#planTextForm").dataset.dirty = "1";
}
function leavePlan() {
  const origin = planDraft?.origin;
  planDraft = null;
  if (origin === "guide") return guide();
  if (origin === "settings") return settings();
  if (origin === "journey") return JourneyView.handleAction("Paths");
  closeView();
}
document.addEventListener(
  "toggle",
  (event) => {
    if (event.target.id === "showPrompt" && event.target.open)
      findElement("#planPrompt").value = PlanTransfer.prompt();
  },
  true,
);
async function copyPlanPrompt() {
  const prompt = PlanTransfer.prompt();
  findElement("#planPrompt").value = prompt;
  try {
    if (native) native.copyInstructions(prompt);
    else await navigator.clipboard.writeText(prompt);
    notice("Prompt copied");
  } catch {
    findElement("#showPrompt").open = true;
    findElement("#planPrompt").focus();
    findElement("#planPrompt").select();
    notice("Use Copy on the selected instructions.");
  }
}
function pickPlan() {
  if (native) return native.pickPlan();
  const element = document.createElement("input");
  element.type = "file";
  element.accept = ".json,.txt,application/json,text/plain";
  element.onchange = async () => {
    const file = element.files[0];
    if (!file) return;
    if (file.size > 262144) return formError("Choose a plan smaller than 256 KB.");
    try {
      readPlan(await file.text());
    } catch {
      formError("Couldn’t read this file. Try pasting its contents.");
    }
  };
  element.click();
}
async function unpackPlanCode(code) {
  const binary = atob(code.slice(3).replace(/[\s]/g, "").replace(/-/g, "+").replace(/_/g, "/"));
  const compressed = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  const reader = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();
  let decodedBytes = 0;
  const pieces = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    decodedBytes += value.length;
    if (decodedBytes > 262144) {
      await reader.cancel();
      throw Error();
    }
    pieces.push(value);
  }
  return new Blob(pieces).text();
}
async function readPlan(input) {
  if (!planDraft || modal !== "bring" || deferred) return;
  const current = planDraft;
  let sourceText = input;
  if (typeof input === "string" && input.length <= 262144 && /^[KJ]1\./.test(input.trim())) {
    try {
      sourceText = await unpackPlanCode(input.trim());
    } catch {
      if (planDraft === current && modal === "bring")
        formError("That code looks incomplete. Copy the whole code or choose the JSON file.");
      return;
    }
  }
  if (current !== planDraft || modal !== "bring" || deferred) return;
  try {
    if (JourneyView.load(sourceText, current)) return;
  } catch (error) {
    return formError(error.message);
  }
  if (current.plan && current.raw === sourceText && current.existing === savedText && current.day === today())
    return reviewPlan();
  try {
    current.plan = PlanTransfer.parse(sourceText);
  } catch (error) {
    return formError(error.message);
  }
  current.raw = sourceText;
  current.remove = untouched();
  current.existing = savedText;
  current.day = today();
  current.rows = PlanTransfer.analyse(current.plan, plannerState, current.remove);
  current.selectedRows = new Set(
    current.rows.flatMap((row, index) =>
      row.disabled || row.renewAfter || row.source === "optional" ? [] : [index],
    ),
  );
  return reviewPlan();
}
window.readPlan = readPlan;
window.receivePlanFile = (sourceText) => {
  if (unreadable) return notice("Restore your saved plan before adding routines.");
  if (modal === "bring" && planDraft) return readPlan(sourceText);
  const resume = () => {
    importPlan();
    readPlan(sourceText);
  };
  if (!protectDraft(resume, false, modal === "reviewPlan")) resume();
};
function planWhen(routine) {
  const repeat =
    routine.repeat === "once"
      ? longDate(routine.start) + " " + routine.start.slice(0, 4)
      : repeatDescription(routine);
  const full = (reviewData) =>
    formatDate(reviewData, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  const limits = [
    routine.repeat !== "once" && routine.start > today() ? "From " + full(routine.start) : "",
    routine.until ? "Until " + full(routine.until) : "",
  ].filter(Boolean);
  return [repeat + " · " + clock(routine.time) + " · " + routine.minutes + " min", ...limits].join("\n");
}
function reviewPlan() {
  const { plan, rows, selectedRows } = planDraft;
  let groups = new Map();
  for (const [index, importRow] of rows.entries()) {
    const areaKey = PlanTransfer.key(importRow.area);
    if (!groups.has(areaKey))
      groups.set(areaKey, {
        name: importRow.area,
        rows: [],
      });
    groups.get(areaKey).rows.push({
      importRow,
      index,
    });
  }
  const source = {
    fixed: "Fixed",
    suggested: "Suggested",
    optional: "Optional",
  };
  const row = ({ importRow, index }) => {
    const routine = importRow.value;
    const why = importRow.past
      ? "No upcoming dates"
      : importRow.matchPaused
        ? "Paused in your plan"
        : importRow.duplicate
          ? "Already included"
          : importRow.renewAfter
            ? "Continue after " +
              formatDate(importRow.renewAfter, {
                day: "numeric",
                month: "short",
                year: "numeric",
              }) +
              " · " +
              source[importRow.source]
            : source[importRow.source];
    const more = [
      routine.cue,
      ...routine.steps.map((step, stepIndex) => stepIndex + 1 + ". " + step),
      routine.mini ? "Small version · " + routine.mini : "",
    ].filter(Boolean);
    return `<section class="importRow">
            <label><input type="checkbox" name="item" value="${index}" ${selectedRows.has(index) ? "checked" : ""} ${importRow.disabled ? "disabled" : ""}>
            <span class="grow"><b>${escapeMarkup(routine.title)}</b>${supportingText(escapeMarkup(planWhen(routine)))}${supportingText(escapeMarkup(why))}
            <span class="clash" id="hit${index}"></span></span></label>
            ${more.length ? `<details><summary>Details</summary><p>${more.map(escapeMarkup).join("<br>")}</p></details>` : ""}</section>`;
  };
  const aside = plan.notes.length
    ? `<details open class="planNotes"><summary>Review notes · shown here only</summary>${plan.notes.map((routine) => `<p>${escapeMarkup(routine)}</p>`).join("")}</details>`
    : "";
  modalView(
    "reviewPlan",
    "Review plan",
    `${title(plan.name)}
        <p>${planCount(rows.length)} across ${planCount(groups.size, "area")}. Times use your phone’s clock. New reminders start off.</p>
        <p>Import adds routines. It skips matching schedules, even if the steps changed. A new time adds another routine.</p>
        ${aside}
        ${untouched() ? check("removeExamples", "Remove unused examples", planDraft.remove, "Only the untouched starter routines will go.") : ""}
        <div class="actions">${actionButton("planAll", "Select all", "soft")}${actionButton("planNone", "Clear selection", "soft")}</div>
        <div id="planRows">${[...groups.values()].map((groupEntry) => `<h3 class="section">${escapeMarkup(groupEntry.name)}</h3><div class="panel">${groupEntry.rows.map(row).join("")}</div>`).join("")}</div>
        <div class="planFooter"><div id="planStatus" class="supportingText" role="status"></div>
        <div class="actions">${actionButton("planBack", "Back", "text")}${actionButton("planAdd", "Add selected", "primary")}</div></div>`,
    "setup",
  );
  updateReview();
}
function updateReview() {
  const reviewData = planDraft;
  const examples = findElement('[name="removeExamples"]');
  if (examples && reviewData.remove !== examples.checked) {
    reviewData.remove = examples.checked;
    reviewData.rows = PlanTransfer.analyse(reviewData.plan, plannerState, reviewData.remove);
    for (const [index, importRow] of reviewData.rows.entries())
      if (importRow.disabled) reviewData.selectedRows.delete(index);
    return reviewPlan();
  }
  reviewData.selectedRows = new Set(
    [...document.querySelectorAll("#planRows input:checked:not(:disabled)")].map(
      (checkbox) => +checkbox.value,
    ),
  );
  const hits = PlanTransfer.clashes(
    reviewData.rows,
    plannerState,
    reviewData.selectedRows,
    reviewData.remove,
  );
  reviewData.rows.forEach(
    (importRow, index) =>
      (findElement("#hit" + index).textContent = hits.has(index) ? "Overlaps " + hits.get(index) : ""),
  );
  const selectedCount = reviewData.selectedRows.size;
  findElement("#planStatus").textContent = hits.size
    ? "Check the overlaps marked below each routine."
    : selectedCount
      ? "Your existing reflections and history won’t change."
      : "Select routines to add. Existing matches are skipped.";
  const button = findElement('[data-action="planAdd"]');
  button.disabled = !selectedCount;
  button.textContent = selectedCount ? "Add " + planCount(selectedCount) : "Add selected";
}
function addPlan() {
  const reviewData = planDraft;
  if (!reviewData || !reviewData.selectedRows.size) return;
  if (reviewData.existing !== savedText || reviewData.day !== today()) {
    importPlan(true);
    return formError("Your plan or date changed. Preview again before adding.");
  }
  let result;
  try {
    result = PlanTransfer.merge(
      plannerState,
      reviewData.plan,
      reviewData.selectedRows,
      reviewData.remove,
      createIdentifier,
    );
  } catch (error) {
    return notice(error.message);
  }
  const before = plannerState;
  plannerState = result.next;
  if (!persist()) {
    render();
    return notice("Couldn’t save. Your original plan is unchanged.");
  }
  planDraft = null;
  go("today");
  const after = savedText;
  notice("Added " + planCount(result.count), () => {
    if (savedText !== after) return showImports();
    plannerState = before;
    go("today");
    if (commit("Import undone") && !plannerState.guided && !plannerState.focus) guide();
  });
}
function showImports() {
  const batches = new Map();
  for (const routine of plannerState.tasks)
    if (routine.importBatch) batches.set(routine.importBatch, routine);
  const entries = [...batches.values()]
    .reverse()
    .map((routine) => {
      const importRow = PlanTransfer.removal(plannerState, routine.importBatch);
      return `<section class="panel prompt"><h3>${escapeMarkup(routine.importName)}</h3>
            ${supportingText(escapeMarkup(routine.importedOn) + " · " + planCount(importRow.count + importRow.kept))}
            ${importRow.kept ? `<p>${planCount(importRow.kept)} with changes, activity or a timer will stay.</p>` : ""}
            ${importRow.count ? actionButton("planRemove", "Remove " + planCount(importRow.count), "outline wide", routine.importBatch) : supportingText("All routines are in use.")}</section>`;
    })
    .join("");
  modalView(
    "imports",
    "Previous imports",
    `<div class="bringIntro"><p>You can remove unused routines from an import. Routines you’ve edited or logged will stay, along with any routine in focus.</p>${entries || supportingText("No imports yet.")}</div>`,
  );
}
function removePlan(batch, confirmed) {
  const { next, count, kept } = PlanTransfer.removal(plannerState, batch);
  if (!count) return showImports();
  if (!confirmed)
    return ask(
      "Remove " + planCount(count) + "?",
      "This also removes any empty areas created with this plan. " +
        (kept ? planCount(kept) + " will stay. " : "") +
        "Your history won’t change.",
      "planRemoveConfirmed",
      batch,
      "Remove",
    );
  plannerState = next;
  go("today");
  commit("Unused routines removed");
}
document.addEventListener("change", (event) => {
  if (modal === "reviewPlan" && event.target.matches('#planRows input,[name="removeExamples"]'))
    updateReview();
});
document.addEventListener("submit", (event) => {
  if (event.target.id !== "planTextForm") return;
  event.preventDefault();
  readPlan(findElement("#planRaw").value);
});
