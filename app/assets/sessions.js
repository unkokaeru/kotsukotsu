"use strict";

function saveHeld(focusSession) {
  const log = (plannerState.logs[focusSession.key] ??= {});
  log.held = {
    duration: focusSession.duration,
    left: Math.min(focusSession.duration, remaining(focusSession)),
  };
  if (plannerState.focus?.key === focusSession.key) plannerState.focus = null;
}
function holdTask(taskKey) {
  const routine = get(taskKey);
  if (!routine || closed(routine.log) || routine.log.held) return;
  const duration = routine.minutes * 60000;
  saveHeld(
    plannerState.focus?.key === taskKey
      ? plannerState.focus
      : {
          key: taskKey,
          duration,
          left: duration,
          end: 0,
        },
  );
  go("today");
  commit("Paused. Find it under Set aside.");
}
function heldList() {
  const held = Object.entries(plannerState.logs)
    .filter(([, checkIn]) => checkIn.held)
    .map(([taskKey]) => get(taskKey))
    .filter(Boolean);
  if (!held.length) return "";
  return `<section class="held"><h3 class="section">Set aside · ${held.length}</h3><div class="list">${held
    .map((routine) => {
      const focusSession = routine.log.held;
      const time = plannerState.settings.hideTimer
        ? "Paused"
        : focusSession.left
          ? Math.ceil(focusSession.left / 60000) + " min left"
          : "Review session";
      return `<div class="heldRow">${actionButton("detail", `<div class="grow"><b>${escapeMarkup(routine.title)}</b>${supportingText((routine.date === today() ? "" : formatDate(routine.date) + " · ") + time)}</div>`, "itemMain", routine.key)}${actionButton("start", focusSession.left ? "Resume" : "Review", "soft", routine.key, "Resume " + routine.title)}</div>`;
    })
    .join("")}</div></section>`;
}
function finishReview() {
  const focusSession = plannerState.focus,
    routine = get(focusSession?.key);
  if (!routine) return;
  const left = Math.min(remaining(focusSession), focusSession.duration);
  const small = routine.mini
    ? actionButton("tiny", "I did the small version", "soft wide", routine.key) +
      supportingText(escapeMarkup(routine.mini))
    : "";
  const steps = routine.steps.length
    ? supportingText((routine.log.steps || []).length + " of " + routine.steps.length + " steps checked")
    : "";
  modalView(
    "outcome",
    left ? "Finish session" : "Time’s up",
    `<div class="outcome">
        <div class="feature">${badge(area(routine.area).icon)}<div class="grow"><h3>${escapeMarkup(routine.title)}</h3>${steps}</div></div>
        <h2>Did you finish?</h2>
        <p>${left ? "The timer is paused. " : ""}Your checked steps are saved.</p>
        ${actionButton("completeSession", "Yes, mark it done", "primary wide", routine.key)}${small}
        ${actionButton("stop", "Not yet · leave it open", "outline wide")}
        ${left ? actionButton("holdTask", "Pause & set aside", "soft wide", routine.key) + actionButton("continueSession", "Keep going", "text wide") : actionButton("extend", "Keep going for 5 min", "soft wide")}
        </div>`,
  );
  if (focusSession.end && left) {
    focusSession.end = 0;
    focusSession.left = left;
    if (!commit()) closeView();
  }
}
function switchToTask(taskKey, { force = false, short = false } = {}) {
  const routine = get(taskKey);
  if (!routine || closed(routine.log) || routine.date > today()) return;
  if (plannerState.focus?.key === taskKey) return showFocus();
  if (plannerState.focus && !force)
    return ask(
      "Switch focus?",
      "Your current task will wait under Set aside with its timer and steps saved.",
      short ? "switchShort" : "switch",
      taskKey,
      "Pause & switch",
    );
  if (plannerState.focus) saveHeld(plannerState.focus);
  const saved = routine.log.held,
    duration = saved?.duration || (short ? 2 : routine.minutes) * 60000;
  if (saved) delete routine.log.held;
  plannerState.focus = {
    key: taskKey,
    duration,
    end: Date.now() + (saved?.left ?? duration),
    left: 0,
  };
  if (commit()) showFocus();
}
