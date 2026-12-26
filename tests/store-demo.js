// Fictional plan for QA and store screenshots. Restore only on an isolated emulator.
const { initial, today, fromTemplate, addDays, schedule } = require("../app/assets/model.js");
const fileSystem = require("node:fs");
const calendarDay = today(),
  start = addDays(calendarDay, -12);
const plannerData = initial(true);
plannerData.guided = true;
plannerData.settings.clock24 = true;
plannerData.areas[2].name = "Driving theory";
plannerData.areas[4].name = "Café shifts";
plannerData.areas[2].goal = 4;
plannerData.areas[0].goal = 6;
plannerData.areas.push({
  name: "Guitar",
  why: "Play with my sister on Sunday",
  id: "guitar",
  icon: "star",
  goal: 3,
});
plannerData.tasks = [0, 5, 3, 6, 4, 7].map((templateIndex) => fromTemplate(templateIndex, start));
Object.assign(plannerData.tasks[1], {
  title: "Open the café",
  time: "09:00",
  steps: ["Put the chairs out", "Check the till", "Write up the specials"],
  repeat: "weekly",
  days: [1, 2, 4, 6],
});
Object.assign(plannerData.tasks[2], {
  title: "Walk by the river",
  time: "17:30",
});
Object.assign(plannerData.tasks[3], {
  title: "Practise road signs",
  time: "20:30",
  cue: "After I put the kettle on",
  mini: "Look up one sign",
  steps: ["Open my workbook", "Cover the answers", "Try five signs", "Mark one for tomorrow"],
});
Object.assign(plannerData.tasks[4], {
  title: "Ring Gran",
  time: "21:00",
  cue: "After dinner",
  mini: "Send a photo",
  repeat: "weekly",
  days: [2, 5],
});
plannerData.tasks.push({
  ...fromTemplate(1, start),
  title: "Put a wash on",
  time: "",
  steps: ["Empty pockets", "Sort the colours", "Load the machine"],
  cue: "After dinner",
  mini: "Put clothes in the basket",
  repeat: "weekly",
  days: [2, 6],
});
plannerData.tasks.push({
  ...fromTemplate(2, start),
  area: "guitar",
  title: "Practise the chorus",
  time: "18:30",
  steps: ["Tune up", "Play along slowly"],
  mini: "Play the first bar",
  repeat: "weekly",
  days: [1, 3, 6],
});
for (let index = 12; index >= 0; index--) {
  const day = addDays(calendarDay, -index),
    entries = schedule(plannerData, day);
  const number = index ? [0, 3, 2, 4, 1, 0, 4, 3, 4, 2, 3, 1, 4][index] : 3;
  for (let routine of entries.slice(0, number))
    plannerData.logs[routine.key] = {
      status: (index === 2 || index === 6) && routine === entries[0] ? "mini" : "done",
      title: routine.title,
      area: routine.area,
      when: new Date(day + "T" + (routine.time || "12:00") + ":00").getTime(),
    };
}
plannerData.journal[addDays(calendarDay, -2)] = {
  text: "Put the book by the kettle again. That worked.",
  energy: "steady",
};
if (!require("../app/assets/model.js").validBackup(plannerData)) throw Error("Invalid fixture");
fileSystem.writeFileSync(".tools/demo-plan.json", JSON.stringify(plannerData));
