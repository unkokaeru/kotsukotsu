"use strict";
function createCalendar() {
  const pad = (count) => String(count).padStart(2, "0");
  const formatCalendarDate = (calendarDay) =>
    [calendarDay.getFullYear(), pad(calendarDay.getMonth() + 1), pad(calendarDay.getDate())].join("-");
  const today = () => formatCalendarDate(new Date());
  const parseCalendarDate = (dateText) => new Date(dateText + "T12:00:00");
  const addDays = (dateText, count) => {
    let calendarDay = parseCalendarDate(dateText);
    calendarDay.setDate(calendarDay.getDate() + count);
    return formatCalendarDate(calendarDay);
  };
  const daysBetween = (firstItem, secondItem) =>
    Math.round((parseCalendarDate(secondItem) - parseCalendarDate(firstItem)) / 86400000);
  const monday = (calendarDay) => addDays(calendarDay, -((parseCalendarDate(calendarDay).getDay() + 6) % 7));
  const range = (dateText, count) =>
    Array.from(
      {
        length: count,
      },
      (unused, index) => addDays(dateText, index),
    );
  const parseClockMinutes = (clockTime) => +clockTime.slice(0, 2) * 60 + Number(clockTime.slice(-2));
  const formatClockMinutes = (localMinutes) =>
    pad(Math.floor(localMinutes / 60)) + ":" + pad(localMinutes % 60);
  const week = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return {
    pad,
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
