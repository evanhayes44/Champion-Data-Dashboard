# Champion Data Dashboard

[![CI](https://github.com/evanhayes44/Champion-Data-Dashboard/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/evanhayes44/Champion-Data-Dashboard/actions/workflows/ci.yml)

Desktop app for browsing League of Legends champions, stats, abilities, lore, and skins.

The desktop app (Electron + Vue) lives in `apps/desktop/`. It talks directly to Riot's public Data Dragon CDN and has no backend dependency.

## Current Architecture

### Runtime

1. Electron starts a frameless desktop window with a custom title bar and window controls.
2. Vue/Pinia fetches champion version and champion data directly from Riot Data Dragon CDN.
3. Data is cached to disk via Electron IPC (`cache:get`, `cache:set`) for faster relaunch.
4. Champion detail pages load full champion payloads from Data Dragon using the selected version.

## Tech Stack

| Layer         | Tech                                                |
| ------------- | --------------------------------------------------- |
| Desktop       | Electron 45                                         |
| Frontend      | Vue 3, Pinia, Vue Router, Vite                      |
| Styling       | CSS variables + custom scrollbar + custom title bar |
| Build/Release | electron-builder + GitHub Actions + GitHub Releases |

## Features

- Champion grid with search and role filtering
- Champion detail view with:
  - base stats
  - passive + Q/W/E/R breakdown
  - cost/cooldown/range display
  - lore
  - skin carousel + loading screen preview popup
- Local champion cache persisted in Electron user data
- Custom frameless window controls (minimize/maximize/close)
- App launches maximized by default
- Custom dark scrollbar styling

## Installation

Download the installer for your platform from the [latest release](https://github.com/evanhayes44/Champion-Data-Dashboard/releases/latest).

Supported systems: Windows 10 or later (64-bit), macOS 13 Ventura or later (Apple Silicon or Intel), and 64-bit Linux (x86_64).

The installers are not code-signed, so Windows and macOS warn you the first time you open the app. This is expected.

### Windows

1. Download `champion-data-dashboard-<version>-win-x64.exe` and run it.
2. If SmartScreen shows "Windows protected your PC", click **More info**, then **Run anyway**.

Updates download in the background and install when you close the app.

### macOS

1. Download the `.dmg` for your Mac: `mac-arm64` for Apple Silicon (M1 and later), `mac-x64` for Intel.
2. Open the `.dmg` and drag the app into **Applications**.
3. Open the app. When macOS blocks it, go to **System Settings → Privacy & Security** and click **Open Anyway**. On macOS 15 and later, right-click → Open no longer skips this step.
4. If macOS says the app "is damaged and can't be opened", the download is fine: macOS has quarantined the unsigned app. Remove the quarantine flag in Terminal:

   ```bash
   xattr -cr "/Applications/Champion Data Dashboard.app"
   ```

The app does not update itself on macOS, because macOS only installs updates for signed apps. Download new versions from the releases page.

### Linux

1. Download `champion-data-dashboard-<version>-linux-x86_64.AppImage`.
2. Make it executable and run it:

   ```bash
   chmod +x champion-data-dashboard-*-linux-x86_64.AppImage
   ./champion-data-dashboard-*-linux-x86_64.AppImage
   ```

3. On Ubuntu 22.04 and later, AppImages need `libfuse2`. Install it with `sudo apt install libfuse2` (on Ubuntu 24.04 and later the package is `libfuse2t64`).

Updates download in the background and install when you close the app.

## Project Structure

```text
apps/
  desktop/                 # Electron + Vue desktop app
    electron/
      main.js              # BrowserWindow config, IPC handlers, cache file I/O, auto-update
      preload.cjs          # Secure context bridge (electronAPI)
    src/
      api.js               # Data Dragon base URL
      stores/champions.js  # Pinia store: fetch, filter, cache logic
      views/
        HomeView.vue
        ChampionDetailView.vue
      components/
        TitleBar.vue
        ChampionCard.vue
      router/index.js
      assets/base.css
      assets/main.css
    build/icon.png         # App icon for all platforms (1024x1024)
    CHANGELOG.md           # Maintained by release-please
    vite.config.js
    package.json
.github/
  workflows/               # ci.yml, build.yml, release-please.yml
  dependabot.yml
release-please-config.json
.release-please-manifest.json
```

## Prerequisites

- Node `^22.22.2 || ^24.15.0 || >=26.0.0`
- npm

## Run the Desktop App (recommended)

```powershell
cd apps/desktop
npm install
npm run electron:dev
```

This is enough to run and use the app.

## Desktop App Scripts

| Command                  | Purpose                                                 |
| ------------------------ | ------------------------------------------------------- |
| `npm run electron:dev`   | Start Vite + Electron in development                    |
| `npm run build`          | Build Vue app into `dist/`                              |
| `npm run electron:build` | Build desktop installer/artifacts with electron-builder |
| `npm run lint`           | Run oxlint + eslint and fix what they can               |
| `npm run lint:check`     | Run oxlint + eslint without fixing (used by CI)         |
| `npm test`               | Run Vitest in watch mode                                |
| `npm run test:ci`        | Run Vitest once (used by CI)                            |
| `npm run format`         | Format desktop app source files                         |

## Packaging and Local Builds

Build a distributable package locally. electron-builder builds for the OS you run it on, so a Windows machine produces the Windows installer only; macOS and Linux builds come from the GitHub workflow.

```powershell
cd apps/desktop
npm install
npm run electron:build
```

Artifacts are generated in:

- `apps/desktop/release/`

## GitHub Release Process (Automated)

Releases are fully automated: [release-please](https://github.com/googleapis/release-please) decides the version and creates the tag, and `build.yml` builds and uploads the installers.

### How a release happens

1. **Merge PRs with Conventional Commit titles.** PRs are squash merged, so the PR title becomes the commit message on `main`, and its prefix decides the next version:

   | PR title prefix                                                    | Effect                            |
   | ------------------------------------------------------------------ | --------------------------------- |
   | `fix:` (also `perf:`, `revert:`)                                   | Patch release, e.g. 1.8.1 → 1.8.2 |
   | `feat:`                                                            | Minor release, e.g. 1.8.1 → 1.9.0 |
   | `feat!:` or a `BREAKING CHANGE:` footer                            | Major release, e.g. 1.8.1 → 2.0.0 |
   | `chore:`, `ci:`, `docs:`, `test:`, `refactor:`, `build:`, `style:` | No release, not in the changelog  |

2. **release-please opens a Release PR.** `.github/workflows/release-please.yml` runs on every push to `main`. When there are releasable commits, it opens or updates one PR titled `chore(main): release X.Y.Z` that bumps `apps/desktop/package.json` and `apps/desktop/package-lock.json` and updates `apps/desktop/CHANGELOG.md`. Several `fix:`/`feat:` PRs can collect in the same Release PR.
3. **Merge the Release PR when you want to ship.** release-please then creates the `vX.Y.Z` tag and a GitHub Release with the changelog as its notes.
4. **The tag triggers `build.yml`**, which builds the installers and attaches them to that release (see below). Installed Windows and Linux apps pick up the update on their next launch.

Don't bump the version or push `v*` tags by hand: release-please tracks the current version in `.release-please-manifest.json`, and a manual tag gets out of step with it.

release-please acts through a GitHub App (`cdd-release-bot`, credentials in the `RELEASE_APP_CLIENT_ID` variable and `RELEASE_APP_PRIVATE_KEY` secret) rather than the default `GITHUB_TOKEN`, because PRs and tags created with `GITHUB_TOKEN` don't trigger other workflows: the Release PR would get no CI checks, and the tag wouldn't start `build.yml`.

### Build workflow

`.github/workflows/build.yml` runs on:

- a `v*` tag push (created by release-please), which builds and publishes a release
- pull requests that change `build.yml`, `apps/desktop/package.json` or `apps/desktop/package-lock.json`, which build only
- a manual run from the Actions tab, which builds only

Each run has three jobs:

1. **build**: builds the app on Windows, macOS and Linux in parallel and uploads each as a workflow artifact. macOS builds are unsigned and cover both Apple Silicon (arm64) and Intel (x64).
2. **sbom**: generates an SPDX SBOM from `apps/desktop/package-lock.json` (see [Security Notes](#security-notes)).
3. **release**: runs only for tags, after both other jobs succeed. It downloads all artifacts and uploads every file to the GitHub Release that release-please created for the tag, keeping its changelog notes.

Release assets are named `champion-data-dashboard-<version>-<os>-<arch>.<ext>`:

| Platform | Files                               |
| -------- | ----------------------------------- |
| Windows  | `.exe` installer                    |
| macOS    | `.dmg` and `.zip` for arm64 and x64 |
| Linux    | `.AppImage`                         |

Each release also includes `.blockmap` files, `latest.yml`, `latest-mac.yml` and `latest-linux.yml` (used by auto-update), and the `.spdx.json` SBOM.

electron-builder names the files from the version in `package.json`, which is why the version must only be changed through the Release PR.

## Troubleshooting

### App stuck on "Loading champions..."

- Confirm internet access to `https://ddragon.leagueoflegends.com`
- Open DevTools and check console for fetch errors

### Window controls not working

- Ensure app is running through Electron (`npm run electron:dev`), not plain Vite in browser
- Confirm `preload.cjs` exposes `window.electronAPI`

### No Release PR or no release appears

- No Release PR after merging: check the PR title had a releasable prefix (`fix:`, `feat:`), and check the **Release Please** run in the Actions tab
- Release PR has no CI checks, or the tag didn't start **Build & Release**: the GitHub App token isn't being used; check the `RELEASE_APP_CLIENT_ID` variable, the `RELEASE_APP_PRIVATE_KEY` secret, and that the App is still installed on the repo
- Release exists but has no installers: check the **Build & Release** run for that tag

### Auto-update not working

- Updates only run in the installed app on Windows and Linux, not in `npm run electron:dev` or on macOS
- The updater logs to `main.log` in the app's data folder (on Windows: `%APPDATA%\champion-data-dashboard\logs\main.log`)
- An update check in the first few minutes after a release can fail with a 404 until **Build & Release** has uploaded the files; it retries on the next launch

### electron-builder icon errors

- The icon is `apps/desktop/build/icon.png` and must be a PNG of at least 512x512; electron-builder converts it for each platform

## Security Notes

- Electron runs with `nodeIntegration: false` and `contextIsolation: true`
- Renderer only gets whitelisted APIs via `preload.cjs`
- No secrets are stored in the desktop app source
- Each release includes an SPDX SBOM (`champion-data-dashboard.spdx.json`) generated by Syft from `apps/desktop/package-lock.json`. It lists npm production dependencies only, so Electron, a devDependency that ships inside every installer, is not in it: its version is in `apps/desktop/package.json`. Some listed packages, such as Vite (pulled in by vue-router), are build tools rather than code that runs in the app.

## Disclaimer

This project is not affiliated with, endorsed by, or sponsored by Riot Games.
League of Legends and related assets are property of Riot Games, Inc.
Champion data is sourced from the public Data Dragon API.
