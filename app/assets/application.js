"use strict";

const findElement = (selector) => document.querySelector(selector);
const escapeMarkup = (plainText) =>
  String(plainText ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );
let tab = "today",
  day = today(),
  lastDay = day,
  mode = "calendar",
  filter = "",
  areaIdentifier = "",
  span = 7,
  modal = "",
  lastFocus,
  undo = null,
  timeout,
  staged = null,
  draft = null;
const page = findElement("#page"),
  tabs = findElement("#tabs"),
  overlay = findElement("#overlay"),
  snack = findElement("#snack");
function notice(text, back = null) {
  clearTimeout(timeout);
  undo = back;
  snack.innerHTML = `<div>${escapeMarkup(text)}${back ? actionButton("undo", "Undo", "text") : ""}</div>`;
  timeout = setTimeout(
    () => {
      snack.innerHTML = "";
      undo = null;
    },
    native?.messageDuration?.(!!back) || (back ? 10000 : 5000),
  );
}
function saveAndClose(notificationText) {
  if (!persist()) {
    render();
    if (modal === "edit") draft = original(draft.id) || draft;
    if (modal === "areaedit")
      draft = plannerState.areas.find((lifeArea) => lifeArea.id === draft.id) || draft;
    return formError(
      "Couldn’t save. Check space on this device and the 8 MB plan limit. Your edits are still here.",
    );
  }
  closeView();
  render();
  if (notificationText) notice(notificationText);
  return true;
}
function commit(notificationText, back) {
  const isValid = persist();
  render();
  if (!isValid) {
    notice("Couldn’t save. Your last saved plan is unchanged.");
    return false;
  }
  if (notificationText) notice(notificationText, back);
  return true;
}
const area = (identifier) =>
  plannerState.areas.find((lifeArea) => lifeArea.id === identifier) || plannerState.areas[0];
const original = (identifier) => plannerState.tasks.find((routine) => routine.id === identifier);
const get = (entryKey) =>
  entryKey ? schedule(plannerState, entryKey.slice(-10)).find((routine) => routine.key === entryKey) : null;
