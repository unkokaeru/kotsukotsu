"use strict";

function field(label, identifier, value = "", type = "text", attributes = "", hint = "") {
  return `<label class="field">${escapeMarkup(label)}<input name="${identifier}" type="${type}" value="${escapeMarkup(value)}" ${attributes}>${hint ? supportingText(escapeMarkup(hint)) : ""}</label>`;
}
function selectField(label, identifier, options) {
  return `<label class="field">${escapeMarkup(label)}<select name="${identifier}">${options}</select></label>`;
}
function check(identifier, label, on, hint = "") {
  return `<label class="switch"><div class="grow">${escapeMarkup(label)}${hint ? supportingText(escapeMarkup(hint)) : ""}</div><input type="checkbox" name="${identifier}" ${on ? "checked" : ""}></label>`;
}
const submit = (buttonLabel) =>
  `<button type="submit" class="primary wide">${escapeMarkup(buttonLabel)}</button>`;
const form = (identifier, markup, label = "Save") =>
  `<form id="${identifier}" autocomplete="off">${markup}<p class="error" role="alert" hidden></p>${submit(label)}</form>`;
const formError = (text) => {
  let element = findElement(".error");
  element.hidden = false;
  element.textContent = text;
  element.scrollIntoView({
    block: "center",
  });
};
function showTemplates() {
  modalView(
    "templates",
    "Pick a starting point",
    supportingText("Change any part before saving.") +
      `<div class="list">${templates.map(([lifeArea, title, time, minutes], index) => actionButton("template", badge(area(lifeArea).icon) + `<div class="grow"><b>${escapeMarkup(title)}</b>${supportingText(minutes + " min · " + escapeMarkup(area(lifeArea).name))}</div>` + icon("right", 20), "itemMain wide", index)).join("")}</div>`,
  );
}
function weekdayPicker(routine) {
  return `<div id="weekdays" role="group" aria-label="Days of the week" ${routine.repeat === "weekly" ? "" : "hidden"}><div class="field">Days of the week</div><div class="days">${[1, 2, 3, 4, 5, 6, 0].map((weekday) => `<label><input type="checkbox" aria-label="${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][weekday]}" name="days" value="${weekday}" ${routine.days.includes(weekday) ? "checked" : ""}><span>${week[weekday].slice(0, 2)}</span></label>`).join("")}</div></div>`;
}
function newDay() {
  return tab === "today" || tab === "plan" ? day : today();
}
function taskEditor(routine = null) {
  let edit = routine && original(routine.id);
  draft = routine || task(areaIdentifier || filter || plannerState.areas[0].id, newDay());
  routine = draft;
  let repeat = selectField(
    "Repeat",
    "repeat",
    optionMarkup(
      [
        ["daily", "Daily"],
        ["weekly", "Choose weekdays"],
        ["interval", "Every few days"],
        ["monthly", "Monthly"],
        ["once", "Just once"],
      ],
      routine.repeat,
    ),
  );
  let weekdayChoices = weekdayPicker(routine);
  const backupHint = editingHint(routine);
  let body =
    (edit
      ? backupHint + actionButton("pattern", icon("chart", 16) + "Routine history", "text", routine.id)
      : line(
          actionButton("templates", sprite("star", 17) + "Use a template", "text"),
          actionButton("once", "Just once", "text"),
        )) +
    field(
      "What will you do?",
      "title",
      routine.title,
      "text",
      'required maxlength="80" placeholder="e.g. Study for my exam"',
    ) +
    selectField("Life area", "area", areaOptions(routine.area)) +
    `<div class="pair">${field("Time · optional", "time", routine.time, "time")}${field("Minutes", "minutes", routine.minutes, "number", 'min="1" max="1440" required inputmode="numeric"')}</div>` +
    repeat +
    weekdayChoices +
    `<div id="interval">${field("Repeat every N days", "every", routine.every, "number", 'min="1" max="365" inputmode="numeric" required')}</div>
        <div class="pair">${field("Start date", "start", routine.start, "date", 'min="1900-01-01" max="2199-12-31" required')}<div id="until">${field("End · optional", "until", routine.until, "date", 'max="2199-12-31"')}</div></div>
        <div id="monthly">${supportingText("Shorter months use their last day.")}</div>
        <h3 class="section">Make it easier to start</h3>
        ${field("Start cue", "cue", routine.cue, "text", 'maxlength="160" placeholder="After I make my coffee…"')}
        ${plannerState.settings.hideJourney ? "" : field("Skill · optional", "skill", routine.skill || "", "text", 'maxlength="60" placeholder="e.g. Playing piano"', "Matching skill names combine practice across routines and paths.")}
        ${field("Small version", "mini", routine.mini, "text", 'maxlength="160" placeholder="Read a single paragraph"', "You can count this on a light day.")}
        <label class="field">Steps · one per line<textarea name="steps" rows="3" maxlength="3000" placeholder="Open my notes&#10;Review one page&#10;Try a practice question">${escapeMarkup(routine.steps.join("\n"))}</textarea></label>
        ${check("remind", "Remind me", routine.remind, "At the scheduled time, outside quiet hours.")}
        <div id="alertOptions"><div role="status" id="muted"></div>${selectField(
          "Transition warning",
          "lead",
          optionMarkup(
            [
              [0, "None"],
              [5, "5 minutes before"],
              [10, "10 minutes before"],
              [15, "15 minutes before"],
              [30, "30 minutes before"],
            ],
            routine.lead,
          ),
        )}${check("follow", "One follow-up", routine.follow, "15 minutes later if still open.")}${supportingText("Android can delay alerts. Manage quiet hours in Settings.")}</div>`;
  const controls = edit
    ? `<div class="actions">${!routine.archived ? actionButton("pauseTask", routine.paused ? "Resume schedule" : "Pause schedule", "soft", routine.id) : ""}${actionButton("archive", routine.archived ? "Restore" : "Archive", "soft", routine.id)}</div>`
    : "";
  modalView(
    "edit",
    edit ? "Edit routine" : "New routine",
    form("taskForm", body, edit ? "Save changes" : "Add to plan") + controls,
  );
  updateEditor();
}
function editingHint(routine) {
  return supportingText(
    routine.archived
      ? "Archived. Restore to return it to your plan."
      : routine.paused
        ? "Paused. Resume to schedule again."
        : "Edits apply from today. Past check-ins stay in your history.",
  );
}
function quietNote(routine, preferences = plannerState.settings) {
  if (!routine.remind || !routine.time || !preferences.quiet) return "";
  if (inQuiet(preferences, routine.time)) return "Quiet hours mute this reminder.";
  const muted = [];
  if (
    +routine.lead &&
    inQuiet(preferences, formatClockMinutes((1440 + parseClockMinutes(routine.time) - routine.lead) % 1440))
  )
    muted.push("the advance warning");
  if (
    routine.follow &&
    inQuiet(preferences, formatClockMinutes((parseClockMinutes(routine.time) + 15) % 1440))
  )
    muted.push("the follow-up");
  return muted.length ? "Quiet hours mute " + muted.join(" and ") + "." : "";
}
function quietList() {
  const form = findElement("#settingsForm");
  if (!form) return;
  const preferences = Object.fromEntries(new FormData(form));
  const muted = plannerState.tasks.filter(
    (routine) =>
      !routine.archived &&
      !routine.paused &&
      (!routine.until || routine.until >= today()) &&
      (routine.repeat !== "once" || routine.start >= today()) &&
      quietNote(routine, preferences),
  );
  findElement("#mutedList").innerHTML =
    preferences.alerts && muted.length
      ? `<p class="inset">Quiet hours will silence some alerts for ${muted.map((routine) => escapeMarkup(routine.title)).join(", ")}.</p>`
      : "";
}
function updateEditor() {
  let editorForm = findElement("#taskForm");
  if (!editorForm) return;
  const repetition = editorForm.elements.repeat.value;
  findElement("#weekdays").hidden = repetition !== "weekly";
  findElement("#interval").hidden = repetition !== "interval";
  editorForm.elements.every.disabled = repetition !== "interval";
  findElement("#until").hidden = repetition === "once";
  findElement("#monthly").hidden = repetition !== "monthly";
  findElement("#alertOptions").hidden = !editorForm.elements.remind.checked;
  const warning = quietNote(Object.fromEntries(new FormData(editorForm)));
  findElement("#muted").innerHTML = warning ? `<p class="inset">${warning}</p>` : "";
}
function saveTask(data) {
  const formValues = Object.fromEntries(data),
    days = data.getAll("days").map(Number),
    routine = draft,
    old = original(routine.id);
  let steps = formValues.steps
    .split("\n")
    .map((stepText) => stepText.trim())
    .filter(Boolean);
  if (!formValues.title.trim()) return formError("Give this routine a name.");
  if (formValues.repeat === "weekly" && !days.length) return formError("Pick at least one day.");
  if (formValues.repeat !== "once" && formValues.until && formValues.until < formValues.start)
    return formError("The end date needs to be on or after the start.");
  if (formValues.remind && !formValues.time) return formError("Choose a time for this reminder.");
  if (formValues.remind && inQuiet(plannerState.settings, formValues.time))
    return formError(
      "This time falls in quiet hours. Change the time, turn off the reminder or adjust quiet hours in Settings.",
    );
  if (steps.length > 30 || steps.some((stepText) => stepText.length > 160))
    return formError("Use up to 30 steps of 160 characters each.");
  let editedRoutine = {
    ...routine,
    ...(formValues.skill === undefined
      ? {}
      : {
          skill: formValues.skill.trim(),
        }),
    title: formValues.title.trim(),
    area: formValues.area,
    start: formValues.start,
    time: formValues.time,
    minutes: +formValues.minutes,
    until: formValues.repeat === "once" ? "" : formValues.until,
    repeat: formValues.repeat,
    days,
    every: +formValues.every || 2,
    cue: formValues.cue.trim(),
    mini: formValues.mini.trim(),
    steps,
    remind: !!formValues.remind,
    lead: +formValues.lead,
    follow: !!formValues.follow,
    sample: false,
  };
  if (old) {
    revise(plannerState, old, editedRoutine);
    for (let [entryKey, checkIn] of Object.entries(plannerState.logs)) {
      if (!entryKey.startsWith(routine.id + "@") || entryKey.slice(-10) < today() || finished(checkIn))
        continue;
      if (old.time !== editedRoutine.time) delete checkIn.time;
      if (JSON.stringify(old.steps) !== JSON.stringify(editedRoutine.steps)) delete checkIn.steps;
    }
    if (
      plannerState.focus?.key.startsWith(routine.id + "@") &&
      !occurs(editedRoutine, plannerState.focus.key.slice(-10))
    )
      plannerState.focus = null;
  } else plannerState.tasks.push(editedRoutine);
  const enable = editedRoutine.remind && (!plannerState.settings.alerts || !native?.allowed());
  if (editedRoutine.remind && !old?.remind) plannerState.settings.alerts = true;
  const clash =
    editedRoutine.time &&
    schedule(plannerState, editedRoutine.start).find(
      (candidate) =>
        candidate.id !== editedRoutine.id &&
        candidate.time &&
        !closed(candidate.log) &&
        occurs(editedRoutine, editedRoutine.start) &&
        parseClockMinutes(candidate.time) < parseClockMinutes(editedRoutine.time) + editedRoutine.minutes &&
        parseClockMinutes(editedRoutine.time) < parseClockMinutes(candidate.time) + candidate.minutes,
    );
  if (tab === "plan" && mode === "calendar" && !old) {
    day = editedRoutine.start;
    filter = "";
  }
  if (tab === "today" && !old && !occurs(editedRoutine, day)) {
    tab = "plan";
    day = editedRoutine.start;
    page.scrollTop = 0;
  }
  if (tab === "plan" && filter && filter !== editedRoutine.area) filter = "";
  if (
    !saveAndClose(
      clash ? "Time overlaps with " + clash.title : old ? "Routine updated" : "Added to your plan",
    )
  )
    return;
  if (enable) promptAlerts();
}
function areaEditor(identifier) {
  let lifeArea = identifier
    ? area(identifier)
    : {
        id: createIdentifier(),
        name: "",
        why: "",
        goal: 0,
        icon: "star",
      };
  draft = lifeArea;
  let body =
    field(
      "Name",
      "name",
      lifeArea.name,
      "text",
      'required maxlength="48" placeholder="e.g. Café shifts, driving test"',
    ) +
    field(
      "Why it matters · optional",
      "why",
      lifeArea.why,
      "text",
      'maxlength="160" placeholder="What do I want to make time for?"',
    ) +
    field(
      "Weekly goal · optional",
      "goal",
      lifeArea.goal || "",
      "number",
      'min="0" max="999" inputmode="numeric" placeholder="No target"',
      "Small versions count too. Weeks start on Monday.",
    ) +
    `<div class="field">Symbol</div><div class="symbolGrid" role="radiogroup" aria-label="Symbol">${icons.map((imageName) => `<label><input aria-label="${imageName}" type="radio" name="icon" value="${imageName}" ${imageName === lifeArea.icon ? "checked" : ""}>${badge(imageName)}<span class="symbolName">${imageName}</span></label>`).join("")}</div>`;
  modalView(
    "areaedit",
    identifier ? "Edit area" : "New area",
    form("areaForm", body, identifier ? "Save changes" : "Create area"),
  );
}
function parkingNote() {
  modalView(
    "parking",
    "Save a thought",
    form(
      "parkForm",
      supportingText("Leave a note in today’s reflection. Your timer will keep its current state.") +
        `<label class="field">Come back to…<textarea name="text" rows="4" required maxlength="300" placeholder="After this, remember to…"></textarea></label>`,
      "Save & return",
    ),
  );
}
function journal(calendarDay) {
  draft = calendarDay;
  let journalEntry = plannerState.journal[calendarDay] || {
    text: "",
    energy: "",
  };
  let body = `<div class="field">Energy today</div><div class="energy" role="radiogroup" aria-label="Energy today">${[
    ["low", "Low", "moon"],
    ["steady", "Steady", "leaf"],
    ["high", "High", "sun"],
  ]
    .map(
      ([energyLevel, name, imageName]) =>
        `<label><input type="radio" name="energy" value="${energyLevel}" ${energyLevel === journalEntry.energy ? "checked" : ""}><span>${sprite(imageName, 24)}${name}</span></label>`,
    )
    .join("")}</div>
    ${supportingText("Low energy puts the small version first for this day.")}
    <label class="field">What helped or got in the way?<textarea name="text" rows="5" maxlength="2000" placeholder="A note for future me…">${escapeMarkup(journalEntry.text)}</textarea></label>`;
  modalView(
    "journal",
    longDate(calendarDay),
    form("journalForm", body, "Save reflection") +
      (plannerState.journal[calendarDay]
        ? actionButton("clearJournal", "Clear reflection", "text wide", calendarDay)
        : ""),
  );
}
function exportDate() {
  const calendarDay = native?.lastExport?.();
  return calendarDay
    ? "Last export on this phone · " +
        formatDate(calendarDay, {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
    : "No backup exported from this phone yet.";
}
function settings() {
  let preferences = plannerState.settings;
  let body = `${actionButton("guide", icon("steps", 20) + "Guided setup & tour", "soft wide")}${actionButton("bring", icon("plus", 18) + "Import a plan", "outline wide")}${supportingText("Choose a routine or journey file, paste a plan or copy a prompt.")}<h3 class="section">Comfort</h3>${check("single", "One thing at a time", preferences.single, "Hide the rest of today’s list while you focus.")}
    ${check("plain", "Simpler visuals", preferences.plain, "Remove scenery and simplify icons.")}
    ${check("hideJourney", "Hide Journey", preferences.hideJourney, "Hide Journey on Today and Progress, including XP messages. Your records stay saved.")}
    ${check("story", "Sumi’s trail", preferences.story, "Read another page as you finish routines.")}
    ${check("large", "Larger text", preferences.large)}
    ${check("dark", "Dark theme", preferences.dark)}
    ${check("clock24", "24-hour clock", preferences.clock24)}
    ${check("hideTimer", "Hide countdown", preferences.hideTimer, "Keep the focus timer running without showing seconds.")}
    <h3 class="section">Notifications</h3>${returnControls(preferences)}
    ${check("alerts", "Routine & timer alerts", preferences.alerts, "Use the reminders you set on routines and alert when focus time ends.")}
    <div id="channelStatus">${channelStatus()}</div>
    ${native ? `<div id="exact">${timing()}</div>` : ""}
    ${check("quiet", "Quiet hours", preferences.quiet, "Suppress alerts during this time.")}
    <div class="pair">${field("From", "from", preferences.from, "time", "required")}${field("To", "to", preferences.to, "time", "required")}</div><div id="mutedList" role="status"></div>`;
  modalView(
    "settings",
    "Settings",
    form("settingsForm", body, "Save settings") +
      `<h3 class="section">Your data</h3>
    ${supportingText("Saved on this device. Backups include routines, journeys, evidence and notes in plain text. Keep them private.")}
    ${native ? `<p id="lastExport" class="supportingText">${exportDate()}</p>` : ""}
    <div class="actions">${actionButton("export", "Export", "soft")}${actionButton("import", "Restore", "soft")}</div>
    ${plannerState.tasks.some((routine) => routine.importBatch) ? actionButton("imports", "Manage previous imports", "soft wide") : ""}
    ${plannerState.tasks.some((routine) => routine.sample) ? actionButton("samples", "Manage starter routines", "text wide") : ""}
    <details class="policy"><summary>Privacy policy</summary><h3>kotsukotsu privacy policy</h3>${privacy.map(([headingText, paragraph]) => title(headingText, 3) + `<p>${escapeMarkup(paragraph)}</p>`).join("")}</details>
    <details class="policy"><summary>Typeface & licence</summary><pre>${escapeMarkup(native?.fontLicence?.() || "Nunito · Copyright 2014 The Nunito Project Authors · SIL Open Font License 1.1")}</pre></details>
    <p class="supportingText">kotsukotsu${native ? " · " + escapeMarkup(native.version()) + "<br>" + escapeMarkup(native.packageId()) : ""}</p>`,
  );
  quietList();
}
function timing() {
  return native.exact()
    ? supportingText("Precise alarm access is available.")
    : supportingText("For time-sensitive reminders, you can allow Alarms & reminders in Android.") +
        actionButton("precision", "Set up precise timing", "text");
}
function promptAlerts() {
  if (!native) return notice("System alerts need the Android app");
  if (!plannerState.settings.alerts) return notice("Turn on reminders in Settings to receive alerts");
  if (!native.allowed()) native.request();
}
function showDayOptions() {
  let preferences = plannerState.settings;
  modalView(
    "dayOptions",
    "Day options",
    (day === today() ? actionButton("pace", "Shape today · " + dayPaces[pace()][0], "outline wide") : "") +
      form(
        "viewForm",
        check("single", "One thing at a time", preferences.single, "Show just the next routine on Today.") +
          check("plain", "Simpler visuals", preferences.plain, "Hide scenery and simplify icons."),
      ) +
      (day <= today() ? actionButton("journal", "Add a reflection", "text wide", day) : ""),
  );
}
function detail(taskKey) {
  const routine = get(taskKey);
  if (!routine) return notice("This routine has changed");
  const lifeArea = area(routine.area),
    past = routine.date < today(),
    future = routine.date > today(),
    done = finished(routine.log),
    skip = routine.log.status === "skip",
    active = plannerState.focus?.key === taskKey;
  const light = routine.date === today() && lightToday(routine);
  const muted = quietNote(routine);
  let body = `<div class="feature">${badge(lifeArea.icon)}<div class="grow"><b>${escapeMarkup(lifeArea.name)}</b>${supportingText(formatDate(routine.date) + " · " + clock(routine.time) + " · " + routine.minutes + " min")}</div></div>
        <div class="tags">${tag(repeatDescription(routine), "repeat")}${routine.remind ? tag(!routine.time ? "No time set" : !plannerState.settings.alerts || !native?.allowed() ? "Alerts off" : inQuiet(plannerState.settings, routine.time) ? "Muted" : "Reminder on", "bell") : ""}</div>${muted ? supportingText(muted) : ""}
        ${routine.cue ? `<p class="inset">${escapeMarkup(routine.cue)}</p>` : ""}`;
  if (done || skip)
    body +=
      `<h3>${skip ? "Skipped" : routine.log.status === "mini" ? "Small version done" : "Completed"}</h3>` +
      actionButton("toggle", "Reopen", "soft wide", taskKey);
  else {
    if (routine.log.held)
      body +=
        actionButton("start", "Resume paused task", "primary wide", taskKey) +
        actionButton("releaseHold", "Leave open without timer", "text wide", taskKey);
    else if ((!past && !future) || active)
      body += actionButton(
        active ? "resume" : "start",
        icon("play", 17) + (active ? "Return to focus" : "Start focus"),
        "primary wide",
        taskKey,
      );
    if (!past && !future && !routine.log.held)
      body += actionButton(
        "holdTask",
        active ? "Pause & set aside" : "Set aside for later",
        "soft wide",
        taskKey,
      );
    if (!future) body += actionButton("toggle", icon("check", 19) + "Mark done", "outline wide", taskKey);
    if (!future && !past && !active && !routine.log.held && routine.minutes > 2)
      body += actionButton("short", "Try just 2 minutes", "text wide", taskKey);
    if (!future && routine.mini)
      body += actionButton(
        "tiny",
        `<div class="grow"><b>${light ? "Light day" : "Small version"}</b>${supportingText(escapeMarkup(routine.mini))}</div>` +
          icon("check"),
        "smallAction",
        taskKey,
        "Count small version " + routine.mini,
      );
    body += checklist(routine, false);
    body += `<div class="actions">${!past ? actionButton("reschedule", icon("clock", 17) + "Move", "soft", taskKey) : ""}${actionButton("skip", icon("skip", 16) + "Skip once", "soft", taskKey)}</div>`;
  }
  body += `<div class="actions">${actionButton("pattern", icon("chart", 16) + "History", "text", routine.id)}${actionButton("edit", icon("edit", 16) + "Edit routine", "text", routine.id)}</div>`;
  modalView("detail", routine.title, body);
}
function move(taskKey) {
  let routine = get(taskKey);
  draft = routine;
  modalView(
    "move",
    "Move this occurrence",
    form(
      "moveForm",
      supportingText(
        "Other dates keep their usual schedule. Moving to another day creates a one-off task there.",
      ) +
        field("Date", "date", routine.date, "date", `required min="${today()}" max="2199-12-31"`) +
        field("Time", "time", routine.time, "time") +
        (routine.date === today()
          ? `<div class="actions">${[10, 30, 60].map((delayMinutes) => actionButton("later", "+" + delayMinutes + " min", "soft", delayMinutes)).join("")}</div>`
          : ""),
      "Move",
    ),
  );
}
function checklist(routine, focus) {
  if (!routine.steps.length) return "";
  return `<div class="steps">${routine.steps
    .map((textValue, index) => {
      let done = routine.log.steps?.includes(index);
      return actionButton(
        focus ? "focusStep" : "step",
        `<span>${done ? icon("check", 16) : index + 1}</span>${escapeMarkup(textValue)}`,
        done ? "marked" : "",
        routine.key + "|" + index,
        textValue,
        `aria-pressed="${!!done}"`,
      );
    })
    .join("")}</div>`;
}
function showStory() {
  const total = results(plannerState, "", today()).done;
  let pages = story.filter(([count]) => total >= count).reverse();
  modalView(
    "story",
    "Sumi’s trail",
    `<div class="scene"></div>${pages.map(([count, headingText, chapterText]) => `<article class="chapter">${supportingText(count ? `${count} done` : "Prologue")}${title(headingText, 3)}<p>${escapeMarkup(chapterText)}</p></article>`).join("")}`,
  );
}
function submitGuideTask({ data, formValues }) {
  return saveGuideTask(formValues, data.getAll("days").map(Number));
}
function submitGuidePrompt({ formValues }) {
  return finishGuide(formValues);
}
function submitTaskForm({ data }) {
  return saveTask(data);
}
function submitAreaForm({ formValues }) {
  if (!formValues.name.trim()) return formError("Give the area a name.");
  if (
    plannerState.areas.some(
      (lifeArea) =>
        lifeArea.id !== draft.id && lifeArea.name.toLowerCase() === formValues.name.trim().toLowerCase(),
    )
  )
    return formError("That name is already in use.");
  delete draft.importBatch;
  Object.assign(draft, {
    name: formValues.name.trim(),
    why: formValues.why.trim(),
    goal: +formValues.goal,
    icon: formValues.icon,
  });
  if (!plannerState.areas.includes(draft)) plannerState.areas.push(draft);
  areaIdentifier = draft.id;
  saveAndClose("Saved");
}
function submitSettingsForm({ form, formValues }) {
  if (formValues.quiet && formValues.from === formValues.to)
    return formError("Choose different start and end times.");
  if (formValues.daily && inQuiet(formValues, formValues.dailyAt))
    return formError("Choose a daily nudge outside quiet hours.");
  for (const element of form.elements)
    if (element.name && !element.disabled)
      plannerState.settings[element.name] = element.type === "checkbox" ? element.checked : element.value;
  if (saveAndClose("Saved") && form.id === "settingsForm") requestChannels();
}
function submitParkForm({ formValues }) {
  if (!formValues.text.trim()) return formError("Add a quick note first.");
  const calendarDay = today(),
    journalEntry = plannerState.journal[calendarDay] || {
      energy: "",
      text: "",
    };
  const more = [journalEntry.text, formValues.text.trim()].filter(Boolean).join("\n");
  if (more.length > 2000) return formError("Today’s reflection is full. Shorten the note to fit.");
  plannerState.journal[calendarDay] = {
    ...journalEntry,
    text: more,
  };
  if (saveAndClose("")) showFocus();
  return;
}
function submitJournalForm({ formValues }) {
  if (!formValues.energy && !formValues.text.trim())
    return formError("Choose an energy level or add a note.");
  plannerState.journal[draft] = {
    text: formValues.text.trim(),
    energy: formValues.energy || "",
  };
  saveAndClose("Saved");
}
function submitJumpForm({ formValues }) {
  day = formValues.date;
  saveAndClose("");
}
function submitMoveForm({ formValues }) {
  const routine = draft;
  if (routine.remind && formValues.time && inQuiet(plannerState.settings, formValues.time))
    return formError(
      "Quiet hours would mute this reminder. Change the time or clear it to move without an alert.",
    );
  if (formValues.date === routine.date) (plannerState.logs[routine.key] ??= {}).time = formValues.time;
  else {
    const sourceRoutine = original(routine.id);
    let moved = {
      ...sourceRoutine,
      id: createIdentifier(),
      repeat: "once",
      time: formValues.time,
      start: formValues.date,
      until: "",
      remind: !!formValues.time && sourceRoutine.remind,
      sample: false,
    };
    plannerState.tasks.push(moved);
    plannerState.logs[moved.id + "@" + formValues.date] = {
      steps: routine.log.steps || [],
    };
    if (routine.log.held && formValues.date <= today())
      plannerState.logs[moved.id + "@" + formValues.date].held = routine.log.held;
    plannerState.logs[routine.key] = {
      ...routine.log,
      status: "skip",
    };
    delete plannerState.logs[routine.key].held;
    if (plannerState.focus?.key === routine.key) plannerState.focus = null;
    day = formValues.date;
  }
  saveAndClose("Saved");
}
const formHandlers = {
  guideTask: submitGuideTask,
  guidePrompt: submitGuidePrompt,
  taskForm: submitTaskForm,
  areaForm: submitAreaForm,
  settingsForm: submitSettingsForm,
  viewForm: submitSettingsForm,
  parkForm: submitParkForm,
  journalForm: submitJournalForm,
  jumpForm: submitJumpForm,
  moveForm: submitMoveForm,
  paceForm: ({ form }) => savePace(form),
  journeyForm: ({ form }) => JourneyView.save(form),
};
function saveForm(event) {
  const form = event.target;
  if (!Object.hasOwn(formHandlers, form.id)) return;
  event.preventDefault();
  const data = new FormData(form);
  return formHandlers[form.id]({ form, data, formValues: Object.fromEntries(data) });
}
