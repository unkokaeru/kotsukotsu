# kotsukotsu · 1.0.0

An offline Android planner for days when starting is harder than knowing what needs doing. One routine can have a usual version, a small version and a series of steps. Every life area can have its own schedule and weekly goal.

**[Install a fresh personal copy](dist/kotsukotsu-fresh.apk)** · [Update the original test app](dist/kotsukotsu.apk) · **[Start the Windows emulator](Try%20on%20Windows.cmd)** · [Searchable design guide](docs/Field-guide.html) · [Printable edition](output/pdf/kotsukotsu-field-guide.pdf) · [Testing record](docs/TESTING.md) · [Artwork](docs/ART.md)

The personal APK appears as **kotsukotsu** and uses its own storage under **app.kotsukotsu.personal**. Its first installation opens guided setup. You can keep the old test copy. Turn off its reminders if you no longer use it. For future personal updates, use **./build.ps1 -Personal** with the same local signing key. Reinstalling that APK over the personal edition preserves its data.

**[Google Play release guide](play/Release.md)** · [Store kit ZIP](dist/kotsukotsu-play-kit.zip) · [Signed upload bundle](dist/kotsukotsu.aab) · [Store copy](play/listing.txt) · [Privacy page](play/privacy.html) · [Build checksums](dist/SHA256.txt)

| Today | Focus | Progress |
| --- | --- | --- |
| ![A plan in the Android emulator](play/phone/01-today.png) | ![Timer and the next step](play/phone/02-focus-step.png) | ![A week of routines](play/phone/05-progress.png) |

## Updating from 0.1.0 or 0.2.0

Open the new APK on your phone and choose **Update**. Do not uninstall the old version. The package and signing certificate are unchanged. You can export first for an extra copy of your history. Your current data stays on the device. If you have finished setup, you can carry on with your plan. The Play edition has a separate ID. To move from a local install, export first, restore into the Play edition, check your history and turn off duplicate notifications. Find it again under **Settings → Guided setup & tour**.

## On your Pixel