const formatDate = (
  calendarDay,
  options = {
    day: "numeric",
    month: "short",
  },
) => parseCalendarDate(calendarDay).toLocaleDateString("en-GB", options);
const longDate = (calendarDay) =>
  formatDate(calendarDay, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
const clock = (clockTime) =>
  !clockTime
    ? "Anytime"
    : plannerState.settings.clock24
      ? clockTime
      : `${+clockTime.slice(0, 2) % 12 || 12}:${clockTime.slice(3)} ${+clockTime.slice(0, 2) >= 12 ? "pm" : "am"}`;
const repeatDescription = (routine) =>
  ({
    once: formatDate(routine.start, {
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
    daily: "Every day",
    weekly: [1, 2, 3, 4, 5, 6, 0]
      .filter((index) => routine.days.includes(index))
      .map((index) => week[index])
      .join(", "),
    interval: "Every " + routine.every + " days",
    monthly: "Monthly · day " + parseCalendarDate(routine.start).getDate(),
  })[routine.repeat];
const actionButton = (actionName, inner, classNames = "", fieldValue = "", label = "", attributes = "") =>
  `<button type="button" data-action="${actionName}" data-value="${escapeMarkup(fieldValue)}" class="${classNames}" ${label ? `aria-label="${escapeMarkup(label)}"` : ""} ${attributes}>${inner}</button>`;
const iconButton = (actionName, name, label, fieldValue = "", classNames = "") =>
  actionButton(actionName, icon(name), "icon " + classNames, fieldValue, label);
const line = (leadingContent, trailingContent, classNames = "") =>
  `<div class="line ${classNames}">${leadingContent}${trailingContent}</div>`;
const supportingText = (content) => `<div class="supportingText">${content}</div>`;
const title = (headingText, level = 2) => `<h${level}>${escapeMarkup(headingText)}</h${level}>`;
const empty = (text, action = "", imageName = "leaf") =>
  `<div class="empty panel">${sprite(imageName, 36)}<p>${escapeMarkup(text)}</p>${action}</div>`;
const bar = (completed, total) =>
  `<div class="bar"><i style="width:${Math.min(100, total ? (completed * 100) / total : 0)}%"></i></div>`;
const optionMarkup = (choices, selected) =>
  choices
    .map(
      ([value, label]) =>
        `<option value="${escapeMarkup(value)}" ${value === selected ? "selected" : ""}>${escapeMarkup(label)}</option>`,
    )
    .join("");
const areaOptions = (selected) =>
  optionMarkup(
    plannerState.areas.map((lifeArea) => [lifeArea.id, lifeArea.name]),
    selected,
  );
const tag = (text, iconName) =>
  `<span class="tag">${iconName ? icon(iconName, 15) : ""}${escapeMarkup(text)}</span>`;
const heading = (headingText, description, action = iconButton("settings", "gear", "Settings", "", "disc")) =>
  `<header class="heading">${line(title(headingText, 1), action)}${description ? supportingText(escapeMarkup(description)) : ""}</header>`;
function modalView(identifier, headingText, body, classNames = "") {
  if (!modal) lastFocus = document.activeElement;
  if (!["bring", "reviewPlan"].includes(identifier) && typeof planDraft !== "undefined") planDraft = null;
  modal = identifier;
  native?.theme(plannerState.settings.dark, false);
  overlay.innerHTML = `<div id="veil" data-action="outside"><section role="dialog" aria-modal="true" aria-labelledby="sheet-heading" class="sheet ${classNames}"><header>${line(`<h2 tabindex="-1" id="sheet-heading">${escapeMarkup(headingText)}</h2>`, iconButton("close", "close", "Close"))}</header><div class="inner">${body}</div></section></div>`;
  page.inert = true;
  tabs.inert = true;
  findElement("#sheet-heading").focus({
    preventScroll: true,
  });
}
function closeView() {
  planDraft = null;
  modal = "";
  native?.theme(plannerState.settings.dark, tab === "today" && !plannerState.settings.plain);
  overlay.innerHTML = "";
  page.inert = false;
  tabs.inert = false;
  lastFocus?.focus?.({
    preventScroll: true,
  });
}
function ask(headingText, text, actionName, value = "", label = "Confirm") {
  modalView(
    "confirm",
    headingText,
    `<p>${escapeMarkup(text)}</p><div class="actions">${actionButton("close", "Cancel", "soft")}${actionButton(actionName, escapeMarkup(label), "primary", value)}</div>`,
  );
}
function go(to, calendarDay = today()) {
  closeView();
  tab = to;
  day = calendarDay;
  filter = "";
  areaIdentifier = "";
  mode = "calendar";
  page.scrollTop = 0;
  render();
}
function render() {
  let preferences = plannerState.settings;
  document.body.className = [
    preferences.dark ? "dark" : "",
    preferences.large ? "large" : "",
    preferences.plain ? "plain" : "",
  ].join(" ");
  native?.theme(preferences.dark, !modal && tab === "today" && !preferences.plain);
  if (unreadable) {
    page.innerHTML = `<div class="content"><h1>Couldn’t open your plan</h1><p>Your saved file is still here. Export a copy before restoring an earlier backup. If you’ve used a newer version, try updating the app first.</p>${actionButton("export", "Export saved file", "primary wide")}${actionButton("import", "Restore a backup", "soft wide")}</div>`;
    tabs.innerHTML = "";
    return;
  }
  let content =
    tab === "today"
      ? todayPage()
      : tab === "plan"
        ? planner()
        : tab === "areas"
          ? areasPage()
          : progressPage();
  let banner = failed
    ? `<div class="warn" role="alert">Couldn’t save your change. Check free space or the 8 MB limit. ${actionButton("export", "Export saved plan", "text wide")}</div>`
    : "";
  let active = plannerState.focus && get(plannerState.focus.key);
  page.innerHTML =
    banner +
    content +
    (active
      ? actionButton(
          "resume",
          icon("play", 17) + `<b>${escapeMarkup(active.title)}</b><span class="timer"></span>`,
          "running",
        )
      : "");
  if (failed) page.scrollTop = 0;
  tabs.innerHTML = [
    ["today", "home", "Today"],
    ["plan", "calendar", "Plan"],
    ["add", "plus", "Add"],
    ["areas", "areas", "Areas"],
    ["progress", "chart", "Progress"],
  ]
    .map(([identifier, imageName, label]) =>
      identifier === "add"
        ? actionButton("add", icon("plus", 29), "add", "", "Add routine or task")
        : actionButton(
            "nav",
            icon(imageName, 24) + label,
            identifier === tab ? "selected" : "",
            identifier,
            label,
            identifier === tab ? 'aria-current="page"' : "",
          ),
    )
    .join("");
  tick();
}
function weekBar() {
  return `<div class="week">${range(monday(day), 7)
    .map((calendarDay) => {
      let scheduledRoutines = schedule(plannerState, calendarDay),
        count = scheduledRoutines.filter((routine) => finished(routine.log)).length;
      return actionButton(
        "date",
        `<span>${week[parseCalendarDate(calendarDay).getDay()]}</span><b>${parseCalendarDate(calendarDay).getDate()}</b><i class="${count ? "lit" : scheduledRoutines.length ? "dot" : ""}"></i>`,
        calendarDay === day ? "chosen" : calendarDay === today() ? "now" : "",
        calendarDay,
        longDate(calendarDay) + ", " + count + " done",
        calendarDay === day ? 'aria-pressed="true"' : "",
      );
    })
    .join("")}</div>`;
}
function todayPage() {
  const preferences = plannerState.settings,
    now = day === today(),
    label = now
      ? "Today"
      : day === addDays(today(), 1)
        ? "Tomorrow"
        : day === addDays(today(), -1)
          ? "Yesterday"
          : week[parseCalendarDate(day).getDay()] + " " + parseCalendarDate(day).getDate();
  const head = `<header class="sky">
        ${line(`<strong class="brand">${sprite("leaf", 23)} kotsukotsu</strong>`, `<div class="row journeyTools">${preferences.hideJourney ? "" : actionButton("journey:Paths", sprite(plannerState.journey?.avatar || "cat", 22) + "Journey", "glass journeyJump", "", "Your journey")}${iconButton("settings", "gear", "Settings", "", "glass")}</div>`)}
        ${actionButton("calendar", `<h1>${label}${icon("down", 22)}</h1><span>${longDate(day)}</span>`, "dateTitle", "", "Choose date")}
    </header>`;
  let items = schedule(plannerState, day),
    count = items.filter((scheduledTask) => finished(scheduledTask.log)).length,
    total = items.filter((scheduledTask) => scheduledTask.log.status !== "skip").length;
  let chosen = now ? choose(items, plannerState.focus, day) : null;
  let rest = items.filter(
      (scheduledTask) =>
        scheduledTask !== chosen && !closed(scheduledTask.log) && (!now || !scheduledTask.log.held),
    ),
    done = items.filter((scheduledTask) => closed(scheduledTask.log));
  let low = now && lightToday(chosen);
  const labelRight = `<div class="row">${total ? `<b class="counter">${count} / ${total} done</b>` : ""}${iconButton("view", "sliders", "Day options")}</div>`;
  let starter = plannerState.tasks.length && plannerState.tasks.every((routine) => routine.sample);
  const dayHeading = starter
    ? actionButton("samples", title("Starter plan") + icon("down", 17), "starter", "", "Manage starter plan")
    : title("Day plan");
  let markup = line(dayHeading, labelRight, "dayhead") + (total ? bar(count, total) : "");
  if (!now) markup += actionButton("date", icon("left", 15) + "Back to today", "text", today());
  if (now && pace() !== "auto")
    markup += actionButton("pace", dayPaces[pace()][0] + " · Change pace", "text");
  else if (low) markup += actionButton("pace", "Light day · small steps first", "text");
  if (!items.length)
    markup += empty(
      now ? "Nothing planned for today." : "Nothing planned for this day.",
      actionButton("add", "Add to this day", "primary"),
      "sun",
    );
  if (chosen) markup += nextCard(chosen, low);
  if (now) markup += heldList();
  if (now && !chosen && items.length && !items.some((routine) => routine.log.held))
    markup += empty(
      count ? "That’s the last one for today." : "No more routines today.",
      actionButton("journal", "Reflect on today", "soft", day),
      "cat",
    );
  if (oneAtATime() && now && chosen)
    markup +=
      (pace() === "rest" ? fixedToday(items, chosen) : "") +
      actionButton("showall", icon("steps", 18) + "Show the whole day", "soft wide");
  else {
    if (rest.length) markup += `<div class="list">${rest.map((routine) => itemRow(routine)).join("")}</div>`;
    if (done.length)
      markup += `<h3 class="section">Checked in</h3><div class="list">${done.map((routine) => itemRow(routine)).join("")}</div>`;
  }
  if (day <= today()) {
    let journalEntry = plannerState.journal[day];
    markup += actionButton(
      "journal",
      icon("journal", 22) +
        `<span>${journalEntry?.text ? escapeMarkup(journalEntry.text) : "How’s your day going?"}</span>` +
        icon("right", 18),
      "reflect",
      day,
    );
  }
  if (!starter && plannerState.tasks.some((routine) => routine.sample))
    markup += actionButton("samples", "Edit or clear starter routines", "text wide");
  return head + weekBar() + `<div class="content daybody">${now ? coach() : ""}${markup}</div>`;
}
function nextCard(routine, low) {
  const lifeArea = area(routine.area),
    active = plannerState.focus?.key === routine.key;
  let step =
    low && routine.mini
      ? routine.mini
      : routine.steps.find((unused, index) => !routine.log.steps?.includes(index)) || routine.cue;
  return `<article class="next">
        ${line(`<span class="eyebrow">${sprite("star", 19)} ${active ? "In focus" : "Up next"}</span>`, iconButton("detail", "more", "Routine options", routine.key))}
        ${actionButton("detail", badge(lifeArea.icon) + `<div class="grow"><h3>${escapeMarkup(routine.title)}</h3>${supportingText(icon("clock", 15) + clock(routine.time) + " · " + routine.minutes + " min")}</div>`, "feature", routine.key)}
        ${low && routine.mini ? actionButton("tiny", icon("check", 17) + "Count small version · " + escapeMarkup(routine.mini), "smallAction mini", routine.key) : step ? `<div class="cue">${icon("arrow", 17)} <span>${escapeMarkup(step)}</span></div>` : ""}
        <div class="actions">${actionButton(active ? "resume" : "start", icon("play", 16) + (active ? "Resume" : "Start"), "primary", routine.key)}${actionButton("toggle", icon("check", 19) + "Done", "outline", routine.key, "Mark " + routine.title + " done")}</div>
    </article>`;
}
function itemRow(routine) {
  let lifeArea = area(routine.area),
    skip = routine.log.status === "skip",
    done = finished(routine.log);
  let info = skip
    ? "Skipped"
    : routine.log.status === "mini"
      ? "Small step"
      : clock(routine.time) + " · " + routine.minutes + " min";
  return `<div class="item ${done || skip ? "done" : ""}">${actionButton("detail", badge(lifeArea.icon) + `<div class="grow"><b>${escapeMarkup(routine.title)}</b>${supportingText(escapeMarkup(routine.date === today() && pace() === "light" && lightToday(routine) && !done && !skip && routine.mini ? info + " · " + routine.mini : info) + (routine.remind ? icon("bell", 14) : ""))}</div>`, "itemMain", routine.key)}
    ${routine.date > today() ? iconButton("detail", "right", "View " + routine.title, routine.key) : actionButton("toggle", `<span>${done ? icon("check", 17) : skip ? icon("repeat", 16) : ""}</span>`, "tick", routine.key, (done || skip ? "Reopen " : "Mark done ") + routine.title, `aria-pressed="${done}"`)}</div>`;
}
function taskRow(routine) {
  return actionButton(
    "edit",
    badge(area(routine.area).icon) +
      `<div class="grow"><b>${escapeMarkup(routine.title)}</b>${supportingText((routine.archived ? "Archived · " : routine.paused ? "Paused · " : "") + repeatDescription(routine) + " · " + clock(routine.time))}</div>` +
      icon("right", 18),
    "itemMain wide",
    routine.id,
  );
}
function month() {
  const first = day.slice(0, 8) + "01";
  const days = range(monday(first), daysBetween(monday(first), addDays(first, 31)) > 35 ? 42 : 35);
  return `<section class="month panel">
        ${line(
          iconButton("month", "left", "Previous month", "-1"),
          actionButton(
            "jump",
            formatDate(day, {
              month: "long",
              year: "numeric",
            }) + icon("down", 16),
            "bold",
          ) + iconButton("month", "right", "Next month", "1"),
        )}
        <div class="grid7">${[1, 2, 3, 4, 5, 6, 0].map((index) => `<small>${week[index]}</small>`).join("")}
        ${days
          .map((calendarDay) => {
            let scheduledRoutines = schedule(plannerState, calendarDay, filter);
            return actionButton(
              "date",
              parseCalendarDate(calendarDay).getDate() +
                `<i class="${scheduledRoutines.some((routine) => finished(routine.log)) ? "lit" : scheduledRoutines.length ? "dot" : ""}"></i>`,
              day === calendarDay
                ? "chosen"
                : calendarDay === today()
                  ? "now"
                  : calendarDay.slice(0, 7) === day.slice(0, 7)
                    ? ""
                    : "muted",
              calendarDay,
              longDate(calendarDay) +
                " · " +
                scheduledRoutines.length +
                " planned" +
                (scheduledRoutines.some((routine) => finished(routine.log)) ? ", has check-ins" : ""),
              `aria-pressed="${calendarDay === day}"`,
            );
          })
          .join("")}</div></section>`;
}
function planner() {
  const calendar = mode === "calendar",
    items = schedule(plannerState, day, filter);
  let tasks = plannerState.tasks.filter((routine) => !filter || routine.area === filter),
    activeRoutines = tasks.filter((routine) => !routine.archived),
    archivedRoutines = tasks.filter((routine) => routine.archived);
  const segment = `<div class="segment">${actionButton("mode", "Calendar", calendar ? "on" : "", "calendar", "", `aria-pressed="${calendar}"`)}${actionButton("mode", "Routines", !calendar ? "on" : "", "routines", "", `aria-pressed="${!calendar}"`)}</div>`;
  const selector = `<select id="filter" aria-label="Filter by area"><option value="">All areas</option>${areaOptions(filter)}</select>`;
  let markup = calendar
    ? month() +
      line(
        title(
          formatDate(day, {
            weekday: "short",
            day: "numeric",
            month: "short",
          }),
        ),
        actionButton("date", "Today", "text", today()),
        "section",
      ) +
      (items.length
        ? `<div class="list">${items.map(itemRow).join("")}</div>`
        : empty("No plans here yet.", actionButton("add", "Add to this day", "soft")))
    : actionButton("bring", icon("plus", 17) + "Import a plan", "soft wide importShortcut") +
      line(title("All routines"), actionButton("templates", "Templates", "text"), "section") +
      (activeRoutines.length
        ? `<div class="list">${activeRoutines.map(taskRow).join("")}</div>`
        : empty("No routines in this view.", actionButton("add", "Add routine", "soft"))) +
      (archivedRoutines.length
        ? `<details><summary>Archived (${archivedRoutines.length})</summary>${archivedRoutines.map(taskRow).join("")}</details>`
        : "");
  return `<div class="content">${heading("Plan", "")}${segment}${selector}${markup}</div>`;
}
function areasPage() {
  const begin = monday(today());
  if (areaIdentifier) {
    let lifeArea = area(areaIdentifier),
      tasks = plannerState.tasks.filter((routine) => routine.area === lifeArea.id && !routine.archived),
      result = results(plannerState, begin, today(), lifeArea.id);
    return `<div class="content">${line(actionButton("allareas", icon("left", 18) + "All areas", "text"), iconButton("areaedit", "edit", "Edit area", lifeArea.id))}
        <div class="areahead">${badge(lifeArea.icon)}${title(lifeArea.name, 1)}${supportingText(escapeMarkup(lifeArea.why))}</div>
        ${stats(result, "This week")}${comparison(result.done, results(plannerState, addDays(begin, -7), addDays(today(), -7), lifeArea.id).done, "Same days last week")}${lifeArea.goal ? `<div class="panel goal">Weekly goal · ${result.done} of ${lifeArea.goal}${bar(result.done, lifeArea.goal)}</div>` : ""}
        ${line(title("Routines"), actionButton("add", icon("plus", 18) + "Add", "text"), "section")}
        ${tasks.length ? `<div class="list">${tasks.map(taskRow).join("")}</div>` : empty("Choose something that matters in this area.", actionButton("add", "Create routine", "primary"), lifeArea.icon)}
        ${history(results(plannerState, addDays(today(), -27), today(), lifeArea.id).entries)}</div>`;
  }
  return `<div class="content">${heading("Life areas", "Your week so far", iconButton("areaedit", "plus", "New area", "", "disc"))}<div class="areaList">${plannerState.areas
    .map((lifeArea) => {
      let progress = results(plannerState, begin, today(), lifeArea.id),
        number = plannerState.tasks.filter(
          (routine) => !routine.archived && !routine.paused && routine.area === lifeArea.id,
        ).length;
      return actionButton(
        "area",
        badge(lifeArea.icon) +
          `<div class="grow"><h3>${escapeMarkup(lifeArea.name)}</h3>${supportingText(number + " active · " + progress.done + (lifeArea.goal ? " / " + lifeArea.goal : "") + " done")}${lifeArea.goal ? bar(progress.done, lifeArea.goal) : ""}</div>` +
          icon("right", 18),
        "area panel",
        lifeArea.id,
      );
    })
    .join("")}</div>${actionButton("areaedit", icon("plus", 18) + "New area", "soft wide")}</div>`;
}
const story = [
  [
    0,
    "The first morning",
    "An arrow points out of the valley. Sumi, a cat in a red scarf, sits facing the other way. When you sit down too, she moves over to share the sun.",
  ],
  [
    1,
    "Something in the grass",
    "Sumi taps your shoe. Between two daisies lies a tiny brass key with a tag that reads ‘For rainy days’. She lets you carry it.",
  ],
  [
    3,
    "A box under the bridge",
    "The key turns once. Inside the little wooden box are a spool of red thread, a blunt needle and a map with a tear right through the river.",
  ],
  [
    7,
    "A new river",
    "You stitch the paper together. The river on the map now winds a little differently. Sumi follows it with one paw, all the way to an orchard.",
  ],
  [
    12,
    "Windfalls",
    "Under the oldest apple tree is a picnic table, set for two. Sumi climbs into a basket of warm apples. You’ll have to carry them in your pockets.",
  ],
  [
    20,
    "The night train",
    "At dusk, a little train pulls up. The conductor accepts two apples for a ticket. Sumi has a season pass.",
  ],
  [
    35,
    "An old address",
    "You find a postcard in the seat pocket. Someone has drawn the valley in green pencil. On the back, in very small writing, is your name.",
  ],
  [
    50,
    "Home by the long way",
    "The train circles back. You tuck the postcard behind the signpost. Sumi turns the arrow towards home, where a light has been left on for you.",
  ],
];
function stats(progress, headingText) {
  return `<section class="panel stats"><b>${headingText}</b><div>${[
    [progress.done, "Done"],
    [progress.small, "Small steps"],
    [progress.days, "Active days"],
  ]
    .map(([statistic, label]) => `<span><strong>${statistic}</strong>${label}</span>`)
    .join("")}</div></section>`;
}
function history(entries) {
  return entries.length
    ? `<h2 class="section">Recent activity</h2><div class="list">${entries
        .sort(
          (earlierEntry, laterEntry) =>
            laterEntry[0].slice(-10).localeCompare(earlierEntry[0].slice(-10)) ||
            (laterEntry[1].when || 0) - (earlierEntry[1].when || 0),
        )
        .slice(0, 12)
        .map(([entryKey, checkIn]) =>
          actionButton(
            "dateFromHistory",
            badge(area(checkIn.area).icon) +
              `<div class="grow"><b>${escapeMarkup(checkIn.title)}</b>${supportingText(formatDate(entryKey.slice(-10)) + " · " + (checkIn.status === "mini" ? "Small step" : "Done"))}</div>` +
              icon("right", 16),
            "itemMain wide",
            entryKey.slice(-10),
          ),
        )
        .join("")}</div>`
    : "";
}
function comparison(currentCount, previous, label) {
  if (!previous) return "";
  return `<div class="comparison">${escapeMarkup(label)} · ${previous} done${currentCount === previous ? " · Same count" : currentCount > previous ? " · " + (currentCount - previous) + " more this time" : " · " + (previous - currentCount) + " fewer this time"}</div>`;
}
function pattern(identifier) {
  let routine = original(identifier);
  if (!routine) return;
  const calendarDay = today(),
    days = range(addDays(calendarDay, -27), 28);
  const cells = days.map((recordDate) => {
    const scheduledRoutine = schedule(plannerState, recordDate).find(
      (candidate) => candidate.id === identifier,
    );
    return {
      date: recordDate,
      status: scheduledRoutine ? scheduledRoutine.log.status || "open" : "off",
    };
  });
  const counts = (key) => cells.filter((cell) => cell.status === key).length;
  const done = counts("done") + counts("mini"),
    previous = results(plannerState, addDays(calendarDay, -55), addDays(calendarDay, -28)).entries.filter(
      ([taskKey]) => taskKey.startsWith(identifier + "@"),
    ).length;
  const labels = {
    off: "Unscheduled",
    skip: "Skipped",
    open: "Open",
    done: "Done",
    mini: "Small step",
  };
  let message = counts("mini")
    ? "You did the small version " + counts("mini") + (counts("mini") === 1 ? " time." : " times.")
    : counts("open") > 2 && !routine.mini
      ? "What would a two-minute version of this look like? Add one in Edit routine."
      : done
        ? "What helped you get started?"
        : "Tap a day to review your schedule or tick off an earlier routine.";
  modalView(
    "pattern",
    routine.title,
    `<h3>Last 28 days</h3>${supportingText(formatDate(days[0]) + " – " + formatDate(calendarDay))}
        <div class="pattern">${cells
          .slice(0, 7)
          .map((cell) => `<small>${week[parseCalendarDate(cell.date).getDay()]}</small>`)
          .join("")}
        ${cells.map((cell) => actionButton("dateFromHistory", parseCalendarDate(cell.date).getDate(), "p-" + cell.status, cell.date, formatDate(cell.date) + ", " + labels[cell.status])).join("")}</div>
        <div class="tags">${Object.keys(labels)
          .map((status) => `<span class="tag p-${status}">${labels[status]} · ${counts(status)}</span>`)
          .join("")}</div>
        <p>${done} done including small steps</p>${comparison(done, previous, "Previous 28 days")}
        <p class="inset">${escapeMarkup(message)}</p>${actionButton("edit", "Edit routine", "soft wide", identifier)}`,
  );
}
function progressPage() {
  let start = addDays(today(), 1 - span),
    progress = results(plannerState, start, today()),
    dates = range(start, span),
    all = results(plannerState, "", today()).done;
  let current = story.filter(([threshold]) => all >= threshold).at(-1),
    next = story.find(([threshold]) => threshold > all);
  let values = dates.map(
      (calendarDay) => progress.entries.filter(([taskKey]) => taskKey.endsWith(calendarDay)).length,
    ),
    maximum = Math.max(1, ...values);
  let notes = dates.filter((calendarDay) => plannerState.journal[calendarDay]).reverse();
  let chapter = plannerState.settings.story
    ? actionButton(
        "story",
        sprite("cat", 42) +
          `<div class="grow"><small>Sumi’s trail · ${all} all-time</small><h3>${current[1]}</h3>${supportingText(next ? `${next[0] - all} more until the next page` : "All pages found")}</div>` +
          icon("right", 18),
        "panel story",
      )
    : "";
  return `<div class="content">${heading("Progress", "Totals include small steps.")}${plannerState.settings.hideJourney ? "" : JourneyView.entry()}${chapter}
    <div class="segment">${[7, 28].map((dayCount) => actionButton("span", "Last " + dayCount + " days", dayCount === span ? "on" : "", dayCount, "", `aria-pressed="${dayCount === span}"`)).join("")}</div>
    ${stats(progress, formatDate(start) + " – " + formatDate(today()))}
    ${comparison(progress.done, results(plannerState, addDays(start, -span), addDays(start, -1)).done, "Previous " + span + " days")}
    <section class="panel plot"><h3>Routines done</h3><div class="columns ${span === 28 ? "dense" : ""}">
    ${span === 28 ? values.map((completedCount) => `<i aria-hidden="true" style="height:${4 + (76 * completedCount) / maximum}px"></i>`).join("") : values.map((completedCount, index) => actionButton("dateFromHistory", `<i style="height:${4 + (76 * completedCount) / maximum}px">${span === 7 && completedCount ? `<b>${completedCount}</b>` : ""}</i>${span === 7 ? week[parseCalendarDate(dates[index]).getDay()] : ""}`, "", dates[index], formatDate(dates[index]) + " · " + completedCount + " done")).join("")}</div>
    ${
      span === 28
        ? line(supportingText(formatDate(start)), supportingText("Today")) +
          `<details><summary>Daily totals</summary>${dates
            .map((calendarDay, index) =>
              actionButton(
                "dateFromHistory",
                line(escapeMarkup(longDate(calendarDay)), values[index] + " done"),
                "wide dayTotal",
                calendarDay,
              ),
            )
            .reverse()
            .join("")}</details>`
        : ""
    }</section>
    <h2 class="section">By area</h2><div class="panel breakdown">${plannerState.areas
      .map((lifeArea) => {
        let part = results(plannerState, start, today(), lifeArea.id);
        return actionButton(
          "area",
          sprite(lifeArea.icon, 24) +
            `<div class="grow">${line(escapeMarkup(lifeArea.name), `<b>${part.done}</b>`)}${bar(part.done, progress.done)}</div>`,
          "wide",
          lifeArea.id,
        );
      })
      .join("")}</div>
    ${line(title("Reflections"), actionButton("journal", "Add note", "text", today()), "section")}
    ${notes.length ? notes.map((calendarDay) => actionButton("journal", `<b>${formatDate(calendarDay)} · ${plannerState.journal[calendarDay].energy || "Note"}</b>${supportingText(escapeMarkup(plannerState.journal[calendarDay].text))}`, "panel note", calendarDay)).join("") : supportingText("Jot down what made starting easier or harder.")}
    ${history(progress.entries)}</div>`;
}
