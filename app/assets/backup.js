"use strict";
function createBackup({
  parseCalendarDate,
  formatCalendarDate,
  initial,
  journeyModel,
  icons,
  repeats,
  closed,
  finished,
}) {
  function migrateGuide(plannerData) {
    plannerData.settings.card ??= false;
    plannerData.settings.daily ??= false;
    plannerData.settings.dailyAt ??= "09:00";
    plannerData.settings.hideTimer ??= false;
  }
  function validBackup(plannerData) {
    const isIdentifier = (item) =>
      typeof item === "string" && /^[a-z0-9_-]{1,64}$/i.test(item) && !(item in Object.prototype);
    const isText = (item, maximumLength = 200) => typeof item === "string" && item.length <= maximumLength;
    const day = (item) =>
      isText(item, 10) &&
      /^\d{4}-\d{2}-\d{2}$/.test(item) &&
      formatCalendarDate(parseCalendarDate(item)) === item;
    const time = (item) => isText(item, 5) && /^([01]\d|2[0-3]):[0-5]\d$/.test(item);
    const isBoundedInteger = (item, upperBound) => Number.isInteger(item) && item >= 0 && item <= upperBound;
    const isObject = (item) => !!item && typeof item === "object" && !Array.isArray(item);
    try {
      if (
        plannerData.pace !== undefined &&
        (!isObject(plannerData.pace) ||
          !day(plannerData.pace.date) ||
          !["rest", "light", "normal", "focus"].includes(plannerData.pace.mode))
      )
        return false;
      if (
        !journeyModel.valid(plannerData.journey) ||
        plannerData.version !== 1 ||
        !Array.isArray(plannerData.areas) ||
        !plannerData.areas.length ||
        !Array.isArray(plannerData.tasks) ||
        !isObject(plannerData.logs) ||
        !isObject(plannerData.journal) ||
        !isObject(plannerData.versions)
      )
        return false;
      const areas = new Set(plannerData.areas.map((lifeArea) => lifeArea.id)),
        tasks = new Set(plannerData.tasks.map((routine) => routine.id));
      const key = (entryKey) =>
        tasks.has(entryKey.slice(0, -11)) && entryKey.at(-11) === "@" && day(entryKey.slice(-10));
      const flags = (item, names) =>
        names.every((flagName) => item[flagName] === undefined || typeof item[flagName] === "boolean");
      const isValidTask = (routine) =>
        (routine.skill === undefined || isText(routine.skill, 60)) &&
        (routine.importBatch === undefined ||
          (isIdentifier(routine.importBatch) && isText(routine.importName, 80) && day(routine.importedOn))) &&
        flags(routine, ["archived", "paused", "remind", "sample", "follow"]) &&
        isIdentifier(routine.id) &&
        areas.has(routine.area) &&
        isText(routine.title) &&
        routine.title.trim() &&
        isText(routine.cue) &&
        isText(routine.mini) &&
        day(routine.start) &&
        (routine.until === "" || (day(routine.until) && routine.until >= routine.start)) &&
        (routine.time === "" || time(routine.time)) &&
        isBoundedInteger(routine.minutes, 1440) &&
        routine.minutes > 0 &&
        Array.isArray(routine.steps) &&
        routine.steps.length <= 30 &&
        routine.steps.every((stepText) => isText(stepText, 160)) &&
        repeats.includes(routine.repeat) &&
        Array.isArray(routine.days) &&
        (routine.repeat !== "weekly" || routine.days.length > 0) &&
        routine.days.every((weekday) => isBoundedInteger(weekday, 6)) &&
        isBoundedInteger(routine.every, 365) &&
        routine.every >= 1 &&
        isBoundedInteger(routine.lead, 60);
      const isValidCheckIn = ([taskKey, checkIn]) =>
        key(taskKey) &&
        isObject(checkIn) &&
        (checkIn.held === undefined ||
          (isObject(checkIn.held) &&
            isBoundedInteger(checkIn.held.duration, Number.MAX_SAFE_INTEGER) &&
            checkIn.held.duration > 0 &&
            isBoundedInteger(checkIn.held.left, checkIn.held.duration) &&
            !closed(checkIn) &&
            plannerData.focus?.key !== taskKey)) &&
        (checkIn.title === undefined || isText(checkIn.title)) &&
        (checkIn.area === undefined || areas.has(checkIn.area)) &&
        (!finished(checkIn) || (isText(checkIn.title) && areas.has(checkIn.area))) &&
        (checkIn.time === undefined || checkIn.time === "" || time(checkIn.time)) &&
        (checkIn.status === undefined || ["open", "skip", "done", "mini"].includes(checkIn.status)) &&
        (checkIn.when === undefined || Number.isFinite(checkIn.when)) &&
        (checkIn.steps === undefined ||
          (Array.isArray(checkIn.steps) &&
            checkIn.steps.every((stepIndex) => isBoundedInteger(stepIndex, 29))));
      const isValidFocus = (focus) =>
        focus == null ||
        (isObject(focus) &&
          key(focus.key) &&
          isBoundedInteger(focus.duration, Number.MAX_SAFE_INTEGER) &&
          focus.duration > 0 &&
          isBoundedInteger(focus.end, Number.MAX_SAFE_INTEGER) &&
          isBoundedInteger(focus.left, Number.MAX_SAFE_INTEGER));
      const isValidSettings = (settings) =>
        isObject(settings) &&
        flags(settings, ["card", "daily", "hideJourney"]) &&
        (settings.dailyAt === undefined || time(settings.dailyAt)) &&
        Object.keys(initial(true).settings).every((settingName) =>
          settingName === "hideTimer" && settings[settingName] === undefined
            ? true
            : ["from", "to"].includes(settingName)
              ? time(settings[settingName])
              : typeof settings[settingName] === "boolean",
        );

      return (
        flags(plannerData, ["newInstall", "guided"]) &&
        (!plannerData.coach || isIdentifier(plannerData.coach)) &&
        areas.size === plannerData.areas.length &&
        tasks.size === plannerData.tasks.length &&
        plannerData.areas.every(
          (lifeArea) =>
            isIdentifier(lifeArea.id) &&
            (lifeArea.importBatch === undefined || isIdentifier(lifeArea.importBatch)) &&
            isText(lifeArea.name) &&
            isText(lifeArea.why) &&
            icons.includes(lifeArea.icon) &&
            isBoundedInteger(lifeArea.goal, 999),
        ) &&
        plannerData.tasks.every(isValidTask) &&
        Object.entries(plannerData.versions).every(
          ([routineIdentifier, revisions]) =>
            tasks.has(routineIdentifier) &&
            Array.isArray(revisions) &&
            revisions.every(
              (record) =>
                day(record.before) && record.task.id === routineIdentifier && isValidTask(record.task),
            ),
        ) &&
        Object.entries(plannerData.logs).every(isValidCheckIn) &&
        Object.entries(plannerData.journal).every(
          ([calendarDay, journalEntry]) =>
            day(calendarDay) &&
            isObject(journalEntry) &&
            isText(journalEntry.text, 2000) &&
            ["", "low", "steady", "high"].includes(journalEntry.energy),
        ) &&
        isValidFocus(plannerData.focus) &&
        isValidSettings(plannerData.settings)
      );
    } catch {
      return false;
    }
  }

  return { validBackup, migrateGuide };
}
if (typeof module !== "undefined") module.exports = createBackup;