1. Copy **dist/kotsukotsu.apk** to the phone using USB file transfer or your usual private transfer method. This is the only file needed.
2. Open the APK in Files. If Android asks, review the prompt and allow this source for the installation. You can revoke that permission afterwards. Keep Play Protect on. [Google’s Pixel installation guidance](https://support.google.com/pixelphone/answer/7391672?hl=en) covers app sources and warnings.
3. Launch **kotsukotsu test**. The store build will appear separately as **kotsukotsu**. It requires Android 9 or newer with a current Android System WebView. No account or network connection is needed.

## On this Windows computer

Double-click **Try on Windows.cmd** in this folder. Keep the project and its local **.tools** directory together. The launcher starts a dedicated Android 15 virtual device named Kotsu, installs the APK and opens the app. A first start can take a minute. Close the emulator window when finished. Its local data persists. Your Pixel and the emulator keep separate histories.

## A first week

- **Pick one real situation.** Choose a template or **Write my own**. The setup gives you a first physical step, an easier version, an area and a time. On a fresh start, one saved routine replaces the untouched examples. If you have checked in or changed the plan, the new routine is added alongside it. Choose **Explore first** to try examples. Tap any title and then **Edit routine** to change it.
- **Give it a home.** In **Areas**, tap **+** to create something specific, such as “Café shifts”, “Studio work” or “Driving qualification”. Choose a symbol, a reason and an optional weekly target. Add a routine from inside that area.
- **Define the first physical action.** For “Study for certification”, try a cue of “After I put the kettle on”, a small version of “Answer one practice question”, and three steps of “Open the practice set”, “Try five questions” and “Mark one to revisit”. Enter one step per line.
- **Try a hard day.** Tap the question at the end of Today and record low energy. The small version comes forward. Tap the sliders beside the day count for one routine at a time. The gear also offers simpler visuals, a hidden countdown, larger text, dark appearance and a story switch.
- **Try a transition.** Tap the routine title or the three dots. Start with two minutes, or start the regular timer. You can pause, add five minutes, park a thought in today’s reflection or move an occurrence. Checking a step never finishes the whole routine by itself.
- **Review once.** Open **Progress** for seven or 28 days. Tap an area to see its week. Tap a routine and choose **History** for a 28-day view. A small version is one check-in and is also identified separately. The area bars show shares of logged check-ins. Skips leave the day’s denominator. A blank day carries no penalty.

## Reminders

| [Guided setup](docs/screens/welcome-final.png) | [Reminder choices](docs/screens/reminders-final.png) | [Silent card](docs/screens/card-final.png) |
| --- | --- | --- |
| ![Choose one routine](docs/screens/welcome-final.png) | ![Choose reminders](docs/screens/reminders-final.png) | ![Start directly from Android](docs/screens/card-final.png) |

**Try the Up next card first.** It is one silent, changing notification. The body opens details. Start goes straight to focus. Completing an item updates the card in place. It disappears during quiet hours and when the plan is clear. Hide today suppresses just the card until the next local date. On supported Android versions swiping it away also hides it. You can re-enable it in Settings. Android ultimately controls visibility and channel behaviour.

**Daily nudge** is a separate optional fallback. Pick a time when you can usually act. It only prompts if there is an open item, no check-in yet and no focus session. A nearby scheduled alert can suppress it. Try switching to that prompt if the silent card becomes easy to overlook. The **Routine & timer alerts** switch is independent of these two features.

**Per-routine reminders** are optional. Set a time and turn on **Remind me** for that routine. You can add a transition warning and one follow-up. A notification opens that exact occurrence. **In 10 min** replaces its remaining prompts with a snooze.

In **Settings**, enable the options you want and allow notifications in Android. On supported devices you can allow precise timing through **Alarms & reminders**. Otherwise Android can batch delivery. Quiet hours default to 10 pm through 8 am and suppress alerts, including focus timers. Important limitations are described in the [platform notes](docs/DESIGN.md#platform-decisions). Do not rely on this planner for safety-critical alarms.

## Data and limits

- Data stays on the installation until you choose **Settings → Export**. Uninstalling or clearing Android app data deletes it. Export before changing devices. Backups are plain JSON, including notes, with an 8 MB size limit. Store them privately. **Restore** previews the counts, replaces the local state on confirmation and stops any active timer.
- There is no cloud sync or external calendar integration. The app uses local dates and Monday-starting weeks. A routine occurs at most once per date. Make separate routines for morning and evening. A monthly rule uses the last available day when necessary.
- **Plan → Routines** controls repeating rules. Pause or archive without erasing earlier check-ins. Moving to another date creates a one-off and skips the source date. Editing a routine changes its current and future schedule. Check-ins are self-reports. Missed days and low counts are not a diagnosis.
- The app draws on research about planning, attention, prospective memory, habits, starting and switching, motivation, sensory preferences and feedback. It has not been clinically evaluated. The [field guide](docs/Field-guide.html) covers 240 decisions and 72 references. The [original design overview](docs/DESIGN.md) remains available for comparison.

## Build and maintain

Run **./build.ps1** in PowerShell from this directory. It uses project-local Corretto 17, Android SDK Platform 36 and Build Tools 36.0.0. Missing build tools are downloaded on first use. The build compiles resources with aapt2, Java with javac and D8, aligns the APK and verifies its signature. No Android Studio or Gradle setup is needed.

Keep **.signing/prototype.jks** private and backed up separately for compatible local updates. It is a development key using a conventional test password. Run **./play.ps1** to create a separate Play bundle with a dedicated password-protected upload key. Follow [the release checklist](play/Release.md) to back up the key before submission. See [Android’s signing guidance](https://developer.android.com/studio/publish/app-signing).

The Java shell lives in [app/src/app/kotsukotsu](app/src/app/kotsukotsu). The interface, data model, original symbols, artwork, Nunito font and its licence live in [app/assets](app/assets). The [test guide](docs/TESTING.md) lists repeatable checks. Use **node docs/handbook/build.js** to regenerate both guide editions from the entries in docs/handbook. The optional Windows emulator uses the SDK, system image and virtual device already prepared on this computer.

