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

  return { results, updatedCheckIn };
}
if (typeof module !== "undefined") module.exports = createProgress;
