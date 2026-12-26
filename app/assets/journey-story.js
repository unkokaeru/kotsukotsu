"use strict";
function createJourneyStory({
  navigation,
  facts,
  currentJourney,
  journeyButton,
  display,
  count,
  periodName,
  group,
  row,
  displayWhen,
}) {
  function book() {
    const journeyFacts = facts(),
      data = currentJourney();
    const dates = [
      ...journeyFacts.logs.map((checkIn) => checkIn.day),
      ...journeyFacts.wins
        .filter((achievement) => achievement.when !== "undated")
        .map((achievement) => achievement.when),
      ...Object.keys(plannerState.journal),
      ...Object.keys(data.chapters).filter((calendarDay) => calendarDay !== "undated"),
      today(),
    ];
    const years = [...new Set(dates.map((calendarDay) => calendarDay.slice(0, 4)))].sort().reverse();
    if (journeyFacts.wins.some((milestone) => milestone.when === "undated") || data.chapters.undated)
      years.push("undated");
    if (
      !navigation.period ||
      !years.includes(navigation.period === "undated" ? navigation.period : navigation.period.slice(0, 4))
    )
      navigation.period = todayYear();
    const year = navigation.period === "undated" ? navigation.period : navigation.period.slice(0, 4);
    const months = [
      ...new Set(
        dates
          .filter((calendarDay) => calendarDay.startsWith(year) && calendarDay.length >= 7)
          .map((calendarDay) => calendarDay.slice(0, 7)),
      ),
    ]
      .sort()
      .reverse();
    if (navigation.period.length > 4 && !months.includes(navigation.period)) navigation.period = year;
    const periodFacts = Journey.facts(plannerState, today(), navigation.period),
      lines = Journey.prose(plannerState, navigation.period, today());
    const notes = Object.keys(plannerState.journal)
      .filter((calendarDay) => calendarDay.startsWith(navigation.period) && calendarDay <= today())
      .sort()
      .reverse();
    const energy = notes.filter((calendarDay) => plannerState.journal[calendarDay].energy);
    const low = energy.filter((calendarDay) => plannerState.journal[calendarDay].energy === "low");
    const checkDays = new Set(
      periodFacts.logs.filter((checkIn) => checkIn.small).map((checkIn) => checkIn.day),
    );
    const snapshot =
      low.length >= 3
        ? `<p class="inset">On ${low.filter((calendarDay) => checkDays.has(calendarDay)).length} of the ${low.length} days you marked low energy, you recorded a small version. ${journeyButton("Light", "Review today’s lighter options", "text wide")}</p>`
        : "";
    display(
      "Life story",
      `<div class="journeyPeriods">${selectField(
        "Year",
        "journeyYear",
        menu(
          years.map((selectedYear) => [selectedYear, selectedYear === "undated" ? "Undated" : selectedYear]),
          year,
        ),
      )}${selectField(
        "Chapter",
        "journeyMonth",
        menu(
          [
            [year, year === "undated" ? "Undated" : "Whole year"],
            ...months.map((calendarDay) => [
              calendarDay,
              formatDate(calendarDay + "-01", {
                month: "long",
              }),
            ]),
          ],
          navigation.period,
        ),
      )}</div>
            <article class="panel journeyPaper"><div class="eyebrow">${count(periodFacts.days.length, "active day")} · ${count(periodFacts.wins.length, "milestone")}</div>
            ${title(periodName(navigation.period))}${lines.length ? lines.map((checkIn) => `<p>${escapeMarkup(checkIn)}</p>`).join("") : `<p>Your check-ins and dated milestones will write this chapter. You can start with a memory of your own.</p>`}
            ${journeyButton("Memory", data.chapters[navigation.period] ? "Edit my words" : "Add my own words", "outline wide")}</article>
            ${supportingText("Written on your device from recorded dates. Edits and undo update the story. Journal entries stay separate.")}
            ${lines.length ? journeyButton("CopyStory", "Preview chapter to copy", "text wide") : ""}${snapshot}
            ${
              periodFacts.wins.length
                ? title("Milestones", 3) +
                  group(
                    periodFacts.wins
                      .slice()
                      .reverse()
                      .map((milestone) =>
                        row(
                          "Quest",
                          milestone.id,
                          milestone.name,
                          displayWhen(milestone.when) + " · " + milestone.path,
                        ),
                      )
                      .join(""),
                  )
                : ""
            }
            ${
              periodFacts.days.length
                ? `<details><summary>Days in this chapter</summary>${group(
                    periodFacts.days
                      .slice()
                      .reverse()
                      .map((calendarDay) =>
                        row("Day", calendarDay, longDate(calendarDay), "Review the saved day", "sun"),
                      )
                      .join(""),
                  )}</details>`
                : ""
            }
            ${notes.length ? `<details><summary>Reflections · ${notes.length}</summary>${notes.map((calendarDay) => journeyButton("Note", longDate(calendarDay), "text wide", calendarDay)).join("")}</details>` : ""}`,
    );
    findElement('[name="journeyYear"]').onchange = (event) => {
      navigation.period = event.target.value;
      book();
    };
    findElement('[name="journeyMonth"]').onchange = (event) => {
      navigation.period = event.target.value;
      book();
    };
  }
  const todayYear = () => today().slice(0, 4);
  const menu = (items, value) => optionMarkup(items, value);
  return { book };
}
