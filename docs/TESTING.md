# Release checks

## 1.4.0 · version code 7

The Android 16 emulator accepted the signed update from 1.3.0. The Today shortcut opened the saved seven-item legacy path. The model tests cover 2,000 nested items, blocked parent completion, leaf XP, shared skill names, repeated links, backdated check-ins, thresholds, legacy proof and selective title confirmation.

The Comet suite builds a multi-level project, searches it, edits a target date, records the required steps, checks the evidence gate and verifies that sharing excludes dates, proof and profile details. It also starts with steps and wraps them under a goal, tests earlier records and checks the small-screen layout. The new and previous file formats were tested against an existing schedule in an isolated profile.

## 1.3.0 · version code 6

The Android 16 emulator accepted a signed update over 1.2.0. The existing empty plan stayed empty. The native file picker opened [the example](journey-example.json) from Downloads. Review showed one path and seven milestones. After import, Progress showed a single path and zero recorded results.

The model suite covers branching, invalid dates, sharing, practice counts, derived titles, chapter boundaries, pause state and backup validation. Browser checks cover pausing, switching, reopening, timer expiry, completion choices, the day preview, evidence, path sharing, chapter copy, undo and restore. The small-screen check uses large text and a dark theme at 320 CSS pixels. Optional local files exercise both JSON and compact paste imports, including re-import after saving. Never commit personal test data or capture it in screenshots.

## 1.2.0 · version code 5

The public build retains the Android package and signing identity from 1.1.0. Fresh setup offers a blank plan and specific repeat days. The Android clock setting supplies the initial display format. The browser suite checks empty setup, an empty weekday selection, Tuesday and Saturday, back navigation and preservation of a saved clock preference. The Android 16 emulator also checks a blank start with zero example routines.

The model and import tests run without dependencies. For optional UI checks and local builds, follow [the build instructions](../CONTRIBUTING.md).

## 1.1.0 · version code 4

The personal update keeps the package ID and signing certificate from 1.0.0. Android 16 emulator checks included installing over 1.0.0, opening setup, copying the prompt, choosing a synthetic plan with Android's file picker, unchecking one routine, saving and reopening. No private data is in the fixture.

- `node --test tests/model.test.js tests/plan.test.js` runs 18 tests, including date rollover, continuations, repeat imports, history preservation and removal with a running timer.
- `node tests/ui.js` and `node tests/import-ui.js` use the local Playwright package and Comet. The import checks include a failed write, trying again, Undo, interrupted editing, optional items, a 320-pixel layout, dark appearance and large text. An optional file argument exercises a local plan without logging its contents.
- `python tests/qr.py --version 1.1.0` uses Segno, Pillow and ZXing-C++ to generate the stable and tagged APK codes. It decodes the images and compares every byte to the intended URLs. The separate private plan option writes alongside the supplied local text file.
- `node docs/handbook/build.js` checks four kinds of references per decision, colour coverage, layout, mobile reading and search. This edition has 252 entries, 72 sources and 60 pages.

## 1.0.0 · version code 3

Both packages target Android 16, API 36. The original local checksums refer to the 1.0.0 APK and signed AAB. Local verification uses apksigner, jarsigner, bundletool 1.18.3 and an APK generated from the signed AAB. The upload certificate is self-signed. Verification reports the expected issuer and timestamp warnings. A local signature cannot establish that Play has accepted a release.

- On a separate Android 15 AOSP emulator with WebView 124, the test APK updated over 0.2.0. An existing Study session and its completion remained. The Play application ID installed alongside the test copy. Captures used a 1080 × 1920 viewport at 360 dpi. Checked Today at 150% system font size and returned it to normal.
- Restored the fictional JSON file created by tests/store-demo.js through Android Downloads, checked the count prompt, started focus, ticked a step, finished the routine and reviewed Plan, Areas and Progress. Android permission was requested only after enabling the card. The silent card displayed Ring Gran, the time, cue and 4/7 done. Start opened its five-minute timer. Export to Downloads produced a valid JSON file with seven areas and eight routines. Settings displayed the export date.
- With Android permission revoked on the final APK generated from the AAB, Today displayed the blocked status. Restoring the exported plan warned that permission might be requested, cleared the timer and triggered the system prompt. Allow restored the card, and Hide today removed it.
- Simulated a checked step and a running timer with the archived 0.1 and 0.2 data models. Both snapshots passed the 1.0 validator. Exercised the upload-key backup and certificate comparison on a disposable test keystore.
- The Comet suite uses an isolated profile. It exercises setup and reload, weekdays, journal, templates, archive, history, dark and simple views, timer and backup. Additional checks cover protecting and retrying an edited form after a failed save, restoring reminder permissions, dismissing a draft, restoring after unreadable data, simulated storage failure and retry, muted schedules, privacy and all 28 daily rows. Run **node --test tests/model.test.js** and **node tests/ui.js**.
- Run **node docs/handbook/build.js** to verify 240 entries, four source types per entry, colour coverage, search, phone width and print overflow. The PDF is 58 pages. Store PNG sizes, channel formats and pixel identity are checked by **node tests/play-assets.js**.
- On Android 16 API 36 with WebView 133, installed the APK generated from the final Play bundle onto a new emulator. Completed setup, selected Reset the kitchen, enabled the card and denied the Android permission. Today showed the blocked channel after dismissing the guide. Recorded completion and force-stopped the app. After relaunch the plan still showed 1/1 done.
- Remaining tests include a physical Pixel, older WebView devices, TalkBack with real users, manufacturer power controls, reboot and time-zone behaviour on the final distribution channel, Google Play pre-launch reports, fresh Play installation and real-world transfer. Use the [release worksheet](../play/Release.md). No app was submitted to Play.

