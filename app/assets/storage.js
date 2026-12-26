"use strict";
const native = window.Kotsu;
const storeKey = "kotsukotsu-v1";
const plannerStorage = native
  ? {
      read: () => native.load(),
      write: (text, replacing) => (replacing ? native.restore(text) : native.save(text)),
    }
  : {
      read: () => localStorage.getItem(storeKey),
      write(text) {
        localStorage.setItem(storeKey, text);
        return true;
      },
    };
let plannerState,
  failed = false,
  unreadable = false,
  savedText = "";
try {
  let sourceText = plannerStorage.read();
  savedText = sourceText || "";
  plannerState = sourceText
    ? JSON.parse(sourceText)
    : {
        ...initial(),
        newInstall: true,
      };
  if (sourceText && !validBackup(plannerState)) throw Error("Unknown data format");
  migrateGuide(plannerState);
  if (!sourceText) {
    plannerState.settings.clock24 =
      native?.uses24HourClock?.() ??
      Intl.DateTimeFormat(undefined, {
        hour: "numeric",
      }).resolvedOptions().hour12 === false;
    persist();
  }
} catch (error) {
  failed = unreadable = true;
  plannerState = initial(true);
  migrateGuide(plannerState);
}
function persist(replacing = false) {
  if (unreadable) return false;
  try {
    if (!validBackup(plannerState)) throw Error("Invalid planner state");
    let sourceText = JSON.stringify(plannerState);
    if (new TextEncoder().encode(sourceText).length > 8000000) throw Error("Size");
    if (!plannerStorage.write(sourceText, replacing)) throw Error("Storage");
    savedText = sourceText;
    failed = false;
    return true;
  } catch (error) {
    failed = true;
    plannerState = savedText ? JSON.parse(savedText) : initial(true);
    migrateGuide(plannerState);
    return false;
  }
}
