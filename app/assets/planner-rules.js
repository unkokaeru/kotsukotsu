"use strict";
const PlannerRules = (() => {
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
  const finished = (checkIn) => checkIn?.status === "done" || checkIn?.status === "mini";
  const closed = (checkIn) => finished(checkIn) || checkIn?.status === "skip";
  return { icons, finished, closed };
})();
if (typeof module !== "undefined") module.exports = PlannerRules;
