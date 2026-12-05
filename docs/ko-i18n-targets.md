# Korean UI copy: what is translated, what is left

The phone app's Korean lives in one table (`app/i18n/ko.ts` plus one
`app/i18n/ko-parts/<area>.ts` per area), looked up through `tr()` / `trFormat()`
with the `ui.language` setting. `scripts/english-copy-scan.cjs` lists what still
reaches a screen in English, and `tests/english-copy-baseline/` records each
area's remainder; `tests/ko-english-sweep.test.cjs` keeps both current. iOS
native sentences are in `App_Resources/iOS/ko.lproj/FaceclawNative.strings` and
`InfoPlist.strings`; both are complete against their sources.

## Already Korean (nothing to do)

| Surface | Where | Check |
|---|---|---|
| Glasses UI, phone pages, shell, settings, assistant | `app/i18n/ko.ts`, `app/i18n/ko-parts/*.ts` (38 areas) | `tests/ko-table.test.cjs`, `tests/ko-english-sweep.test.cjs` |
| Phone page markup | `app/phone-ui/*/…xml` via `app/i18n/phone-localize.ts` | English sweep |
| iOS native alerts, permission text | `App_Resources/iOS/ko.lproj/` | `tests/ko-table.test.cjs` |
| Android phone resources | `App_Resources/Android/src/main/res/values/strings.xml` (product names only) | none needed |
| Wear OS speech prompt and keyboard labels | `wear/app/src/main/res/values-ko/strings.xml` (this batch) | XML parse, resource keys match `values/strings.xml` |

## Remaining user-visible English: Wear OS watch

The watch remote (`wear/`) is a separate Gradle project; its screen copy is
still hardcoded in Kotlin and is not covered by the English sweep. These are the
strings to move into `wear/app/src/main/res/values/strings.xml` with `values-ko`
translations, screen by screen.

`wear/app/src/main/kotlin/com/faceclaw/wear/ui/Common.kt`

| Line | Text |
|---|---|
| 77 | `No phone` |
| 78 | `Install Faceclaw on phone` |
| 79 | `Open Faceclaw on phone` |
| 80 | `Waiting for phone` |
| 81 | `Watch control off` |
| 85 | `Silent mode` |
| 86 | `Locked` |
| 87 | `●● Wake` |
| 88 | `Listening…` |
| 89 | `Launcher` (fallback title) |
| 91 | `Connecting…` |
| 92 | `Disconnecting…` |
| 93 | `Disconnected` |
| 97 | `Charging: {model} {level}%`, `Charging` |
| 106 | `Case {level}%` |

`wear/app/src/main/kotlin/com/faceclaw/wear/ui/StatusScreen.kt`

| Line | Text |
|---|---|
| 42 | `Glasses` |
| 47–53 | `No status yet`, `Charging`, `Connected`, `Connecting…`, `Disconnecting…`, `Disconnected` |
| 61 | `tap to disconnect` / `tap to connect` |
| 74 | `Display on` / `Display off` |
| 75 | `tap to turn off` / `tap to wake` |
| 88 | `Locked` / `Unlocked` |
| 92–94 | `unlock from the phone`, `tap to unlock`, `tap to lock` |
| 107 | `On screen: {title}` |
| 108 | `tap to open the sidebar` |
| 116 | `Phone` |
| 119–122 | `No phone connected`, `Faceclaw not installed`, `Faceclaw not running`, `Phone` |
| 125–129 | `check Bluetooth`, `install it on the phone`, `open it on the phone`, `tap to refresh` |
| 143 | `Watch control is turned off in Faceclaw's Settings > Watch.` |
| 151 | `Watch settings` |

`wear/app/src/main/kotlin/com/faceclaw/wear/ui/SettingsScreen.kt`

