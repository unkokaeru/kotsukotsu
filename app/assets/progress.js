"use strict";
function createProgress({ finished, closed }) {
  function results(plannerData, from, to, area = "") {
    let completedEntries = Object.entries(plannerData.logs).filter(
      ([entryKey, checkIn]) =>
        finished(checkIn) &&
        (!area || checkIn.area === area) &&
        entryKey.slice(-10) >= from &&
        entryKey.slice(-10) <= to,
    );
    return {
      done: completedEntries.length,
      small: completedEntries.filter(([, checkIn]) => checkIn.status === "mini").length,
      days: new Set(completedEntries.map(([entryKey]) => entryKey.slice(-10))).size,
      entries: completedEntries,
    };
  }
  function updatedCheckIn(routine, status, timestamp) {
    if (status === "toggle") status = closed(routine.log) ? "open" : "done";
    const checkIn = {
      ...routine.log,
      status,
    };
    delete checkIn.held;
    if (finished(checkIn))
      Object.assign(checkIn, {
        title: routine.title,
        area: routine.area,
        when: timestamp,
      });
    else {
      delete checkIn.title;
      delete checkIn.area;
      delete checkIn.when;
    }
    return checkIn;
  }

  function applyTaskStatus(plannerState, routine, status, timestamp) {
    const taskKey = routine.key;
    const previous = plannerState.logs[taskKey];
    const interruptedFocus = plannerState.focus?.key === taskKey ? plannerState.focus : null;
    const checkIn = updatedCheckIn(routine, status, timestamp);
    const next = {
      ...plannerState,
      logs: { ...plannerState.logs, [taskKey]: checkIn },
      focus: interruptedFocus ? null : plannerState.focus,
    };
    function undo(currentState) {
      const logs = { ...currentState.logs };
      if (previous) logs[taskKey] = previous;
      else delete logs[taskKey];
      return { ...currentState, logs, focus: currentState.focus ?? interruptedFocus };
    }
    return {
      next,
      undo,
      status: checkIn.status,
      earnedProgress: finished(checkIn) && !finished(routine.log),
    };
  }
  return { results, updatedCheckIn, applyTaskStatus };
}
if (typeof module !== "undefined") module.exports = createProgress;
