"use strict";

const privacy = [
  [
    "Your plan stays on this device",
    "kotsukotsu is an offline planner. It saves the routines, life areas, schedules, steps, completion history, timers, reflections, optional energy labels and preferences you enter in the app’s private storage. It uses them to show your plan, suggest a small step, calculate progress and show story pages.",
  ],
  [
    "What leaves the app",
    "kotsukotsu has no account, advertising, analytics or network permission. The app sends none of your entries or device identifiers to the developer or to third parties. There is no developer copy to recover.",
  ],
  [
    "Reminders",
    "If you opt in, Android handles notifications and alarms on your device. kotsukotsu reads your local clock, time zone and notification settings. It stores reminder times, snoozes and dismissals and reschedules after a restart. Precise timing is optional. Notifications can show names, cues and steps on your phone or connected devices. Use Android’s notification settings to hide previews or turn them off.",
  ],
  [
    "Plans from other apps",
    "Import reads the text or file you choose. You decide which paths, routines and proposed achievements to save. Prompts copy instructions and examples. The routine prompt also includes the date. Anything you send to a chat service follows its privacy policy.",
  ],
  [
    "Journey and sharing",
    "Your profile, roles, support, practice links, evidence and chapter notes are saved locally and included in full backups. Life story uses rules on this device. A copied chapter includes your added words. A portfolio note contains evidence. Shared paths omit evidence, dates and private context. Check free text for identifying details before using the clipboard.",
  ],
  [
    "Copies you make",
    "Export writes a readable, unencrypted JSON file with your plan, settings and notes through Android’s file picker. The app remembers the date of the last export. A storage provider you choose may upload or share that file under its own terms. Pick a private location. Restore reads only the file you select and asks before replacing your plan.",
  ],
  [
    "Keeping and deleting data",
    "The app keeps your saved plan on this device until you replace it, clear app storage or uninstall. Archiving preserves history. To remove a reflection, open it and choose Clear reflection. To remove all local planner data, open Android Settings, choose Apps, kotsukotsu, Storage & cache, then Clear storage. Delete exported files separately wherever you saved them. There is no automatic app backup or sync.",
  ],
  [
    "Privacy questions",
    "For general questions, visit github.com/unkokaeru/kotsukotsu/issues. Reports there are public. Use made-up examples and leave out your schedules, screenshots with personal details and backup files.",
  ],
];
if (typeof module !== "undefined") module.exports = privacy;
