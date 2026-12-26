"use strict";

let wizard;
function untouched() {
  return (
    plannerState.tasks.length > 0 &&
    plannerState.tasks.every((routine) => routine.sample) &&
    !Object.keys(plannerState.logs).length &&
    !plannerState.focus
  );
}
function guide() {
  wizard = {
    stage: 1,
    replace: untouched(),
    routine: null,
  };
  const first = plannerState.newInstall && !plannerState.guided;
  const options = templates.map(([lifeArea, headingText], index) =>
    actionButton("guidePick", sprite(area(lifeArea).icon, 24) + escapeMarkup(headingText), "pick", index),
  );
  const intro = first ? "What would you like to try?" : "Want to add a routine?";
  const explain = wizard.replace
    ? first
      ? "Choose a routine to edit, bring in a plan or start with an empty day."
      : "Choose a routine to replace the five untouched examples, or keep them all."
    : "Keep everything you’ve logged. You can add one routine or go straight to reminders.";
  modalView(
    "guide",
    "Getting started",
    `<div class="scene"></div>
        <div class="eyebrow">Step 1 of 3 · Your plan</div>
        <h2>${intro}</h2><p>${explain}</p>
        ${!first ? actionButton("guideKeep", "Keep my plan & set reminders", "primary wide") : ""}
        <div class="picks">${options.slice(0, 4).join("")}</div>
        <details><summary>More routines</summary><div class="picks">${options.slice(4).join("")}</div>
        ${first ? actionButton("guideKeep", "Use the five examples", "soft wide") : ""}</details>
        ${actionButton("guidePick", icon("plus", 18) + "Write my own", first ? "primary wide" : "soft wide", "own")}
        ${actionButton("bring", "Import a plan", "soft wide")}
        ${first && wizard.replace ? `<div class="actions">${actionButton("guideBlank", "Start empty", "text")}${actionButton("guideSkip", "Try examples", "text")}</div>` : actionButton("guideSkip", "Maybe later", "text wide")}`,
    "setup",
  );
}
function startEmpty() {
  if (!plannerState.newInstall || plannerState.guided || !untouched()) return guide();
  plannerState.tasks = [];
  plannerState.guided = true;
  delete plannerState.newInstall;
  if (!persist()) {
    render();
    return notice("Couldn’t save. Your plan is unchanged.");
  }
  go("today");
}
function pickGuide(value) {
  wizard.routine = value === "own" ? task(plannerState.areas[0].id) : fromTemplate(+value);
  if (!plannerState.areas.some((lifeArea) => lifeArea.id === wizard.routine.area))
    wizard.routine.area = plannerState.areas[0].id;
  guideTask();
}
function guideTask() {
  const routine = wizard.routine;
  wizard.stage = 2;
  const body = `<div class="eyebrow">Step 2 of 3 · Make it yours</div>
        <h2>How will you start?</h2>
        ${field("Routine", "title", routine.title, "text", 'required maxlength="80" placeholder="e.g. Practise guitar"')}
        ${field("First step", "step", routine.steps[0] || routine.mini, "text", 'maxlength="160" placeholder="e.g. Pick up my guitar"', "This will be the first instruction when you tap Start.")}
        ${field("Time · optional", "time", routine.time, "time")}
        <details><summary>More options · ${escapeMarkup(area(routine.area).name)} · ${routine.minutes} min</summary>
        ${field("Start cue · optional", "cue", routine.cue, "text", 'maxlength="160" placeholder="After I finish breakfast"')}
        ${field("Small version", "mini", routine.mini, "text", 'maxlength="160" placeholder="e.g. Play one chord"', "On a hard day you can count this instead.")}
        ${selectField("Life area", "area", areaOptions(routine.area))}
        ${field("Minutes", "minutes", routine.minutes, "number", 'min="1" max="1440" required inputmode="numeric"')}
        </details>
        ${selectField(
          "Repeat",
          "repeat",
          optionMarkup(
            [
              ["daily", "Every day"],
              ["weekly", "Choose days"],
              ["once", "Today only"],
            ],
            routine.repeat,
          ),
        )}
        ${weekdayPicker(routine)}
        ${routine.steps.length > 1 ? supportingText("Then · " + routine.steps.slice(1).map(escapeMarkup).join(" → ")) : ""}
        ${supportingText("To change the steps or repeat days later, tap the title and choose Edit routine.")}`;
  modalView(
    "guide",
    "Your routine",
    form("guideTask", body, "Choose reminders") + actionButton("guideBack", "Back", "text wide"),
    "setup",
  );
}
function saveGuideTask(value, days) {
  if (value.repeat === "weekly" && !days.length) return formError("Pick at least one day.");
  if (!value.title.trim()) return formError("Give your routine a name.");
  let routine = wizard.routine;
  if (!value.step.trim() && routine.steps.length > 1)
    return formError("Enter the step you want to start with.");
  const steps = [value.step.trim(), ...routine.steps.slice(1)].filter(Boolean);
  Object.assign(routine, {
    title: value.title.trim(),
    area: value.area,
    time: value.time,
    cue: value.cue.trim(),
    mini: value.mini.trim(),
    minutes: +value.minutes,
    steps,
    repeat: value.repeat,
    days,
  });
  guidePrompts();
}
function inQuiet(preferences, time) {
  return (
    preferences.quiet &&
    (preferences.from < preferences.to
      ? time >= preferences.from && time < preferences.to
      : time >= preferences.from || time < preferences.to)
  );
}
function returnControls(preferences) {
  return `${check("card", "Up next card", preferences.card, "One silent notification follows your next step. Tap Start or hide it for today.")}
        ${check("daily", "Daily nudge", preferences.daily, "One reminder if you still have plans and haven’t ticked anything off. Skips focus time.")}
        <div id="dailyTime" ${preferences.daily ? "" : "hidden"}>${field("Nudge time", "dailyAt", preferences.dailyAt, "time", preferences.daily ? "required" : "required disabled")}</div>`;
}
function channelStatus() {
  if (!native) return supportingText("Notifications are available in the Android app.");
  let blocked =
    (plannerState.settings.card && !native.cardAllowed()) ||
    ((plannerState.settings.alerts || plannerState.settings.daily) && !native.allowed());
  return (
    (blocked
      ? supportingText("Some notifications are blocked in Android. Check the app permission and channels.")
      : "") +
    actionButton("permission", blocked ? "Allow in Android" : "Android notification settings", "text") +
    (native.cardHidden() && plannerState.settings.card
      ? actionButton("unhide", "Show today’s card again", "text wide")
      : "")
  );
}
function requestChannels() {
  if (!native) return;
  const preferences = plannerState.settings;
  if (
    (preferences.card && !native.cardAllowed()) ||
    ((preferences.alerts || preferences.daily) && !native.allowed())
  )
    native.request();
}
function guidePrompts() {
  wizard.stage = 3;
  const preferences = plannerState.settings,
    routine = wizard.routine;
  const body = `<div class="eyebrow">${routine ? "Step 3 of 3" : "Last step"} · Reminders</div>
        <h2>What would help you remember?</h2>
        <p>Try the silent card first. If it fades into the background, add a daily nudge.</p>
        <div class="preview">${sprite("leaf", 22)}<div class="grow"><small>Up next · Preview</small><b>${escapeMarkup(routine?.title || choose(schedule(plannerState, today()), plannerState.focus, today())?.title || "Your next routine")}</b>
        ${supportingText(escapeMarkup(routine?.steps[0] || "Tap to open your routine"))}</div></div>
        ${returnControls(preferences)}
        ${routine?.time ? check("remind", "At " + clock(routine.time), !!routine.remind, "Also turns on alerts for focus timers and any other reminders you’ve set.") : ""}
        <p class="supportingText">${preferences.quiet ? "Quiet hours · " + clock(preferences.from) + " to " + clock(preferences.to) + ". " : ""}Android can delay alerts. You can leave these off and change them later in Settings.</p>`;
  modalView(
    "guide",
    "Reminders",
    form("guidePrompt", body, routine ? "Save my routine" : "Go to Today") +
      actionButton("guideBack", "Back", "text wide"),
    "setup",
  );
}
function finishGuide(value) {
  const routine = wizard.routine,
    preferences = plannerState.settings;
  if (value.daily && inQuiet(preferences, value.dailyAt))
    return formError("Choose a time outside quiet hours.");
  if (value.remind && inQuiet(preferences, routine.time))
    return formError("That time is inside quiet hours. Go back to change it, or turn off the timed alert.");
  preferences.card = !!value.card;
  preferences.daily = !!value.daily;
  preferences.dailyAt = value.dailyAt || preferences.dailyAt;
  if (routine) {
    if (wizard.replace && untouched()) plannerState.tasks = [];
    routine.remind = !!value.remind;
    if (routine.remind) preferences.alerts = true;
    routine.start = today();
    plannerState.tasks.push(routine);
  }
  plannerState.guided = true;
  delete plannerState.newInstall;
  plannerState.coach = routine?.id || "tour";
  if (!persist()) {
    render();
    return formError("Couldn’t save. Check storage and try again.");
  }
  go("today");
  requestChannels();
}
function guideBack() {
  if (wizard.stage === 3 && wizard.routine) return guideTask();
  if (wizard.stage > 1) return guide();
  skipGuide();
}
function skipGuide() {
  plannerState.guided = true;
  delete plannerState.newInstall;
  closeView();
  commit("Find Guided setup in Settings");
}
function coach() {
  const blocked =
    native &&
    ((plannerState.settings.card && !native.cardAllowed()) ||
      ((plannerState.settings.daily || plannerState.settings.alerts) && !native.allowed()));
  if (!plannerState.coach) return blocked ? `<aside class="coach panel">${channelStatus()}</aside>` : "";
  const routine = original(plannerState.coach);
  const next =
    routine && !occurs(routine, today()) && !routine.archived && !routine.paused
      ? range(routine.start > today() ? routine.start : addDays(today(), 1), 367).find((calendarDay) =>
          occurs(routine, calendarDay),
        )
      : null;
  const head = routine ? "“" + routine.title + "” is in your plan" : "A quick tour";
  return `<aside class="coach panel">${line(title(head, 3), iconButton("dismissCoach", "close", "Dismiss quick tour"))}
    ${next ? supportingText("Next on " + longDate(next) + ".") : ""}
    <p>Tap a title to edit it, <b>Start</b> to see the steps or <b>Done</b> to tick it off.</p>
    ${blocked ? channelStatus() : ""}
    <div class="actions">${routine ? actionButton("hintEdit", "Edit routine", "soft", routine.id) : actionButton("library", "Edit my plan", "soft")}${actionButton("dismissCoach", "Got it", "primary")}</div></aside>`;
}
