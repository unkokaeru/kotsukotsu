"use strict";
const journeyModel = typeof module !== "undefined" ? require("./journey-model") : Journey;
const {
  pad,
  formatCalendarDate,
  today,
  date,
  add,
  daysBetween,
  monday,
  range,
  minutesSinceMidnight,
  formatClockMinutes,
  week,
} = (typeof module !== "undefined" ? require("./calendar") : createCalendar)();
const { icons, starterAreas, templates, createIdentifier, task, fromTemplate, initial } = (
  typeof module !== "undefined" ? require("./routines") : createRoutines
)({ today, date });
const { occurs, schedule, choose, revise, repeats, finished, closed } = (
  typeof module !== "undefined" ? require("./schedule") : createSchedule
)({ today, date, daysBetween, formatCalendarDate, minutesSinceMidnight });
const { results, updatedCheckIn } = (typeof module !== "undefined" ? require("./progress") : createProgress)({
  finished,
  closed,
});
const { validBackup, migrateGuide } = (typeof module !== "undefined" ? require("./backup") : createBackup)({
  date,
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
    validBackup,
    add,
    daysBetween,
    monday,
    today,
  };
