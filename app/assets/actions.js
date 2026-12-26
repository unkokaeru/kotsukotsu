"use strict";

function logAction(taskKey, status) {
  const routine = get(taskKey);
  if (!routine || routine.date > today()) return;
  const previous = plannerState.logs[taskKey],
    focus = plannerState.focus;
  const checkIn = updatedCheckIn(routine, status, Date.now());
  plannerState.logs[taskKey] = checkIn;
  if (plannerState.focus?.key === taskKey) plannerState.focus = null;
  const gain =
    finished(checkIn) &&
    !finished(routine.log) &&
    !plannerState.settings.hideJourney &&
    !plannerState.journey?.plain
      ? " · +10 XP"
      : "";
  closeView();
  commit(
    {
      open: "Reopened",
      done: "Checked off",
      mini: "Small step recorded",
      skip: "Skipped for this day",
    }[checkIn.status] + gain,
    () => {
      if (previous) plannerState.logs[taskKey] = previous;
      else delete plannerState.logs[taskKey];
      if (focus?.key === taskKey && !plannerState.focus) plannerState.focus = focus;
      closeView();
      commit();
    },
  );
}
function updateStep(value, inFocus) {
  const [taskKey, index] = value.split("|"),
    stepNumber = +index,
    checkIn = (plannerState.logs[taskKey] ??= {}),
    set = new Set(checkIn.steps || []);
  if (set.has(stepNumber)) set.delete(stepNumber);
  else set.add(stepNumber);
  checkIn.steps = [...set];
  commit();
  if (inFocus) showFocus();
  else detail(taskKey);
}
function setSchedule(identifier, property) {
  let routine = original(identifier);
  if (plannerState.focus?.key.startsWith(routine.id + "@")) plannerState.focus = null;
  revise(plannerState, routine, {
    ...routine,
    [property]: !routine[property],
    sample: false,
  });
  closeView();
  commit("Schedule updated");
}
function clearSamples() {
  const removed = new Set(
    plannerState.tasks.filter((routine) => routine.sample).map((routine) => routine.id),
  );
  plannerState.tasks = plannerState.tasks.filter((routine) => !routine.sample);
  for (let taskKey of Object.keys(plannerState.logs))
    if (removed.has(taskKey.split("@")[0])) delete plannerState.logs[taskKey];
  for (let taskKey of removed) delete plannerState.versions[taskKey];
  if (plannerState.focus && removed.has(plannerState.focus.key.split("@")[0])) plannerState.focus = null;
  closeView();
  commit("Starter routines cleared");
}
/** Keep the actual form nodes alive so cancelling a dismissal also preserves selection and scroll. */
let deferred = null;
function protectDraft(next, skip = false, review = false) {
  if (deferred) return true;
  const form = findElement("#overlay form");
  if (
    !review &&
    (!form || (!form.dataset.dirty && !(modal === "guide" && wizard?.t && wizard.stage === 3 && !skip)))
  )
    return false;
  deferred = next;
  const sheet = findElement(".sheet");
  sheet.inert = true;
  sheet.insertAdjacentHTML(
    "afterend",
    `<section id="discardPanel" class="sheet" role="alertdialog" aria-modal="true" aria-labelledby="discardTitle"><div class="inner"><h2 id="discardTitle">Discard your changes?</h2><p>These edits haven’t been saved.</p>${actionButton("continueEdit", "Keep editing", "primary wide")}${actionButton("discard", "Discard changes", "text wide")}</div></section>`,
  );
  findElement('[data-act="continueEdit"]').focus();
  return true;
}
function resolveDraft(discard) {
  const next = deferred;
  deferred = null;
  findElement("#discardPanel")?.remove();
  findElement(".sheet").inert = false;
  if (discard) {
    next?.();
  } else
    findElement("#sheet-heading")?.focus({
      preventScroll: true,
    });
}
function markEdited() {
  const form = findElement("#overlay form");
  if (form) form.dataset.dirty = "1";
}
document.addEventListener("input", markEdited);
document.addEventListener("change", markEdited);
function dispatch(actionName, value, confirmed = false) {
  if (deferred) return resolveDraft(actionName === "discard");
  if (actionName.startsWith("jr")) return JourneyView.act(actionName.slice(2), value, confirmed);
  const exits = [
    "close",
    "outside",
    "guide",
    "guideBack",
    "pace",
    "templates",
    "archive",
    "pauseTask",
    "samples",
    "pattern",
    "clearJournal",
    "journal",
    "import",
    "bring",
    "planFile",
    "imports",
  ];
  if (
    !confirmed &&
    exits.includes(actionName) &&
    !(actionName === "outside" && modal === "guide") &&
    protectDraft(() => dispatch(actionName, value, true), actionName === "guideBack" && wizard?.stage === 3)
  )
    return;
  switch (actionName) {
    case "outside":
    case "close":
      if (modal === "bring") return leavePlan();
      if (modal === "reviewPlan") return importPlan(true);
      if (modal === "guide") return actionName === "outside" ? null : skipGuide();
      return modal === "parking" ? showFocus() : closeView();
    case "bring":
      return importPlan();
    case "copyPrompt":
      return copyPlanPrompt();
    case "planFile":
      return pickPlan();
    case "planBack":
      return importPlan(true);
    case "planAll":
    case "planNone":
      document
        .querySelectorAll("#planRows input:not(:disabled)")
        .forEach((element) => (element.checked = actionName === "planAll"));
      return updateReview();
    case "planAdd":
      return addPlan();
    case "imports":
      return showImports();
    case "planRemove":
      return removePlan(value, false);
    case "planRemoveConfirmed":
      return removePlan(value, true);
    case "guide":
      return guide();
    case "guideBack":
      return guideBack();
    case "guidePick":
      return pickGuide(value);
    case "guideKeep":
      return guidePrompts();
    case "guideBlank":
      return startEmpty();
    case "guideSkip":
      return skipGuide();
    case "dismissCoach":
      plannerState.coach = false;
      return commit();
    case "hintEdit":
      plannerState.coach = false;
      commit();
      return taskEditor(original(value));
    case "unhide":
      native?.unhide();
      return notice("Card restored for today");
    case "undo": {
      let back = undo;
      undo = null;
      snack.innerHTML = "";
      return back?.();
    }
    case "nav":
      return go(value);
    case "calendar":
      return go("plan", day);
    case "date":
      day = value;
      return render();
    case "dateFromHistory":
      return go("today", value);
    case "mode":
      mode = value;
      return render();
    case "span":
      span = +value;
      return render();
    case "month": {
      const calendarDay = parseCalendarDate(day);
      calendarDay.setDate(1);
      calendarDay.setMonth(calendarDay.getMonth() + Number(value));
      day = formatCalendarDate(calendarDay);
      return render();
    }
    case "jump":
      return modalView(
        "jump",
        "Choose date",
        form(
          "jumpForm",
          field("Date", "date", day, "date", 'min="1900-01-01" max="2199-12-31" required'),
          "Show day",
        ),
      );
    case "settings":
      return settings();
    case "permission":
      return native?.request();
    case "precision":
      return native?.precision();
    case "short":
      return switchToTask(value, { short: true });
    case "once":
      markEdited();
      findElement("#taskForm").elements.repeat.value = "once";
      updateEditor();
      return notice("Scheduled once");
    case "later": {
      markEdited();
      const then = new Date(Date.now() + Number(value) * 60000),
        moveForm = findElement("#moveForm");
      moveForm.elements.date.value = formatCalendarDate(then);
      moveForm.elements.time.value = formatClockMinutes(then.getHours() * 60 + then.getMinutes());
      return;
    }
    case "view":
      return showDayOptions();
    case "pace":
      return choosePace();
    case "showall":
      if (pace() === "rest") plannerState.pace.mode = "light";
      else if (pace() === "focus") plannerState.pace.mode = "normal";
      plannerState.settings.single = false;
      return commit();
    case "samples":
      return modalView(
        "samples",
        "Starter routines",
        `<p>Try these examples, edit them in Plan, or start fresh. Saving your edits makes a routine your own.</p>${actionButton("keep", "Keep this plan", "primary wide")}${actionButton("library", "Edit routines", "soft wide")}${actionButton("removeAsk", "Clear unedited examples", "text wide")}`,
      );
    case "library":
      go("plan");
      mode = "routines";
      return render();
    case "removeAsk":
      return ask(
        "Clear starter routines?",
        "This removes the unedited examples and their check-ins. It keeps your own routines, areas and notes.",
        "remove",
        "",
        "Clear",
      );
    case "remove":
      return clearSamples();
    case "add":
      return taskEditor();
    case "edit":
      return taskEditor(original(value));
    case "template": {
      let routine = fromTemplate(+value, newDay());
      routine.area = areaIdentifier || filter || routine.area;
      return taskEditor(routine);
    }
    case "templates":
      return showTemplates();
    case "archive":
      return setSchedule(value, "archived");
    case "pauseTask":
      return setSchedule(value, "paused");
    case "detail":
      return detail(value);
    case "toggle":
      return plannerState.focus?.key === value ? finishReview() : logAction(value, "toggle");
    case "finishSession":
      return finishReview();
    case "completeSession":
      return logAction(value, "done");
    case "holdTask":
      return holdTask(value);
    case "releaseHold":
      delete plannerState.logs[value].held;
      closeView();
      return commit("Task is open again");
    case "continueSession":
      if (plannerState.focus && !plannerState.focus.end)
        plannerState.focus.end = Date.now() + plannerState.focus.left;
      commit();
      return showFocus();
    case "tiny":
      return logAction(value, "mini");
    case "skip":
      return logAction(value, "skip");
    case "reschedule":
      return move(value);
    case "start":
      return switchToTask(value);
    case "switch":
    case "switchShort":
      return switchToTask(value, { force: true, short: actionName === "switchShort" });
    case "resume":
      return showFocus();
    case "pause": {
      let focusSession = plannerState.focus;
      if (focusSession.end) {
        focusSession.left = remaining(focusSession);
        focusSession.end = 0;
      } else focusSession.end = Date.now() + focusSession.left;
      commit();
      return showFocus();
    }
    case "extend": {
      let focusSession = plannerState.focus;
      focusSession.duration += 300000;
      if (focusSession.end || !focusSession.left)
        focusSession.end = Math.max(focusSession.end, Date.now()) + 300000;
      else focusSession.left += 300000;
      commit();
      return showFocus();
    }
    case "stop":
      plannerState.focus = null;
      closeView();
      return commit("Timer stopped");
    case "focusStep":
    case "step":
      return updateStep(value, actionName === "focusStep");
    case "area":
      tab = "areas";
      areaIdentifier = value;
      page.scrollTop = 0;
      return render();
    case "allareas":
      return go("areas");
    case "areaedit":
      return areaEditor(value);
    case "story":
      return showStory();
    case "pattern":
      return pattern(value);
    case "park":
      return parkingNote();
    case "keep":
      plannerState.tasks.forEach((routine) => (routine.sample = false));
      closeView();
      return commit("Plan kept");
    case "journal":
      return journal(value);
    case "clearJournal":
      return ask(
        "Remove reflection?",
        "This deletes the note and energy level for this day.",
        "removeJournal",
        value,
        "Remove",
      );
    case "removeJournal":
      delete plannerState.journal[value];
      closeView();
      return commit("Reflection cleared");
    case "export":
    case "import":
      return backup(actionName === "export");
    case "restore":
      if (staged) {
        const prior = plannerState,
          locked = unreadable;
        plannerState = staged;
        migrateGuide(plannerState);
        plannerState.guided = true;
        delete plannerState.newInstall;
        staged = null;
        unreadable = false;
        undo = null;
        if (locked) savedText = "";
        if (!persist(true)) {
          plannerState = prior;
          unreadable = locked;
          if (locked) savedText = plannerStorage.read();
          go("today");
          notice("Restore failed. Your saved file hasn’t changed.");
          return;
        }
        go("today");
        notice(
          plannerState.settings.alerts || plannerState.settings.card || plannerState.settings.daily
            ? "Restored. Turn off reminders in any old copy."
            : "Backup restored",
        );
        requestChannels();
      }
      return;
  }
}
document.addEventListener("click", (event) => {
  let buttonElement = event.target.closest("[data-act]");
  if (
    !buttonElement ||
    buttonElement.disabled ||
    (buttonElement.id === "veil" && buttonElement !== event.target)
  )
    return;
  if (buttonElement.dataset.act !== "undo") {
    snack.innerHTML = "";
    undo = null;
  }
  dispatch(buttonElement.dataset.act, buttonElement.dataset.v);
});
document.addEventListener("submit", saveForm);
document.addEventListener("change", (event) => {
  if (event.target.id === "filter") {
    filter = event.target.value;
    render();
  }
  if (modal === "edit") updateEditor();
  if (modal === "guide" && event.target.name === "repeat")
    findElement("#weekdays").hidden = event.target.value !== "weekly";
  if (modal === "settings") quietList();
  if (event.target.name === "daily") {
    findElement("#dailyTime").hidden = !event.target.checked;
    findElement("#dailyTime input").disabled = !event.target.checked;
  }
});
window.kotsuBack = function (confirmed = false) {
  if (deferred) {
    resolveDraft(false);
    return true;
  }
  if (!confirmed && protectDraft(() => window.kotsuBack(true), modal === "guide" && wizard?.stage === 3))
    return true;
  if (modal === "reviewPlan") importPlan(true);
  else if (modal === "bring") leavePlan();
  else if (modal === "guide") guideBack();
  else if (modal === "journey") JourneyView.back();
  else if (modal === "parking") showFocus();
  else if (modal) closeView();
  else if (tab === "areas" && areaIdentifier) go("areas");
  else if (tab !== "today" || day !== today()) go("today");
  else return false;
  return true;
};
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") window.kotsuBack();
});
window.openReminder = (entryKey, begin = false, confirmed = false) => {
  if (
    !confirmed &&
    protectDraft(() => window.openReminder(entryKey, begin, true), false, modal === "reviewPlan")
  )
    return;
  if (
    begin &&
    get(entryKey) &&
    !closed(get(entryKey).log) &&
    entryKey.slice(-10) === today() &&
    !plannerState.focus
  ) {
    go("today");
    return switchToTask(entryKey);
  }
  if (plannerState.focus?.key === entryKey) return showFocus();
  if (get(entryKey)) {
    go("today", entryKey.slice(-10));
    detail(entryKey);
  }
};
window.readBackup = readBackup;
window.resumeApp = () => {
  if (findElement("#lastExport") && native) findElement("#lastExport").textContent = exportDate();
  if (findElement("#exact") && native) findElement("#exact").innerHTML = timing();
  if (findElement("#channelStatus")) findElement("#channelStatus").innerHTML = channelStatus();
  if (lastDay !== today()) {
    if (day === lastDay) day = today();
    lastDay = today();
  }
  render();
};
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) window.resumeApp();
});
let lastMinute = new Date().getMinutes();
setInterval(() => {
  tick();
  const minute = new Date().getMinutes();
  if (minute !== lastMinute) {
    lastMinute = minute;
    if (lastDay !== today() || (!modal && tab === "today" && day === today() && page.scrollTop === 0))
      window.resumeApp();
  }
}, 1000);
render();
if (!failed && !plannerState.guided && !plannerState.focus) guide();
