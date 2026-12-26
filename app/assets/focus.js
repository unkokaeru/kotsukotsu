"use strict";
function remaining(focusSession) {
  return Math.max(0, focusSession.end ? focusSession.end - Date.now() : focusSession.left);
}
function tick() {
  const focusSession = plannerState.focus;
  if (!focusSession) return;
  let millisecondsLeft = remaining(focusSession),
    secondsLeft = Math.ceil(millisecondsLeft / 1000);
  document
    .querySelectorAll(".timer")
    .forEach(
      (element) =>
        (element.textContent =
          secondsLeft && plannerState.settings.hideTimer
            ? focusSession.end
              ? "In focus"
              : "Paused"
            : secondsLeft
              ? pad(Math.floor(secondsLeft / 60)) + ":" + pad(secondsLeft % 60)
              : "Time’s up"),
    );
  if (modal === "focus") {
    findElement(".dial")?.style.setProperty(
      "--percent",
      Math.min(100, (100 * millisecondsLeft) / focusSession.duration) + "%",
    );
    if (!secondsLeft && findElement("#pauseTimer")) showFocus();
  }
}
function showFocus() {
  const focusSession = plannerState.focus,
    routine = get(focusSession?.key);
  if (!routine) {
    plannerState.focus = null;
    closeView();
    return commit();
  }
  const millisecondsLeft = remaining(focusSession);
  if (!millisecondsLeft) return finishReview();
  renderFocus(routine, focusSession);
}
function renderFocus(routine, focusSession) {
  const nextStepIndex = routine.steps.findIndex(
      (unused, stepIndex) => !routine.log.steps?.includes(stepIndex),
    ),
    checked = routine.log.steps?.length || 0;

  let now = new Date(),
    later = formatClockMinutes(now.getHours() * 60 + now.getMinutes());
  let next =
    routine.date === today()
      ? schedule(plannerState, routine.date).find(
          (candidate) =>
            candidate.id !== routine.id &&
            !closed(candidate.log) &&
            !candidate.log.held &&
            candidate.time &&
            candidate.time > later,
        )
      : null;
  const nextInstruction =
    nextStepIndex >= 0
      ? routine.steps[nextStepIndex]
      : routine.steps.length
        ? "All steps checked"
        : routine.cue || routine.title;
  const plain = plannerState.settings.plain;
  const end = new Date(focusSession.end);
  const muted =
    focusSession.end &&
    plannerState.settings.alerts &&
    inQuiet(plannerState.settings, formatClockMinutes(end.getHours() * 60 + end.getMinutes()));
  const main = `<div class="center">
        ${!plain ? sprite(area(routine.area).icon, 36) : ""}${title(routine.title, 2)}
        ${supportingText(focusSession.end ? "In focus" : "Paused")}
        ${muted ? supportingText("Quiet hours will mute the timer alert.") : ""}
        <div class="dial${plannerState.settings.hideTimer ? " hiddenTime" : ""}"><div class="timer"></div></div>
        <div class="actions">${actionButton("pause", icon(focusSession.end ? "pause" : "play", 16) + (focusSession.end ? "Pause" : "Continue"), "soft", "", "", 'id="pauseTimer"')}${actionButton("extend", "+5 min", "soft")}</div>
        </div><div class="focusCue">${supportingText(routine.steps.length ? checked + " of " + routine.steps.length + " steps" : "Starting cue")}
        ${title(nextInstruction, 3)}${nextStepIndex >= 0 ? actionButton("focusStep", icon("check", 17) + "Step done", "soft wide", routine.key + "|" + nextStepIndex) : ""}</div>
        ${actionButton("finishSession", "Finish session", "primary wide", routine.key)}
        ${actionButton("holdTask", "Pause & set aside", "soft wide", routine.key)}
        ${routine.mini ? actionButton("tiny", "Count the small version", "text wide", routine.key) + supportingText(escapeMarkup(routine.mini)) : ""}
        ${next ? `<p class="inset">Later · ${clock(next.time)} · ${escapeMarkup(next.title)}</p>` : ""}
        ${actionButton("park", icon("journal", 17) + "Save a thought for later", "text wide")}
        ${routine.steps.length ? `<details><summary>All steps</summary>${checklist(routine, true)}</details>` : ""}
        ${actionButton("stop", "Stop timer & leave open", "text wide")}`;
  modalView("focus", "Focus", main, "focus");
  tick();
}
