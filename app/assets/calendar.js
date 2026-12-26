"use strict";
function createCalendar() {
  const twoDigits = (component) => String(component).padStart(2, "0");
  const formatCalendarDate = (calendarDay) =>
    [calendarDay.getFullYear(), twoDigits(calendarDay.getMonth() + 1), twoDigits(calendarDay.getDate())].join(
      "-",
    );
  const today = () => formatCalendarDate(new Date());
  const parseCalendarDate = (dateText) => new Date(dateText + "T12:00:00");
  const addDays = (dateText, dayOffset) => {
    let calendarDay = parseCalendarDate(dateText);
    calendarDay.setDate(calendarDay.getDate() + dayOffset);
    return formatCalendarDate(calendarDay);
  };
  const daysBetween = (startDate, endDate) =>
    Math.round((parseCalendarDate(endDate) - parseCalendarDate(startDate)) / 86400000);
  const monday = (calendarDay) => addDays(calendarDay, -((parseCalendarDate(calendarDay).getDay() + 6) % 7));
  const range = (dateText, dayCount) =>
    Array.from(
      {
        length: dayCount,
      },
      (unused, index) => addDays(dateText, index),
    );
  const parseClockMinutes = (clockTime) => +clockTime.slice(0, 2) * 60 + Number(clockTime.slice(-2));
  const formatClockMinutes = (totalMinutes) =>
    twoDigits(Math.floor(totalMinutes / 60)) + ":" + twoDigits(totalMinutes % 60);
  const week = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return {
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
  };
}
if (typeof module !== "undefined") module.exports = createCalendar;
