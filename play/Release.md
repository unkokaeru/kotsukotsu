# Getting kotsukotsu onto Google Play

**1.0.0 · version code 3 · English (UK) · proposed category Productivity**

Start with an internal test on your Pixel. Use the Google Play build for the group that will test the app. This package is prepared locally. Google has yet to check the app name, package availability, policy declarations or production eligibility.

## Files to use

| File | Where it goes |
| --- | --- |
| dist/kotsukotsu.aab | Upload this signed bundle in Play Console. The application ID is **app.kotsukotsu.planner**. |
| dist/kotsukotsu.apk | Install this on a phone to try it now or update the original prototype. Its launcher name is **kotsukotsu test** and its application ID is **app.kotsukotsu**. Keep this build out of Play. |
| dist/SHA256.txt | Check the two downloads with Get-FileHash if you move them. |
| dist/upload-certificate.pem | Public upload certificate. Keep for reference if Play asks for it. |
| listing.txt | English title, descriptions and first release notes. |
| icon.png and feature.png | 512 × 512 RGBA full-bleed icon and 1024 × 500 RGB feature image. |
| phone/ | Six 1080 × 1920 screenshots from the Android app using fictional records. Upload in filename order. |
| privacy.html | Standalone privacy page. Publish this file on a public HTTPS host you control. |