## Historical results for 0.2.0

| Property | Result |
| --- | --- |
| APK | Original 0.2.0 local build |
| SHA-256 | `C4E9AEA1F91DCF3C315666C7AE1A133FB6A7F505CAA5985348460C1E0CA2DF46` |
| Package and version | app.kotsukotsu · 0.2.0 · code 2 |
| SDK | Minimum 28 · target and compile 36 |
| Signature | apksigner verify succeeded · APK Signature Scheme v3 |
| Manifest permissions | POST_NOTIFICATIONS, SCHEDULE_EXACT_ALARM, RECEIVE_BOOT_COMPLETED |
| Test phone | Android 15 API 35 x86_64 AOSP emulator · 1080 × 2400 · 420 dpi · WebView 124 |
| Windows setup | Emulator 37.3.10 with WHPX, local project AVD Kotsu, port 5566 |

## Update verification

- Android 15 tests ran in an isolated AVD named KotsuQA2. On the earlier APK, saved one check-in. Installed the update in place and selected Keep my plan. Confirmed [one of five done](screens/v2-preserved.png). The final APK and the original share certificate SHA-256 `BE4C2C3EA163CB936B931F9573EB5A51C845E2CFE0F9A8E041721012D560F5B1`.
- On a clean install, saw the [first-run screen](screens/welcome-final.png), picked Study session, reviewed the [notification choices](screens/reminders-final.png) and allowed notifications. The [silent card](screens/card-final.png) showed the first step. Start opened the right timer. Completing the only routine removed the card.
- With multiple tasks, verified a completion replaced the card in place. Hide today kept it absent after returning to the app. Set the daily check-in independently for 18:53 and returned to the launcher. The [prompt](screens/dailycheck.png) appeared that minute under inexact scheduling. Its body opened the scheduled Study session. Overnight return, idle-mode latency and long-term habituation remain untested.
- The isolated Comet suite also checks skipping and replaying setup, editing a template, going back, rejecting a check-in during quiet hours, enabling both optional features, persistence after reload, old state migration and preserving a user’s existing logs. Narrow-screen checks cover 330 px and the searchable guide was checked at 360 px.
- The handbook builder requires one psychology, game, biology and interface source for each of 228 entries, verifies all 72 references are used, checks colour coverage and computes the ten listed contrast ratios. Generated both editions, rendered the 56 PDF pages with Poppler, inspected representative pages and verified the extracted page and decision numbers. This checks internal mapping and layout. It does not validate efficacy or guarantee that every external link will stay available.

## Earlier prototype checks

- Fresh installation of the final signed APK and launch on the emulator. Confirmed starter data with zero completed and the notification permission ungranted. Checked [Today](screens/final-today.png), [Focus](screens/focus-release.png), [routine history](screens/history-final.png) and [Progress](screens/progress-release.png). Completed a task and verified the updated count and story page. Reset the emulator app’s test state and verified startup again after a full emulator restart.
- During development on the same emulator, entered a task with the Android keyboard and viewed the [calendar](screens/plan.png) and [areas](screens/areas.png). Paused a timer and checked one step. Force-stopped and reopened the app. The saved remaining time and checked step survived.
- Accepted the Android notification permission and enabled precise alarms **inside the dedicated test emulator**. Scheduled a one-off reminder for 16:53, went to the launcher and verified Android registered an exact alarm. At 16:53 the [notification](screens/notification.png) was present with the ten-minute action. Tapping the body returned to the correct routine. The actual ten-minute snooze redelivery was not timed.
- Exported to the Android Documents picker, selected the resulting JSON, checked the confirmation counts and restored it. The existing routine and check-in counts reappeared.
- Ran eight Node tests with the America/New_York timezone. They cover leap dates, both daylight-saving transitions, inclusive date limits, interval, weekday, one-off and month-end schedules, next-item priority, per-area counts, versioned history and invalid backups.
- Ran the packaged web interface in an isolated headless Comet session with mobile viewports of 412 × 850 and 330 × 675. The script exercises clearing starter data, creating a custom area and a weekly routine, escaping input, timer persistence, step changes, parking a thought, undo, moving, small steps, reflection, history, archiving, backup rejection and recovery, alternate display options and horizontal overflow checks. It runs without the Android bridge. The emulator checks above exercise the native layer.

## Repeatable checks

In PowerShell at the project root, install the optional browser dependency as described in [the build instructions](../CONTRIBUTING.md) before running the UI checks.

```powershell
$env:TZ = 'America/New_York'
node --test tests/model.test.js tests/plan.test.js
node tests/ui.js
node tests/import-ui.js
./build.ps1
Get-FileHash dist/kotsukotsu.apk -Algorithm SHA256
```

On a computer with the optional local emulator tools and system image, use [Try on Windows.cmd](../Try%20on%20Windows.cmd). The original launch script was exercised in headless mode with the same Android image and installation commands. The virtual device can also boot without a window via `./emulator.ps1 -Headless`. End a headless session with `./.tools/platform-tools/adb.exe -s emulator-5566 emu kill` before switching to the windowed launcher.

## Still worth testing on a physical Pixel

Long idle periods, battery restrictions, time-zone changes, notification grouping, live snooze and follow-up timing, reboot rescheduling, day rollover during focus, system text scaling, TalkBack, very long histories and different WebView versions. No physical phone was connected. Neither clinical outcomes nor usability with a participant group have been tested. A rebuild can change the digest even when source is unchanged.