| Line | Text |
|---|---|
| 33 | `Touchpad` |
| 38 | `Vibrate on input` |
| 47 | `Keep screen on` |
| 48 | `while Faceclaw is in front` |
| 53 | `Tip taps` |
| 58 | `Fingertip taps (experimental)` |
| 59 | `finger to thumb: select / double = back` |
| 67 | `Tap sensitivity` |
| 76 | `Experimental: taps are read from the motion sensors while the pad is open, and ignored while the arm is moving.` |
| 82 | `Crown` |
| 86 | `Sensitivity` |
| 92 | `Buttons` |
| 95 | `Side button 1: tap = select, hold = long press.\nButton 2: back.\nButton 3: “Hey Even”.` |
| 103 | `Faceclaw watch v{version}` |

`wear/app/src/main/kotlin/com/faceclaw/wear/ui/AppsScreen.kt`

| Line | Text |
|---|---|
| 59 | `On screen` |
| 63 | `Also open` |
| 66 | `No app list yet` / `Launch` |
| 82 | `Open Faceclaw on the phone and connect the glasses.` |
| 105 | `Launcher` |
| 106 | `takes typed text` |
| 122 | `Close {title}` (accessibility) |

`wear/app/src/main/kotlin/com/faceclaw/wear/ui/AssistantScreen.kt`

| Line | Text |
|---|---|
| 77 | `Ask by voice` (accessibility) |
| 86 | `Ask by keyboard` (accessibility) |
| 92–96 | `Thinking…`, `Replying…`, `Error`, `Reply`, `Ask something`, `Set up the assistant in Faceclaw's Settings` |
| 121 | `“Hey Even” on glasses` |
| 122 | `uses the glasses mic` |
| 135 | `Cancel` / `Dismiss` |

`wear/app/src/main/kotlin/com/faceclaw/wear/ui/RemoteScreen.kt`

| Line | Text |
|---|---|
| 341–344 | `Assistant`, `Type into app`, `Apps`, `Status and settings` (accessibility) |

`wear/app/src/main/kotlin/com/faceclaw/wear/PhoneLink.kt` (notice pill)

| Line | Text |
|---|---|
| 233 | `No phone connected.` |
| 237 | `Faceclaw isn't installed on the phone.` |
| 249 | `No reply from the phone.` |
| 256 | `The phone is out of range.` |
| 257 | `Couldn't reach the phone ({code}).` |
| 264 | `Couldn't reach the phone.` |
| 284 | `The phone refused that.` |

`wear/app/src/main/kotlin/com/faceclaw/wear/WatchPrefs.kt` (lines 9–11) and
`FingerTapDetector.kt` (lines 18–21): `Low`, `Normal`, `High`, shown through
each enum's `label`.

`values-ko` is chosen by the watch's system language. Following the phone's
`ui.language` instead needs a code change (read the setting and pick the table
in the Kotlin layer); until then a watch set to English shows English.

## English that stays English

`node scripts/english-copy-scan.cjs --json` currently reports 300 findings. They
are not screen copy: assistant tool descriptions and their results sent to the
model (`assistant`, `navigate`, `roam`, `t3code`, `terminal`, `prompts`), the
EvenHub layout debug page (`evenhub`), calculator maths notation and constant
names (`calculator`), protocol/keyboard identifiers (`g2`, `microphones`), and
units or abbreviations (`health`, `nightscout`, `navigate` ft). A few real
labels sit among them and belong in the next app batches: `Clear` (calculator
app menu), `End`/`Places`/`Volume` (calculator results), the `FLAPPY` title, and
the two health chart captions.

## Batch plan after this one

1. `wear/…/ui/Common.kt` + `StatusScreen.kt`: status lines and row labels into
   `strings.xml` / `values-ko`.
2. `wear/…/ui/SettingsScreen.kt` + `AssistantScreen.kt` + `AppsScreen.kt` +
   `RemoteScreen.kt`: remaining screen copy and accessibility labels.
3. `wear/…/PhoneLink.kt` notices, plus `WatchPrefs` / `FingerTapDetector` labels
   (needs enum labels to become resource ids).
4. `app/` remainder triage: add the real labels to their `ko-parts` table and
   mark units/notation as exceptions in `scripts/english-copy-scan.cjs`, then
   drop the cleared rows from `tests/english-copy-baseline/`.