Google lists its [text and contact requirements](https://support.google.com/googleplay/android-developer/answer/9859152) and [graphic specifications](https://support.google.com/googleplay/android-developer/answer/9866151). The app targets Android 16, API 36, with a minimum of Android 9, API 28. Check the [target API deadlines](https://support.google.com/googleplay/android-developer/answer/11926878) before each release. WebView 102 or later is required. Use an up-to-date Android System WebView.

## Before uploading

1. Choose the developer display name, public support email, countries, intended ages and price. Check the name and similar listings in your markets. Confirm you can use the name and artwork. The valley is an existing generated illustration made for the project. The symbols and launcher are project-specific drawings. Nunito and its SIL licence are in the app. Review the proposed free distribution model before committing to it.
2. Publish **privacy.html** as a static web page. For example, upload that single file to your own site's public directory. A signed-out visitor should see it without requesting access, logging in or downloading a document. The page names the app and uses the listing's App support email as its contact mechanism. Verify that this address works. If you want it printed directly on the page, add it to app/assets/privacy.js and regenerate both copies before submission. Keep the policy consistent with any hosting logs. [Google Play privacy requirements](https://support.google.com/googleplay/android-developer/answer/10144311)
3. Use an existing verified [Play Console](https://play.google.com/console/) account or register. Google lists a one-time US$25 registration fee for a new account. Complete identity and any requested Android device verification yourself. [Account setup](https://support.google.com/googleplay/android-developer/answer/6112435)
4. Back up the upload key before relying on it. From the project folder, run the following in PowerShell with a new filename on private offline storage. Replace the sample drive with your own.

    ~~~powershell
    ./backup-upload-key.ps1 -Destination 'E:\kotsukotsu-upload-backup.p12'
    ~~~

    Save the new passphrase in your password manager. The script checks the public certificate of the copy. The working key is .signing/play-upload.p12 with alias upload. Its random password is protected by Windows for the current user on this machine in .signing/play-upload.xml. A copy of that XML alone cannot move the key to another computer. Never publish .signing, either private key or a backup. Keep the separate prototype key for local updates only. [App signing and lost upload keys](https://support.google.com/googleplay/android-developer/answer/9842756)

## Set up the app

In Play Console choose **Create app**. Set English (United Kingdom), app, Productivity and your chosen price. Use the default Google-managed app signing flow for a new app. Your local key signs uploads. Google signs the downloads. The first upload fixes the package name. If the proposed ID is unavailable, rebuild with a unique value using **./play.ps1 -PlayId your.unique.package** before first upload. Save that choice as the default in play.ps1 for all later builds.

Fill in the store listing and your support email. Add the public policy URL under App content. Use the following as a review worksheet for the actual build.

| Console question | Basis for the answer |
| --- | --- |
| App access and advertising | All features work without an account or subscription. No ads or purchases. No credentials to give a reviewer. |
| App category and target audience | Personal planning. Choose age bands for the people you actually intend to reach. Answer the content rating questions for the included story and private notes. There is no public posting, user chat or in-app browsing. |
| Data safety | The build has no INTERNET permission, analytics, ad SDK, developer server or automatic backup. Data is processed on the device. The expected answer is no developer collection or sharing. Check the current exceptions for explicit user exports through the system file picker and review any later additions. Users may independently choose a cloud provider for that plain-text file. [Data safety definitions](https://support.google.com/googleplay/android-developer/answer/10787469) |
| Health apps | Complete the declaration for closed, open and production tracks. The purpose is routine planning. People can optionally label a day's energy and see smaller actions. No diagnosis, treatment, sensors or Health Connect. Compare this feature with the current definitions in the form. Reassess if you promote it as wellness or medical support. Avoid clinical efficacy claims. [Health declaration](https://support.google.com/googleplay/android-developer/answer/14738291) |
| Permissions | POST_NOTIFICATIONS for opt-in prompts, RECEIVE_BOOT_COMPLETED to rebuild reminders, SCHEDULE_EXACT_ALARM for optional user-approved timing. Denial leaves ordinary approximate scheduling. There is no USE_EXACT_ALARM, full-screen intent, accessibility service or background location access. |

## Test through Play

1. Under **Testing → Internal testing**, create a release with the AAB, add notes, invite your own Google account and open the opt-in link on your Pixel. Review Console warnings, installation reports and the pre-launch report as available.
2. **Moving from the APK** — In **kotsukotsu test**, use Settings → Export. Save the file privately. Install through Play alongside the original. Open **kotsukotsu** via the store, choose Explore first and then Settings → Restore. Confirm the counts. Compare routines, a past day, areas and a note. Allow notifications in the new copy if wanted. Turn off reminders in the old copy so they do not double up. Keep the old install and export until you are confident. The two copies do not sync. The bottom of Settings shows the package ID if you need to tell the copies apart. Keep exported notes private.
3. Try a week with one reminder style. Check what the phone actually shows after a reboot, after switching time zones, on battery saver, outside and inside quiet hours and when precise timing is denied. Check TalkBack, a large system font, a smaller phone, tablet rotation and a current Android 16 phone. Test with real users who have different sensory preferences. Ask where their next action was unclear, whether an interruption helped and when it became easy to ignore. Record device, build, feedback, changes and retest outcome without collecting private plans.
4. Personal developer accounts created after 13 November 2023 require a **closed test with at least 12 testers continuously opted in for at least 14 days** before applying for production access. Internal testing alone does not qualify. Invite a few extra testers in case anyone leaves. Keep real feedback for the production application. [Google’s testing rules](https://support.google.com/googleplay/android-developer/answer/14151465)
5. Resolve blockers, apply for production access when eligible and submit the reviewed build. Review country availability, price, declarations and publication timing before confirming. Watch Android vitals and tester feedback after release. Google decides approval.

## Updates and recovery

Change versionName and increase versionCode in app/AndroidManifest.xml for each new upload. Run **node --test tests/model.test.js**, **node tests/ui.js** and **./play.ps1** from the project. The script builds the local APK, signs the AAB, validates it with bundletool and creates a local test APK from that bundle under .tools. That QA file uses the local key and is for the isolated emulator only. Use [bundletool](https://developer.android.com/tools/bundletool) or the internal track to test delivery. Keep previous builds for reproducing reports.

To recover on a new Windows computer, copy your offline .p12 backup into the private .signing directory as play-upload.p12 on a fresh checkout. Run the following interactively to store its passphrase for that Windows login. Compare the generated public certificate with the original after rebuilding. If a key is lost, request an upload key reset in Console.

~~~powershell
Read-Host 'Backup passphrase' -AsSecureString | Export-Clixml .signing/play-upload.xml
./play.ps1
~~~

Regenerate the store graphics, page and screenshot set with **node tests/play-assets.js** on this workstation. The script needs the original Android captures in .tools. Recapture changed screens using fictional data from tests/store-demo.js on an isolated emulator.
