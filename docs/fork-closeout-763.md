# Fork closeout: items 763 / 726

Audit of the Korean/design-language fork at `main` `95f5920d` (2026-12-05).
Device installation and the iPhone visual pass are item 713 and stay out of
this change.

## 1. Checks

| Check | Result |
|---|---|
| `npm ci` | installed 357 packages |
| `npx tsc -p tsconfig.json --noEmit` | clean |
| `npm test` (`tsc -p tests/tsconfig.json` + `node --test tests/*.test.cjs`) | 1610 tests, 1606 pass, 4 skipped, 0 fail |
| `./lint.sh` | exit 0; four pre-existing warnings (`onboarding-firmware-check-view-model.ts:6`, `health-live.ts:44`, `health-live.ts:45`, `health-chart.ts:435`) |
| Android build (`./build.sh`) | not run: this host has no JDK or Android SDK (`java`, `JAVA_HOME`, `ANDROID_HOME` all absent) |
| iOS build (`npm run build:ios`) | not run: Linux host, no Xcode |
| Kotlin suites (`npm run test:kotlin`) | not run: no JDK |
| Wear OS / Apple Watch builds | not run: no Android SDK / macOS |

The TypeScript app typecheck, the full Node suite (Korean sweep, table,
fork-shell and HUD tests included) and oxlint are green on this tree.

## 2. Korean copy

The table is `app/i18n/ko.ts` plus 39 parts under `app/i18n/ko-parts/`
(3305 entries after this change); `ui.language` defaults to `ko`
(`app/i18n/ko.ts:76-78`), and `en` passes every source through unchanged.

- `node scripts/english-copy-scan.cjs --counts` lists 300 known remainders in
  fourteen areas: assistant 100, microphones 32, evenhub 28, t3code 23,
  native 21, g2 19, calculator 17, navigate 15, roam 15, health 10,
  terminal 9, prompts 8, nightscout 2, flappy 1. Every one is in
  `tests/english-copy-baseline/` and the sweep test passes, so there are no
  unlisted findings. By inspection they are LLM prompts and tool
  descriptions, protocol identifiers and units, debug/layout dumps and
  log/error text; none is a sentence the glasses or phone draws in Korean
  mode.
- All string literals passed to `tr()`/`trFormat()` in `app/` were checked
  against the table. One was missing: `Defaults`, the iPhone Settings card
  heading (`app/phone-ui/fork-shell/settings-screen.ios.ts:280`). This
  change adds `"Defaults": "기본값"` to `app/i18n/ko-parts/phone-ui.ts`.
  The other two unmatched calls are the structural `"{0}\n\n{1}"` joins in
  `app/phone-ui/g1-flash-view-model.ts:89,91`.
- iOS native: every `FaceclawLocalized()`/`faceclawLocalized()` call site
  uses a literal that exists in `App_Resources/iOS/ko.lproj/FaceclawNative.strings`
  (77 keys, 0 missing). The Swift sources are checked by
  `tests/ko-table.test.cjs`, the phone pages by `localizePage` and the XML
  key check.
- Remaining known gap, left as found: Kotlin session statuses are displayed
  through exact-match `tr(status)` (`app/phone-ui/main-view-model.ts:202`)
  but several are absent from the table:
  - `GlassesSessionCore.kt:59-62`: `Glasses charging. Battery N%.` and
    `Glasses charging.`
  - `GlassesSessionG1.kt:544`: `Pairing with the glasses...`
  - `GlassesSessionG1.kt:799` and `GlassesSessionControls.kt:372`: the
    unpaired sentences (with an address on G2)
  - `VoiceCaptureSession.kt:617`: `Voice control failed: ...`

  These embed runtime values, so a table entry alone cannot match them; they
  need format-aware translation on the status path. That is not a wording
  change, so it is listed here rather than patched in this closeout.
- Apple Watch (`apple-watch/`) is English-only SwiftUI, and the Wear OS
  Korean batch is the still-open draft PR #30. Both are separate surfaces.

## 3. HUD rule audit (list only; no code changed)

Rules taken from the final design spec §1.1 and §2 (also stated in
`app/ui/fork-hud/hud.ts:1-19` and `:117-125`): ring gestures only, drawn as
notation A marks, two to three hints per screen; at most 25% lit pixels;
three brightness levels (255/144/80) plus antialiasing; no symbol glyphs.

