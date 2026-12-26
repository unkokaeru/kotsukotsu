"use strict";

const dayPaces = {
  auto: ["Follow energy", "Use your usual layout. When you log low energy, bring small versions forward."],
  rest: ["Recovery", "One item at a time. Put the small version first and keep fixed commitments in view."],
  light: ["Light", "Show the list with the smaller versions of flexible tasks."],
  normal: ["Usual", "Use the usual steps and layout, regardless of today’s energy entry."],
  focus: ["Focus", "Show one full routine at a time with its next step."],
};
const pace = () => (plannerState.pace?.date === today() ? plannerState.pace.mode : "auto");
const oneAtATime = () => plannerState.settings.single || ["rest", "focus"].includes(pace());
function lightToday(routine, mode = pace()) {
  if (routine?.planSource === "fixed") return false;
  return (
    mode === "rest" ||
    mode === "light" ||
    (mode === "auto" && plannerState.journal[today()]?.energy === "low")
  );
}
function choosePace() {
  const current = pace(),
    calendarDay = today();
  const body = Object.entries(dayPaces)
    .map(
      ([taskKey, [label, info]]) =>
        `<label class="paceChoice"><input type="radio" name="pace" value="${taskKey}" ${current === taskKey ? "checked" : ""}><span>${label}${supportingText(info)}</span></label>`,
    )
    .join("");
  modalView(
    "pace",
    "Shape today",
    form(
      "paceForm",
      `<p>Choose what you want to see until midnight. Your times, alerts and check-ins stay as they are.</p>${body}<div id="pacePreview" aria-live="polite"></div>`,
      "Use for today",
    ),
    "setup",
  );
  function preview() {
    const mode = findElement('input[name="pace"]:checked').value;
    const open = schedule(plannerState, calendarDay).filter(
      (routine) => !closed(routine.log) && !routine.log.held,
    );
    const next = choose(open, plannerState.focus, calendarDay);
    const fixed = open.filter((routine) => routine.planSource === "fixed").length;
    const small = open.filter((routine) => lightToday(routine, mode) && routine.mini).length;
    findElement("#pacePreview").innerHTML =
      `<section class="panel journeyBox"><h3>Preview</h3>${supportingText(open.length + " open · " + fixed + " fixed · " + small + " smaller options")}${next ? `<p><b>${escapeMarkup(next.title)}</b>${supportingText(escapeMarkup(lightToday(next, mode) && next.mini ? next.mini : next.steps.find((unused, index) => !next.log.steps?.includes(index)) || next.cue || clock(next.time)))}</p>` : ""}</section>`;
  }
  findElement("#paceForm").onchange = preview;
  findElement("#paceForm").dataset.day = calendarDay;
  preview();
}
function savePace(form) {
  if (form.dataset.day !== today()) return choosePace();
  const mode = form.elements.pace.value;
  if (mode === "auto") delete plannerState.pace;
  else
    plannerState.pace = {
      date: today(),
      mode,
    };
  if (!persist()) return formError("Couldn’t save this choice. Try again.");
  go("today");
}
function fixedToday(items, chosen) {
  const fixed = items.filter(
    (routine) =>
      routine !== chosen && routine.planSource === "fixed" && !closed(routine.log) && !routine.log.held,
  );
  return fixed.length
    ? `<h3 class="section">Fixed today</h3><div class="list">${fixed.map(itemRow).join("")}</div>`
    : "";
}
