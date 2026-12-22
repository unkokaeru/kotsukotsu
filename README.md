# kotsukotsu · 1.1.0

An offline Android planner for days when starting is harder than knowing what needs doing. One routine can have a usual version, a small version and a series of steps. Every life area can have its own schedule and weekly goal.

**[Download the personal APK](https://github.com/unkokaeru/kotsukotsu/releases/latest/download/kotsukotsu-personal.apk)** · [Releases and checksums](https://github.com/unkokaeru/kotsukotsu/releases) · [Searchable guide](docs/Field-guide.html) · [Printable guide](output/pdf/kotsukotsu-field-guide.pdf) · [Tests](docs/TESTING.md) · [Artwork](docs/ART.md)

| Today | Focus | Progress |
| --- | --- | --- |
| ![A plan in the Android emulator](play/phone/01-today.png) | ![Timer and the next step](play/phone/02-focus-step.png) | ![A week of routines](play/phone/05-progress.png) |

## On your Pixel

<a href="https://github.com/unkokaeru/kotsukotsu/releases/latest/download/kotsukotsu-personal.apk"><img src="docs/download.png" alt="Download the latest personal APK" width="225"></a>

1. Sign in to GitHub in the browser that opens the link. A private release can show a 404 if that browser has no access. Scan the code or use the download link above.
2. Open **kotsukotsu-personal.apk** in Files. Choose **Update** to keep your existing personal plan. Uninstalling clears your data. [Google’s Pixel instructions](https://support.google.com/pixelphone/answer/7391672?hl=en) explain the installation prompt.
3. Open **kotsukotsu**. The personal app uses **app.kotsukotsu.personal** and works offline on Android 9 or later with an up-to-date System WebView. An older app labelled **kotsukotsu test** stores data separately. Use Settings → Export in that app and Restore in the personal edition if you want to transfer the entire history. A restore replaces the destination plan.

## Bring your week with you

Open **Import a plan** from setup or Settings. Choose a [JSON file](docs/plan-example.json) or paste a reply. If you're starting from scratch, tap **Copy prompt** and paste it into a chat service you trust. The prompt has today's local date, instructions and examples. You decide what information to give that service. The app has no connection to it.

- **Check the dates.** Times follow the phone's clock. Look at the review notes before saving. They appear only during review. Expand Details for cues, steps and smaller versions. Optional items and extensions start unchecked.
- **Pick the routines.** An existing match in the same area with the same name, time and repeating days keeps its steps. A later end date can offer a separate continuation. A new time adds another routine. Overlap warnings cover the coming week, future weekly or daily starts and dated errands. Review overnight or complex calendar conflicts yourself.
- **Tap Add.** You can remove untouched examples during review. Your existing history, settings and reflections stay in place. New individual alerts start off. Use **Undo** immediately, or **Settings → Manage previous imports** later to remove unused additions. Edited routines, logged activity and the current timer are protected.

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
- The app draws on research about planning, attention, prospective memory, habits, starting and switching, motivation, sensory preferences and feedback. It has not been clinically evaluated. The [field guide](docs/Field-guide.html) covers 252 decisions and 72 references. The [original design overview](docs/DESIGN.md) remains available for comparison.

## Build and maintain

The [Android workflow](.github/workflows/android.yml) checks main and pull requests with a disposable signing key. For an update, increment the version code and name in the manifest, merge into main, then push the matching version tag, for example `v1.1.0`. A tag runs the model and import tests, verifies the commit belongs to main and signs with the encrypted repository secret `PERSONAL_KEYSTORE_B64`. It checks the original certificate and publishes an APK, checksum and reusable QR to GitHub Releases. Installing the update remains a choice on the phone.

Run **./build.ps1 -Personal** for a compatible local update with the original signing key. For an isolated build on a clean checkout, use **./build.ps1 -Personal -DisposableKey**. Run **./build.ps1** in PowerShell from this directory. It uses project-local Corretto 17, Android SDK Platform 36 and Build Tools 36.0.0. Missing build tools are downloaded on first use. The build compiles resources with aapt2, Java with javac and D8, aligns the APK and verifies its signature. No Android Studio or Gradle setup is needed.

Keep **.signing/prototype.jks** private and backed up separately for compatible local updates. It is a development key using a conventional test password. The separate [Play materials](play/Release.md) are archived here. This workflow only distributes the personal edition through GitHub. See [Android’s signing guidance](https://developer.android.com/studio/publish/app-signing).

The Java shell lives in [app/src/app/kotsukotsu](app/src/app/kotsukotsu). The interface, data model, original symbols, artwork, Nunito font and its licence live in [app/assets](app/assets). The [test guide](docs/TESTING.md) lists repeatable checks. Use **node docs/handbook/build.js** to regenerate both guide editions from the entries in docs/handbook. The optional Windows emulator uses the SDK, system image and virtual device already prepared on this computer.