Confirmed clean in the six core screens and the settings panel: hints match
the spec table (`launcher-hud.ts:81-85`, `ai-chat-hud.ts:74`,
`notifications-hud.ts:104-108`, `glance-hud.ts:96`, `navigate-hud.ts:139`,
`ring-menu.ts:203`), every hinted gesture is handled by that screen, and all
hint words are table keys.

Candidate violations / loose ends:

1. `app/apps/music/music-app.ts:135` and `:495` draw gesture *glyph text*
   (`GESTURE_CLICK`, `GESTURE_SCROLL_UP/DOWN`), not notation A marks. The
   player screen is not the spec §3.8 layout.
2. `app/apps/evenhub/store-layer.ts:238` draws `gestureHints()` as text
   (spec §3.10 not applied).
3. `app/apps/terminal/terminal-app.worker.ts:1667,1688,1709,1745,2377` draw
   text hints with double-click glyphs (spec §3.9 not applied).
4. `app/ui/fork-hud/hud-mode.ts:30` keeps only launcher, AI Chat and
   Notifications as full HUD windows; Music, Terminal and EvenHub keep the
   shell bars. Design remainder, not an input violation.
5. Long press reaches the app before the ring menu when the window claims
   it: `app/ui/shell/shell.ts:1145` with `holdToTalk` (AI Chat,
   `app/apps/ai-chat/ai-chat-app.ts:191`) and `claimsLongPress`
   (`app/apps/blocks/blocks-app.worker.ts:374`,
   `app/apps/minesweeper/minesweeper-app.worker.ts:364`). The spec makes hold-to-talk and the
   games' hold moves intentional, but read as "ring menu must open on every
   long press" these are the exceptions to review.
6. Watch swipes are accepted as extra input in the ring menu
   (`ring-menu.ts:240-257`) and the settings panel
   (`settings-panel.ts:69,360`). They fall back onto the ring's actions, so
   the ring scheme is unchanged; listed only because they are non-ring input
   paths.

Screen density measured on the current renderer (lit = value > 12, over
576x288):

| Screen | Lit |
|---|---|
| Launcher | 4.44% |
| AI Chat (listening) | 5.74% |
| Notifications | 7.03% |
| Glanceboard | 6.63% |
| Navigate (guiding) | 5.98% |
| Ring menu | 3.51% |
| Settings (Input & language, open) | 11.03% |
| Notifications, empty / access blocked | 1.77% / 3.52% |
| Glanceboard, no data / long event | 5.27% / 7.44% |
| Navigate, waiting / arrived | 1.45% / 3.86% |
| AI Chat, no answer, long question | 4.90% |

No screen reaches the 25% limit. The automated check
(`tests/fork-tuning.test.cjs:421-432`) covers only seven states and there is
no runtime guard, so other app windows are unmeasured; that is a coverage
gap, not a violation found here. Brightness stays within the three constants
(`app/ui/fork-hud/hud.ts:26-30`) with antialiasing; no forbidden symbol
characters are drawn by the HUD sources.

## 4. iPhone one-pass checklist

1. Faceclaw을 열어 설정 탭 맨 위 연결 카드에 "연결됨"과 안경/링 배터리가 보이는지.
2. 홈 탭에서 앱 7개가 한 줄로 보이고, 선택된 앱에 밑줄이 있는지.
3. 링 탭에서 짧게·두 번·길게·밀기 기호가 글래스 하단 안내와 같은 모양인지.
4. 어시스턴트 탭에서 질문을 보내고 답변이 두 줄로 잘려 보이는지.
5. 설정 탭에서 카드 4장(연결·런처·링 조작·기본값)과 "더 보기"가 순서대로 보이는지.
6. 설정의 언어에서 English로 바꿨다가 한국어로 되돌아오는지.
7. 안경 런처에서 밀기로 이동, 짧게 열기, 길게 링 메뉴가 되는지.
8. 링 메뉴 다섯 행(음성 입력·밝기·앱 전환·창 닫기·설정)과 두 번 닫기가 되는지.
9. 알림에서 밀기 이동·짧게 열기·두 번 뒤로, 읽은 알림이 흐린지.
10. 내비에서 짧게 지도 전환, 두 번 뒤로, 거리·도착 시간이 한국어인지.
