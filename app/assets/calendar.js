"use strict";
function createCalendar() {
  const pad = (count) => String(count).padStart(2, "0");
  const formatCalendarDate = (calendarDay) =>
    [calendarDay.getFullYear(), pad(calendarDay.getMonth() + 1), pad(calendarDay.getDate())].join("-");
  const today = () => formatCalendarDate(new Date());
  const date = (dateText) => new Date(dateText + "T12:00:00");
  const add = (dateText, count) => {
    let calendarDay = date(dateText);
    calendarDay.setDate(calendarDay.getDate() + count);
    return formatCalendarDate(calendarDay);
  };
  const daysBetween = (firstItem, secondItem) => Math.round((date(secondItem) - date(firstItem)) / 86400000);
  const monday = (calendarDay) => add(calendarDay, -((date(calendarDay).getDay() + 6) % 7));
  const range = (dateText, count) =>
    Array.from(
      {
        length: count,
      },
      (unused, index) => add(dateText, index),
    );
  const minutesSinceMidnight = (clockTime) => +clockTime.slice(0, 2) * 60 + Number(clockTime.slice(-2));
  const formatClockMinutes = (localMinutes) =>
    pad(Math.floor(localMinutes / 60)) + ":" + pad(localMinutes % 60);
  const week = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return {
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
  };
}
if (typeof module !== "undefined") module.exports = createCalendar;
