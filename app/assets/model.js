"use strict";
const { icons, finished, closed } = typeof module !== "undefined" ? require("./planner-rules") : PlannerRules;
const journeyModel = typeof module !== "undefined" ? require("./journey-model") : Journey;
const {
  twoDigits,
  formatCalendarDate,
  today,
  parseCalendarDate,
  addDays,
  daysBetween,
  monday,
  range,
  parseClockMinutes,
  formatClockMinutes,
  week,
} = (typeof module !== "undefined" ? require("./calendar") : createCalendar)();
const { starterAreas, templates, createIdentifier, task, fromTemplate, initial } = (
  typeof module !== "undefined" ? require("./routines") : createRoutines
)({ today, parseCalendarDate });
const { occurs, schedule, choose, revise, repeats } = (
  typeof module !== "undefined" ? require("./schedule") : createSchedule
)({ today, parseCalendarDate, daysBetween, formatCalendarDate, parseClockMinutes, finished, closed });
const { results, updatedCheckIn, applyTaskStatus } = (
  typeof module !== "undefined" ? require("./progress") : createProgress
)({
  finished,
  closed,
});
const { validBackup, migrateGuide } = (typeof module !== "undefined" ? require("./backup") : createBackup)({
  parseCalendarDate,
  formatCalendarDate,
  initial,
  journeyModel,
  icons,
  repeats,
  closed,
  finished,
});
if (typeof module !== "undefined")
  module.exports = {
    initial,
    task,
    fromTemplate,
    occurs,
    schedule,
    choose,
    revise,
    results,
    updatedCheckIn,
    applyTaskStatus,
    validBackup,
    addDays,
    daysBetween,
    monday,
    today,
  };
