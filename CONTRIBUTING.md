# Working on kotsukotsu

Use fictional data for screenshots, tests and public reports. Keep phone backups, schedules and signing keys outside the repository. A new feature should also explain its design in the field guide.

## Build a test APK

On Windows with PowerShell 7, run `./build.ps1` from the project root. The script downloads Corretto 17, Android Platform 36 and Build Tools 36.0.0 into `.tools` on first use. It builds and verifies **dist/kotsukotsu.apk**, labelled **kotsukotsu test**. Install this separate app on a phone or an Android Studio virtual device. Keep the local test key to preserve compatibility between your own builds.

With the SDK already installed, set `ANDROID_HOME` and `JAVA_HOME` to your SDK and JDK 17 directories and run `./build.ps1 -UseInstalledSdk`. To check release packaging without any signing secrets, add `-Release -DisposableKey`. That APK uses a temporary key and cannot update a GitHub installation.

The shell is in [app/src/app/kotsukotsu](app/src/app/kotsukotsu). The interface, model, typeface and illustrations live in [app/assets](app/assets). The optional Windows emulator launcher expects a project-local emulator, platform tools and Android 35 default x86_64 system image in `.tools`. It uses port 5566. These extra tools are unnecessary for building the APK.

## Test a change

Run `node --test tests/model.test.js tests/plan.test.js tests/journey.test.js` with Node 22 or newer. This needs no package install. To run the optional browser checks with a compatible local Chromium-based browser, install the development dependency and set the executable path.

```powershell
npm install --ignore-scripts --no-save --no-package-lock playwright-core@1.55.0
$env:BROWSER_PATH = 'C:\Program Files\Perplexity\Comet\Application\comet.exe'
node tests/ui.js
node tests/import-ui.js
node tests/journey-ui.js
node docs/handbook/build.js
```

Run `node docs/handbook/titles.js` after changing the title library and `node docs/handbook/build.js` after updating design decisions. The handbook build verifies the four source categories, palette coverage, print bounds, mobile layout and search.

The browser tests use a temporary profile. Keep the instrumented device and real user data separate. See [release checks](docs/TESTING.md) for additional Android tests. To regenerate the download codes, install Segno, Pillow and zxing-cpp for Python, then run `python tests/qr.py --version 1.3.0` with the release version.

## Release process

Use Angular-style commit subjects such as `fix(plan): keep selected dates when editing`. The [workflow](.github/workflows/android.yml) tests main and pull requests without the release key.

For a release, update the manifest version code and version name, update the guide and test the build. After main passes, push the matching version tag, such as `v1.2.0`. A tag on main triggers a signed GitHub Release in the original repository. The job checks the original certificate before publishing the APK, SHA-256 checksums, QR and guide. The package ID stays `app.kotsukotsu.personal` for compatibility with early installations. The file named `kotsukotsu-personal.apk` preserves earlier QR links.

Only the release job needs the encrypted Actions secret `PERSONAL_KEYSTORE_B64`. Keep the signing material private. Review changes to the workflow and build scripts before releasing. The historical Play assets are separate from GitHub distribution.
