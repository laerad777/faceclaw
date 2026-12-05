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

## Wear OS watch: extracted, Korean pending

The watch remote's screen copy is no longer hardcoded in Kotlin. All 89 keys
live in `wear/app/src/main/res/values/strings.xml` (English base), and Kotlin
reads them through `stringResource(...)` / `getString(...)`.
`docs/wear-i18n-targets.md` lists every key with its English text, original
`file:line` and screen — that table is the translation hand-off. No Korean was
written here: `values-ko/strings.xml` still holds only the speech and keyboard
labels, so the new keys fall back to English until the translation step fills
them.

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

- [x] Extraction 1: `wear/…/ui/Common.kt` + `StatusScreen.kt` status lines and
  row labels (`pad_*`, `status_*`); Korean pending.
- [x] Extraction 2: `wear/…/ui/SettingsScreen.kt` + `AssistantScreen.kt` +
  `AppsScreen.kt` + `RemoteScreen.kt` screen copy and accessibility labels
  (`settings_*`, `assistant_*`, `apps_*`, `remote_action_*`); Korean pending.
- [x] Extraction 3: `wear/…/PhoneLink.kt` notices (`notice_*`) plus the
  `WatchPrefs` / `FingerTapDetector` sensitivity labels (`sensitivity_*`, the
  enums now hold resource ids); Korean pending.
- [ ] Translation: fill `wear/app/src/main/res/values-ko/strings.xml` from
  `docs/wear-i18n-targets.md` (4-channel step).
- [ ] `app/` remainder triage: add the real labels to their `ko-parts` table and
  mark units/notation as exceptions in `scripts/english-copy-scan.cjs`, then
  drop the cleared rows from `tests/english-copy-baseline/`.
