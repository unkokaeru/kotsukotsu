"use strict";
function createSchedule({ today, parseCalendarDate, daysBetween, formatCalendarDate, parseClockMinutes }) {
  const recurrenceRules = {
    once: (routine, calendarDay) => calendarDay === routine.start,
    daily: () => true,
    weekly: (routine, calendarDay) => routine.days.includes(parseCalendarDate(calendarDay).getDay()),
    interval: (routine, calendarDay) => daysBetween(routine.start, calendarDay) % routine.every === 0,
    monthly(routine, calendarDay) {
      const candidate = parseCalendarDate(calendarDay);
      const lastDay = new Date(candidate.getFullYear(), candidate.getMonth() + 1, 0).getDate();
      return candidate.getDate() === Math.min(lastDay, parseCalendarDate(routine.start).getDate());
    },
  };
  const repeats = Object.keys(recurrenceRules);
  function occurs(routine, calendarDay) {
    if (
      routine.archived ||
      routine.paused ||
      calendarDay < routine.start ||
      (routine.until && calendarDay > routine.until)
    )
      return false;
    return (
      typeof routine.repeat === "string" &&
      Object.hasOwn(recurrenceRules, routine.repeat) &&
      recurrenceRules[routine.repeat](routine, calendarDay)
    );
  }
  function revise(plannerData, routine, newTask, currentDay = today()) {
    const list = (plannerData.versions[routine.id] ??= []);
    if (!list.length || list[list.length - 1].before !== currentDay)
      list.push({
        before: currentDay,
        task: routine,
      });
    plannerData.tasks[plannerData.tasks.indexOf(routine)] = newTask;
  }
  const finished = (checkIn) => checkIn?.status === "done" || checkIn?.status === "mini";
  const closed = (checkIn) => finished(checkIn) || checkIn?.status === "skip";
  function schedule(plannerData, calendarDay, area = "", currentDay = today()) {
    const items = [];
    for (let currentRoutine of plannerData.tasks) {
      let routine =
        calendarDay < currentDay
          ? plannerData.versions[currentRoutine.id]?.find((revision) => calendarDay < revision.before)
              ?.task || currentRoutine
          : currentRoutine;
      const key = routine.id + "@" + calendarDay,
        checkIn = plannerData.logs[key] || {};
      if (
        !occurs(routine, calendarDay) &&
        !finished(checkIn) &&
        !checkIn.held &&
        plannerData.focus?.key !== key
      )
        continue;
      const lifeArea = checkIn.area || routine.area;
      if (area && area !== lifeArea) continue;
      items.push({
        ...routine,
        key,
        date: calendarDay,
        area: lifeArea,
        title: checkIn.title || routine.title,
        time: checkIn.time ?? routine.time,
        log: checkIn,
      });
    }
    return items.sort((firstItem, secondItem) =>
      (firstItem.time || "99").localeCompare(secondItem.time || "99"),
    );
  }
  function choose(items, active, calendarDay, now = new Date()) {
    const open = items.filter((scheduledTask) => !closed(scheduledTask.log) && !scheduledTask.log.held),
      minutes = now.getHours() * 60 + now.getMinutes();
    const current = active && open.find((scheduledTask) => active.key === scheduledTask.key);
    if (current || calendarDay !== formatCalendarDate(now)) return current || open[0];

    const due = open.filter(
      (scheduledTask) => scheduledTask.time && parseClockMinutes(scheduledTask.time) <= minutes,
    );
    return (
      due
        .filter(
          (scheduledTask) => parseClockMinutes(scheduledTask.time) + scheduledTask.minutes + 15 >= minutes,
        )
        .pop() ||
      open.find((scheduledTask) => scheduledTask.time && parseClockMinutes(scheduledTask.time) > minutes) ||
      open.find((scheduledTask) => !scheduledTask.time) ||
      due.pop()
    );
  }

  return { occurs, schedule, choose, revise, repeats, finished, closed };
}
if (typeof module !== "undefined") module.exports = createSchedule;
