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
              ? twoDigits(Math.floor(secondsLeft / 60)) + ":" + twoDigits(secondsLeft % 60)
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
  renderFocus(focusSummary(routine, focusSession, new Date()));
}
function focusSummary(routine, focusSession, now) {
  const nextStepIndex = routine.steps.findIndex(
      (unused, stepIndex) => !routine.log.steps?.includes(stepIndex),
    ),
    checked = routine.log.steps?.length || 0;

  const later = formatClockMinutes(now.getHours() * 60 + now.getMinutes());
  let next =
    routine.date === formatCalendarDate(now)
      ? schedule(plannerState, routine.date, "", formatCalendarDate(now)).find(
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
  return {
    routine,
    running: Boolean(focusSession.end),
    nextStepIndex,
    checked,
    next,
    nextInstruction,
    plain,
    muted,
    hideTimer: plannerState.settings.hideTimer,
    areaIcon: area(routine.area).icon,
  };
}
function renderFocus({
  routine,
  running,
  nextStepIndex,
  checked,
  next,
  nextInstruction,
  plain,
  muted,
  hideTimer,
  areaIcon,
}) {
  const main = `<div class="center">
        ${!plain ? sprite(areaIcon, 36) : ""}${title(routine.title, 2)}
        ${supportingText(running ? "In focus" : "Paused")}
        ${muted ? supportingText("Quiet hours will mute the timer alert.") : ""}
        <div class="dial${hideTimer ? " hiddenTime" : ""}"><div class="timer"></div></div>
        <div class="actions">${actionButton("pause", icon(running ? "pause" : "play", 16) + (running ? "Pause" : "Continue"), "soft", "", "", 'id="pauseTimer"')}${actionButton("extend", "+5 min", "soft")}</div>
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
