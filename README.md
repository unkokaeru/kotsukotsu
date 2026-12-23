# kotsukotsu

An offline Android planner for routines, schedules and small steps. Pick a first action, write down a smaller version for a hard day, and see how often you return to it. A missed day never resets your progress.

**[Download kotsukotsu.apk](https://github.com/unkokaeru/kotsukotsu/releases/latest/download/kotsukotsu.apk)** · [Release notes and checksums](https://github.com/unkokaeru/kotsukotsu/releases) · [Privacy](PRIVACY.md) · [Design guide](output/pdf/kotsukotsu-field-guide.pdf)

| Getting started | Today | Focus | Progress |
| --- | --- | --- | --- |
| ![Start empty, try examples or import a plan](docs/screens/getting-started.png) | ![A day's plan with one routine in front](docs/screens/today.png) | ![The next step and a focus timer](play/phone/02-focus-step.png) | ![Check-ins over a week](play/phone/05-progress.png) |

## Install on Android

<a href="https://github.com/unkokaeru/kotsukotsu/releases/latest/download/kotsukotsu.apk"><img align="right" src="docs/download.png" alt="Scan to download the latest Android APK" width="154"></a>

1. Use [the APK link](https://github.com/unkokaeru/kotsukotsu/releases/latest/download/kotsukotsu.apk) or scan the QR code. You need Android 9 or later and an up-to-date Android System WebView. The interface is in English. No account is required.
2. Open **kotsukotsu.apk** in Files. Android may ask you to allow installs from that source. Review the prompt and switch that permission off again afterwards if you wish. [Android installation help](https://support.google.com/android/answer/9457058)
3. Already have kotsukotsu? Choose **Update** to keep your data. Uninstalling erases the plan stored on the phone. For a separate copy, go to **Settings → Export** before updating.

The GitHub release includes the same file under an older name for existing QR codes. Install just one. Devices with the early **kotsukotsu test** build can transfer data with Export and Restore.

<br clear="right">

## Try one routine

Choose **Write my own**, pick an example, or tap **Start empty** for a blank day. **Try examples** opens a practice plan with five routines. You can revisit setup in **Settings → Guided setup & tour**.

For a weekly practice session, try **Play the chorus** on Tuesday and Saturday. Your first step might be **Pick up the guitar**. Set a two-minute timer when getting started feels hard. On a busy day, **Play one chord** can count as a small version. Both kinds of check-in appear in Progress.

- **Today** shows the next routine. Tap its title to edit, move or skip it. One-at-a-time mode keeps the rest of the list out of view.
- **Plan** holds recurring routines and one-off dates. Set a time or leave an item open. Each routine can occur once per day.
- **Areas** can separate two jobs, study, home and relationships. Each has its own optional weekly goal.
- **Progress** shows the past seven or 28 days. Skipped routines leave the daily count. A blank day carries no penalty.

In Focus, use **Pause & set aside** if you need to switch tasks. Resume from Today. **Finish session** asks what you did. When the clock reaches zero you can keep going, count a small version or leave the task open. For a lighter day, open the sliders on Today and choose **Shape today**.

## Your journey

Tap **Journey** on Today or open your profile in Progress. Choose one of eight starter projects or make your own.

| Profile | Degree project | Practice | Life story |
| --- | --- | --- | --- |
| ![Profile, current title and XP](docs/screens/journey.png) | ![A degree broken into years and assessments](docs/screens/tree.png) | ![The practice meter and skill breakdown](docs/screens/practice.png) | ![A chapter drawn from saved events](docs/screens/life-story.png) |

- **Practice** earns 10 XP per full or small check-in. Completing an unlinked step with no children also earns 10 XP. Tap the meter for details. Stone through Mythril show how much practice you’ve logged here. Time away never reduces XP.
- **Skills** group practice across routines and paths with the same skill name. A single check-in can support multiple projects and counts once in your overall XP.
- **Projects** can have up to 2,000 items each. Open any unfinished item and choose **Break into steps**. Paste a list, open a step, then subdivide it again. Search the entire outline or follow the next step. Target dates stay private.
- **Titles** celebrate [32 substantial outcomes](docs/TITLES.md). Finish the branches and record evidence to wear a title. You can add your own or record a past achievement directly. After a 1.3 update, use **Titles → Review earlier records** to choose which previous results you want to keep as titles.
- **Life story** writes short chapters on your phone from check-ins and significant records. Add a memory or copy a chapter after previewing it. Journal entries stay separate.

Choose **Profile → Simple language** for quieter wording. Hide Journey in Settings to remove the shortcut and XP notices. To bring in a path, use **Import a plan**. See [the format and a complete example](docs/JOURNEY.md).

## Remembering to come back

**Up next** is a silent notification that changes with your day. Start a routine directly from it or hide it until tomorrow. If it becomes easy to overlook, try **Daily nudge** for a single reminder on days when you still have plans and haven’t checked in. You can also set a reminder for a particular routine.

All three are optional. Quiet hours start at 10 pm and end at 8 am by default. Android may delay delivery. Use a dedicated alarm for anything safety-critical.

## Bring your own plan

Open **Import a plan** from setup or Settings. Choose a [JSON file](docs/plan-example.json) or paste text. For help building one, tap **Copy prompt** and paste it into a chat service of your choice. The prompt includes instructions, examples and the local date. Your journal and routine history stay on the device.

- Review the dates, overlaps, suggested times and optional routines. Review notes disappear after this step. Expand **Details** to check cues and smaller versions.
- Select what you want to add. Matching schedules keep their existing steps. An extension can add dates after the current routine ends. A new time creates another routine. New individual reminders start off.
- Tap **Undo** straight away, or use **Settings → Manage previous imports** later to remove unused additions. Edits, check-ins and the current timer are protected.

**Restore** is for a full backup. It replaces the current plan after confirmation. Backups contain unencrypted notes, schedules and history. Keep them private.

## About this project

kotsukotsu has no network permission, analytics, ads or cloud sync. It was designed with attention, task switching and sensory preferences in mind. The app has not been clinically evaluated. The [field guide](output/pdf/kotsukotsu-field-guide.pdf) explains 336 decisions using 81 sources across psychology, games, biology and interface design. The [searchable edition](docs/Field-guide.html) opens locally after download.

[Report a problem](https://github.com/unkokaeru/kotsukotsu/issues/new) with the app version, Android version and steps using fictional data. Issues are public. Please leave out personal schedules, notes and backup files.

[Build and test](CONTRIBUTING.md) · [Testing record](docs/TESTING.md) · [Artwork and type](docs/ART.md)

