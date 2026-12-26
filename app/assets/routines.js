"use strict";
function createRoutines({ today, parseCalendarDate }) {
  const createIdentifier = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
  const icons = [
    "drop",
    "house",
    "book",
    "heart",
    "case",
    "leaf",
    "star",
    "cup",
    "moon",
    "apple",
    "sun",
    "cat",
  ];
  const starterAreas = [
    ["care", "Self-care", "drop"],
    ["home", "Home", "house"],
    ["study", "Learning", "book"],
    ["people", "Relationships", "heart"],
    ["work", "Work", "case"],
    ["move", "Movement", "leaf"],
  ];
  const templates = [
    [
      "care",
      "Morning reset",
      "08:00",
      8,
      "After I turn off my alarm",
      "Splash water on my face",
      ["Open the curtains", "Brush my teeth", "Wash my face", "Put on fresh clothes"],
    ],
    [
      "home",
      "Reset the kitchen",
      "09:00",
      10,
      "After breakfast",
      "Put one dish in the sink",
      ["Move dishes to the sink", "Wash up", "Wipe the counter"],
    ],
    [
      "study",
      "Study session",
      "14:00",
      25,
      "After I sit at my desk",
      "Open my notes",
      ["Pick one topic", "Write what I remember", "Check my answer"],
    ],
    [
      "move",
      "Take a walk",
      "17:30",
      15,
      "After I close my laptop",
      "Step outside",
      ["Put shoes on", "Walk to the corner", "Choose the way back"],
    ],
    ["people", "Check in with someone", "19:30", 5, "After dinner", "Send a quick hello", []],
    [
      "work",
      "Plan the shift",
      "08:30",
      5,
      "When I clock in",
      "Write one priority",
      ["Check my handover", "List the first job", "Set out what I need"],
    ],
    [
      "study",
      "Certification practice",
      "18:00",
      20,
      "When the kettle boils",
      "Try one question",
      ["Open the practice set", "Answer five questions", "Save one to revisit"],
    ],
    [
      "care",
      "Wind down",
      "21:30",
      15,
      "After I plug in my phone",
      "Dim one light",
      ["Set out tomorrow’s clothes", "Brush my teeth", "Choose a quiet activity"],
    ],
  ];
  function task(area, calendarDay = today()) {
    return {
      id: createIdentifier(),
      area,
      title: "",
      time: "",
      minutes: 10,
      start: calendarDay,
      until: "",
      repeat: "daily",
      every: 2,
      days: [parseCalendarDate(calendarDay).getDay()],
      cue: "",
      steps: [],
      mini: "",
      remind: false,
      lead: 0,
      follow: false,
    };
  }
  function fromTemplate(templateIndex, calendarDay = today()) {
    let [area, title, time, minutes, cue, smallVersion, steps] = templates[templateIndex];
    return {
      ...task(area, calendarDay),
      title,
      time,
      minutes,
      cue,
      mini: smallVersion,
      steps: [...steps],
    };
  }
  function initial(empty = false) {
    return {
      version: 1,
      areas: starterAreas.map(([identifier, name, icon]) => ({
        id: identifier,
        name,
        icon,
        goal: 0,
        why: "",
      })),
      tasks: empty
        ? []
        : templates.slice(0, 5).map((unused, index) => ({
            ...fromTemplate(index),
            sample: true,
          })),
      logs: {},
      journal: {},
      versions: {},
      focus: null,
      settings: {
        alerts: false,
        quiet: true,
        from: "22:00",
        to: "08:00",
        single: false,
        plain: false,
        dark: false,
        large: false,
        story: true,
        clock24: false,
        hideTimer: false,
      },
    };
  }

  return { icons, starterAreas, templates, createIdentifier, task, fromTemplate, initial };
}
if (typeof module !== "undefined") module.exports = createRoutines;
