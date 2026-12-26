"use strict";
function readBackup(sourceText) {
  staged = null;
  try {
    const backupData = JSON.parse(sourceText);
    if (backupData?.format === PlanTransfer.format && !unreadable) {
      importPlan();
      return readPlan(sourceText);
    }
    if (new TextEncoder().encode(sourceText).length > 8000000 || !validBackup(backupData)) throw Error();
    backupData.focus = null;
    staged = backupData;
    ask(
      "Replace local data?",
      `This backup contains ${backupData.areas.length} areas and ${backupData.tasks.length} routines. Restoring replaces all current plans, settings and history. Active timers stop.${backupData.settings.alerts || backupData.settings.card || backupData.settings.daily ? " This plan uses reminders. Android may ask for permission." : ""}`,
      "restore",
      "",
      "Restore",
    );
  } catch {
    notice("This isn’t a valid kotsukotsu backup.");
  }
}
function backup(write) {
  if (native) return native.backup(write);
  const element = document.createElement(write ? "a" : "input");
  if (write) {
    element.href = URL.createObjectURL(
      new Blob([savedText], {
        type: "application/json",
      }),
    );
    element.download = "kotsukotsu-" + today() + ".json";
    setTimeout(() => URL.revokeObjectURL(element.href), 10000);
  } else {
    element.type = "file";
    element.accept = "application/json";
    element.onchange = async () => {
      if (element.files.length) readBackup(await element.files[0].text());
    };
  }
  element.click();
}
