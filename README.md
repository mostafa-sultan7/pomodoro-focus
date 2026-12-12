<div align="center">

<img src="docs/icon.png" alt="Pomodoro Focus icon" width="120" height="120" />

# ⏱️ Pomodoro Focus

**Focus timer with breaks, session history, statistics and background sounds.**

![Expo](https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo&logoColor=white) ![React Native](https://img.shields.io/badge/React_Native-0.88.1-61DAFB?logo=react&logoColor=black) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white) ![SQLite](https://img.shields.io/badge/SQLite-on--device-003B57?logo=sqlite&logoColor=white) ![Offline](https://img.shields.io/badge/100%25-offline-2ea44f) ![Platform](https://img.shields.io/badge/platform-Android%20%7C%20iOS-lightgrey)

</div>

---

Pomodoro Focus helps you work in calm, focused blocks with regular breaks. Start a session, put your phone down, and the timer keeps accurate time even if you switch apps, lock the screen or restart your phone. When a session or break ends, you get an alert, and every completed session is added to your history and statistics. No account and no internet connection needed.

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/screenshots/1-timer.png" alt="Timer" width="220"/><br/><sub><b>Timer</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/2-focus-running.png" alt="Focus Running" width="220"/><br/><sub><b>Focus Running</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/3-session-settings.png" alt="Session Settings" width="220"/><br/><sub><b>Session Settings</b></sub></td>
    <td align="center" width="25%"><img src="docs/screenshots/4-settings.png" alt="Settings" width="220"/><br/><sub><b>Settings</b></sub></td>
  </tr>
</table>

## ✨ Highlights

- Large progress ring with the remaining time, and dots showing your progress toward the long break
- Focus, short break and long break phases, with presets of 25/5, 50/10 and 15/3 minutes or your own lengths
- Choose how many sessions come before a long break
- Optional auto-start for breaks and for the next focus session
- Add a "What are you working on?" title, with your recent titles as quick chips
- Pause, resume, cancel, finish a session early or skip a break
- Accurate timing in the background, after the app is closed and even after a restart
- Alerts when each focus session and break ends

## 🔒 Privacy first

- **No account, no sign-up.** Open the app and start.
- **No internet required.** Everything is stored and computed on the device.
- **No ads, no trackers, no analytics.**
- Privacy policy: <https://mostafa-sultan7.github.io/apps-privacy/com.mostafasultan.pomodorofocus/>

- local notifications when each focus session and break ends
- an optional task title for each session
- focus history and statistics
- original timer sounds and ambient background sounds.

## Screens

1. **Onboarding:** three slides.
2. **Timer (Home):**
   - A large progress ring with the remaining time, and a phase picker (Focus, Short break, Long break) while idle.
   - Dots showing your progress toward the long break.
   - An optional "What are you working on?" title, with your recent titles as quick chips.
   - Start, Pause / Resume, **Cancel** (or Reset for a break), and **Complete** (finish a focus session early, after at least one minute) or **Skip break**.
   - Today's focus time and session count.
3. **Session Settings:**
   - Focus, short break and long break lengths (with presets 25/5, 50/10 and 15/3).
   - Sessions before a long break.
   - Auto-start breaks and auto-start focus.
   - Restore defaults.
4. **Focus History:** sessions grouped by day with each day's total, filtered by all, completed or cancelled. Sessions that ended early or were cancelled are marked. Tap a session to rename or delete it.
5. **Statistics:**
   - Today's focus time, your streak, total focus time, and completed sessions with the completion rate.
   - A daily chart for this week or the last 30 days, with the average per active day.
   - **Most productive days:** weekdays ranked by average focus, plus your best individual dates.
6. **Settings:**
   - Notifications on/off and notification sound.
   - Timer sound (Chime, Bell, Digital or None, with a preview).
   - Background sound (Rain, White noise or Brown noise) and its volume.
   - Theme, week start, and delete history.

## How the timer stays accurate

The timer engine is `src/features/timer.ts`, written as pure functions and fully unit-tested.

- **Timestamps, not ticks.** While running, the state stores `endsAt`, an absolute time. Remaining time is always `endsAt − now`. The 250 ms interval on screen only repaints the clock, and it stops when the app is in the background. While paused, the state stores `remainingMs`, so time spent paused or with the app closed is never counted.
- **Persisted on every change.** The timer state is saved to AsyncStorage whenever it changes. If the app is killed or the **device restarts**, it reloads the state and calls `advance(now)`.
- **Catching up.** `advance(now)` completes every phase whose end time has passed. If auto-start is on, it walks through several phases in a row. Each auto-started phase begins exactly when the previous one ended, so a phone left in a drawer for an hour lands on the correct phase with the correct remaining time. This catch-up also runs whenever the app returns to the foreground.
- **Saved sessions.** Each completed focus session is written to SQLite with its real start and end times. The row id is derived from the start time, so a session can't be recorded twice.
- **Notifications** (`src/services/timerNotifications.ts`):
  - Each time the timer changes, the app cancels its queued notifications and schedules a new one for the current phase end.
  - While auto-start is on, it also schedules the ends of the following phases, so alerts keep coming with the app closed.
  - Pausing or cancelling removes them.
  - On Android, `expo-notifications` restores scheduled notifications after a reboot.
- **In the foreground**, the timer plays your chosen sound and the notification banner is shown silently, so you don't hear two sounds.

### Rules

- **Long break:** after *N* completed focus sessions (default 4) the next break is long, and the count resets after it.
- **Cancel:** a focus session cancelled after at least one minute is saved as **cancelled**, with the time actually focused. Shorter attempts are discarded.
- **Complete early:** allowed after the first minute. It records the time actually focused as a completed session and moves on to the break.
- **Changing durations:** new lengths apply to an idle timer right away. A running or paused phase keeps its length.
- **Stored settings** are checked and clamped when loaded, so bad values can't break the timer.

## Sounds (original assets)

The six files in `assets/sounds/` were **generated for this app** by `scripts/generate-sounds.py` from sine tones and filtered noise, with no third-party or licensed audio:

- **Timer sounds:** chime, bell, digital.
- **Background loops:** rain, white noise, brown noise. These are 12-second seamless loops with crossfaded ends.

Re-create the files with `python3 scripts/generate-sounds.py assets/sounds`, which requires `numpy`.

Background sounds play during a **running focus session while the app is open**, and they mix with other audio such as your music. Background audio playback is disabled in the config, so the app needs no background-audio mode or foreground service.

## Storage

| Data | Where |
| --- | --- |
| Focus sessions: id, taskTitle, durationSeconds, plannedSeconds, startedAt, completedAt, status | SQLite `focus_sessions` |
| Timer settings: durations, sessions before a long break, auto-start, notifications, sounds | AsyncStorage `timerSettings` |
| Live timer state (phase, `endsAt`, remaining, cycle count, task) and scheduled notification ids | AsyncStorage |
| Theme, week start, onboarding flag | AsyncStorage |

## App-specific dependencies

| Package | Why |
| --- | --- |
| `expo-sqlite` | Focus session history |
| `expo-notifications` | Local notifications at the end of each phase |
| `expo-audio` | Timer and background sounds. Configured with the microphone permission and recording **disabled**. |
| `react-native-svg` | Progress ring and charts |

## Tests

These suites live in `src/features/__tests__/`:

- `timer.test.ts` covers:
  - remaining time from timestamps, and pause/resume preserving time across long gaps
  - idempotent start and pause, and the long-break cycle
  - catching up through several auto-started phases, and stopping before focus when only breaks auto-start
  - a full cycle into a long break with the count reset
  - complete-early rules and skipping breaks
  - recording cancelled sessions, and the one-minute minimum
  - phase selection only while idle, and settings applied only to an idle timer
  - repairing stored settings, the notification schedule and its wording, and clock formatting.
- `stats.test.ts` covers totals and completion rate, daily summaries with empty days, weekday ranking, best days, streaks, grouping by day, and duration formatting.

## Native permissions

- **Notifications:** requested the first time you start the timer while notifications are on. If you refuse, the timer still works and shows a note explaining how to enable alerts.
- **No microphone:** `expo-audio` is configured with `microphonePermission: false` and `recordAudioAndroid: false`, so no recording permission is declared.

## Getting started

Requirements: Node.js 20+ and npm. For a phone, install **Expo Go** or build a development client (see below).

```bash
npm install
npm start            # starts the Expo dev server; press a (Android) or i (iOS)
```

Useful scripts:

| Command | What it does |
| --- | --- |
| `npm start` | Start the Metro dev server |
| `npm run android` / `npm run ios` | Start and open on a device or emulator |
| `npm run typecheck` | `tsc --noEmit` with strict mode |
| `npm test` | Run the Jest unit tests |

### Production builds

The project uses Continuous Native Generation (no committed `ios/` or `android/` folders).

```bash
npx eas-cli@latest build --platform android --profile production
npx eas-cli@latest build --platform ios --profile production
# or build locally (requires Android Studio / Xcode):
npx expo run:android --variant release
npx expo run:ios --configuration Release
```

Run `npx eas-cli@latest build:configure` once to create `eas.json`. The bundle identifiers in `app.json` (`com.offline.*`) are placeholders, so change them to your own before publishing.

## Offline guarantee

- No backend, no accounts, no analytics, no network requests anywhere in the code.
- All data lives on the device (SQLite and/or AsyncStorage). Static content ships as JSON in `src/data/`.
- Exports go through the operating system's share sheet; the app itself never uploads anything.
- The test for this: put the device in airplane mode and use the app normally.

## Architecture

```
src/
  app/            Expo Router screens (file-based routes). Only UI + wiring.
  components/
    ui/           Design-system kit: Text, Card, Button, fields, pickers, charts, onboarding…
    AppProviders  Safe area, theme, navigation theme, status bar
  hooks/          React hooks (data loading on focus, persisted preferences, settings)
  services/       Side-effects: notifications, sharing/export, domain services
  db/             SQLite schema, versioned migrations (PRAGMA user_version) and repositories
  features/       Pure business logic (no React, no I/O) + unit tests
  lib/            Pure utilities: money (integer minor units), dates (timezone-safe day keys), CSV, ids, validation
  types/          Domain models
  constants/      App identity, icon sets and other constants
  data/           Static JSON content
  theme/          Design tokens (colors for light/dark, spacing, radius, typography) and ThemeProvider
```

Principles:

- **Business logic is pure and tested.** Screens call repositories/services; calculations live in `src/features` and `src/lib`.
- **Money is stored as integers** in minor units (cents) and formatted only for display.
- **Dates are local calendar days** (`YYYY-MM-DD`). Day arithmetic happens in UTC on those keys, so daylight-saving changes and time zones never shift a day.
- **Light and dark mode** follow the system by default and can be overridden in Settings.
- **Accessibility:** every interactive element has a role and label; touch targets are at least 44pt; charts carry text descriptions.

## Shared dependencies

| Package | Why |
| --- | --- |
| `expo`, `react`, `react-native` | Runtime |
| `expo-router`, `react-native-screens`, `react-native-safe-area-context`, `react-native-gesture-handler` | Navigation |
| `expo-sqlite` | Structured local database |
| `@react-native-async-storage/async-storage` | Small preferences (theme, currency, onboarding flag) |
| `expo-notifications` | Local (on-device) scheduled notifications. No push service is used |
| `expo-file-system`, `expo-sharing` | Writing export files and opening the share sheet |
| `react-native-svg` | Charts and rings |
| `@expo/vector-icons` | Icons |
| `expo-haptics` | Subtle tap feedback |
| `expo-clipboard` | Copy to clipboard |
| `expo-status-bar`, `expo-constants`, `expo-linking`, `expo-font`, `expo-splash-screen` | Standard Expo app plumbing |
| `jest`, `babel-jest`, `@types/jest` (dev) | Unit tests |

Packages an app doesn't use have been removed from its `package.json`.

## Verification performed

- `npm run typecheck`: passes with `strict` and `noUncheckedIndexedAccess`
- `npm test`: all suites pass
- `npx expo export --platform android`: bundles successfully with networking disabled (`EXPO_OFFLINE=1`)
- Screens were rendered and exercised in a headless browser (light and dark) to check for runtime errors.

---

<div align="center">

**Pomodoro Focus** v1.0.0 · `com.mostafasultan.pomodorofocus` · Built with Expo + React Native + TypeScript

Made by [Mostafa Sultan](https://github.com/mostafa-sultan7)

</div>
