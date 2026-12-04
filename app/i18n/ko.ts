/**
 * Korean copy for this fork, kept in one table so upstream string edits do
 * not have to be re-translated in place: call sites keep their English
 * source and pass it through tr() where it is drawn. A string missing from
 * the table stays English. A source with values in it is written with
 * numbered slots ("Edit {0}") and drawn through trFormat(), so the Korean
 * can put the values where Korean word order wants them.
 *
 * Wording follows one glossary across the glasses and the phone: phone =
 * 휴대폰, watch = 워치, assistant = 어시스턴트, pair = 페어링, disconnect =
 * 연결 해제, tap/double-tap/hold = 탭/두 번 탭/길게 누르기 (더블탭 in hint
 * lines, as GESTURE_WORDS spells it), swipe = 밀기 ("밀어서 ..." in hints).
 * Descriptions end in -합니다; buttons and rows are short nouns; product
 * names (Faceclaw, Even, EvenHub, Apple Watch, Bluetooth, ...) stay Latin.
 *
 * Hangul here is limited to the KS X 1001 syllables the bundled Source Han
 * Sans SC Light face maps (graphics/hangul-glyphs.ts draws every Hangul code
 * point from it): no conjoining or compatibility jamo, and no middle dot,
 * ellipsis, em dash or curly quotes. tests/fork-tuning.test.cjs checks this,
 * and tests/ko-table.test.cjs checks every key against the app's sources.
 *
 * The table is this file's entries followed by one part per area of the app
 * (ko-parts/<area>.ts: an app under app/apps/, or a folder such as ui or
 * native), so work on different areas edits different files. A key belongs
 * to one part only; the same rules and checks cover every part.
 * scripts/english-copy-scan.cjs lists what each area still shows in English.
 *
 * The language is the "ui.language" setting: "ko" (also when unset) or
 * "en", which returns every source unchanged. It is read through the
 * settings store on each call, so a change applies on the next paint in
 * every isolate (app workers included).
 */
import { getStringSetting, setStringSetting } from "../native/settings-store";
import { ko as aiChatKo } from "./ko-parts/ai-chat";
import { ko as assistantKo } from "./ko-parts/assistant";
import { ko as blocksKo } from "./ko-parts/blocks";
import { ko as calculatorKo } from "./ko-parts/calculator";
import { ko as calendarKo } from "./ko-parts/calendar";
import { ko as commonKo } from "./ko-parts/common";
import { ko as compassKo } from "./ko-parts/compass";
import { ko as developerKo } from "./ko-parts/developer";
import { ko as evenhubKo } from "./ko-parts/evenhub";
import { ko as filesKo } from "./ko-parts/files";
import { ko as flappyKo } from "./ko-parts/flappy";
import { ko as freecellKo } from "./ko-parts/freecell";
import { ko as g2Ko } from "./ko-parts/g2";
import { ko as glanceboardKo } from "./ko-parts/glanceboard";
import { ko as healthKo } from "./ko-parts/health";
import { ko as launcherKo } from "./ko-parts/launcher";
import { ko as microphonesKo } from "./ko-parts/microphones";
import { ko as minesweeperKo } from "./ko-parts/minesweeper";
import { ko as musicKo } from "./ko-parts/music";
import { ko as nativeKo } from "./ko-parts/native";
import { ko as navigateKo } from "./ko-parts/navigate";
import { ko as nightscoutKo } from "./ko-parts/nightscout";
import { ko as onboardingKo } from "./ko-parts/onboarding";
import { ko as phoneUiKo } from "./ko-parts/phone-ui";
import { ko as pinballKo } from "./ko-parts/pinball";
import { ko as promptsKo } from "./ko-parts/prompts";
import { ko as rayneoKo } from "./ko-parts/rayneo";
import { ko as remoteKo } from "./ko-parts/remote";
import { ko as roamKo } from "./ko-parts/roam";
import { ko as t3codeKo } from "./ko-parts/t3code";
import { ko as teleprompterKo } from "./ko-parts/teleprompter";
import { ko as terminalKo } from "./ko-parts/terminal";
import { ko as timerKo } from "./ko-parts/timer";
import { ko as transcribeKo } from "./ko-parts/transcribe";
import { ko as translateKo } from "./ko-parts/translate";
import { ko as uiKo } from "./ko-parts/ui";
import { ko as utilKo } from "./ko-parts/util";
import { ko as weatherKo } from "./ko-parts/weather";

// The iOS native sentences (App_Resources/iOS/src/FaceclawLocalization.m and .swift) read
// the same setting, with the same default; keep the key and values in sync there.
export const UI_LANGUAGE_KEY = "ui.language";
export type UiLanguage = "ko" | "en";
export const DEFAULT_UI_LANGUAGE: UiLanguage = "ko";

/** Each language's name, written in that language (the picker shows both). */
export const UI_LANGUAGE_NAMES: Record<UiLanguage, string> = { ko: "한국어", en: "English" };

const TABLE: Record<string, string> = {
  // ---- Launcher and app titles ----
  "AI Chat": "AI 대화",
  "Notifications": "알림",
  "Glanceboard": "대시보드",
  "Navigate": "내비",
  "Music": "음악",
  "Terminal": "터미널",
  "Settings": "설정",
  "Timers": "타이머",
  "Calculator": "계산기",
  "Files": "파일",
  "Calendar": "캘린더",
  "Weather": "날씨",
  "Compass": "나침반",
  "Translate": "통역",
  "Transcribe": "받아쓰기",
  "Health": "건강",
  "Microphones": "마이크",
  "Teleprompter": "프롬프터",
  "Blocks": "블록",
  "Minesweeper": "지뢰찾기",
  "Freecell": "프리셀",
  "Pinball": "핀볼",
  "Flappy": "플래피",
  "Developer": "개발자",
  "Apps": "앱",

  // ---- System menu, window menu, gesture hints ----
  "System": "시스템",
  "Close window": "창 닫기",
  "Focus app switcher": "앱 전환으로 이동",
  "Voice input": "음성 입력",
  "Brightness": "밝기",
  "Debug": "디버그",
  "system menu": "시스템 메뉴",
  "app menu": "앱 메뉴",
  "menu": "메뉴",
  "back": "뒤로",
  "cancel": "취소",
  "close": "닫기",
  "done": "완료",
  "save": "저장",
  "next": "다음",
  "start": "시작",
  "stop": "중지",
  "Back": "뒤로",
  "Cancel": "취소",
  "Close": "닫기",
  "Done": "완료",
  "Yes": "예",
  "No": "아니요",
  "OK": "확인",
  "Send": "보내기",
  "Send to Assistant": "어시스턴트에게 보내기",
  "Type Into App": "앱에 입력",
  "Discard": "버리기",
  "Assistant": "어시스턴트",
  "(no tools registered)": "(등록된 도구 없음)",

  // ---- Settings sections ----
  "Display": "화면",
  "Voice": "음성",
  "Input & language": "입력 및 언어",
  "Advanced": "고급",
  "Show advanced settings": "고급 설정 표시",
  "Customization": "맞춤 설정",
  "API Keys": "API 키",
  "Phone display": "휴대폰 화면",
  "Watch": "워치",
  "Keyboard": "키보드",
  "Privacy": "개인정보",
  "About": "앱 정보",
  "Quit": "종료",

  // ---- Settings rows ----
  "Display language": "표시 언어",
  "Display mode": "화면 모드",
  "Auto minimum": "자동 최소 밝기",
  "Auto maximum": "자동 최대 밝기",
  "Auto light curve": "자동 밝기 곡선",
  "Screen timeout": "화면 꺼짐 시간",
  "Enable lock screen": "잠금 화면 사용",
  "Wake into last app": "마지막 앱 이어서 열기",
  "Menu animation": "메뉴 애니메이션",
  "Screen fade": "화면 페이드",
  "App switcher position": "앱 전환 위치",
  "Depth": "깊이",
  "Status bar position": "상태 표시줄 위치",
  "Status bar visibility": "상태 표시줄 표시",
  "Border": "테두리",
  "Battery indicators": "배터리 표시",
  "Style": "모양",
  "Time format": "시간 형식",
  "Temperature unit": "온도 단위",
  "Distance unit": "거리 단위",
  "Display new notifications": "새 알림 표시",
  "Notification filter": "알림 필터",
  "Speech language": "음성 인식 언어",
  "Wakeword Action (\"Hey Even\")": "호출어 동작",
  "Transcription Provider": "음성 인식 엔진",
  "Whisper server URL": "Whisper 서버 URL",
  "Whisper server model": "Whisper 서버 모델",
  "Whisper language": "Whisper 언어",
  "Whisper server key": "Whisper 서버 키",
  "Save Recording": "녹음 저장",
  "Assistant backend": "어시스턴트 백엔드",
  "Assistant model": "어시스턴트 모델",
  "On-phone model": "휴대폰 내장 모델",
  "Send to assistant without confirming": "확인 없이 어시스턴트에게 보내기",
  "Allow proactive agent actions": "에이전트 선제 동작 허용",
  "Bridge host": "브리지 호스트",
  "Bridge port": "브리지 포트",
  "Bridge token": "브리지 토큰",
  "Rotation": "화면 회전",
  "Preview color": "미리보기 색상",
  "Preview scaling": "미리보기 배율",
  "Touch mirror": "미러 터치",
  "Phone input style": "휴대폰 입력 방식",
  "Watch remote control": "워치 리모컨",
  "Watch can unlock glasses": "워치로 안경 잠금 해제",
  "Clockwise crown = next": "크라운 시계 방향 = 다음",
  "Vibrate on input": "입력 시 진동",
  "Sound effects": "효과음",
  "Mirror assistant to watch": "어시스턴트 응답을 워치에 표시",
  "Ring connection": "링 연결",
  "Firmware debug flags": "펌웨어 디버그 플래그",
  "Suspend EvenHub when screen off": "화면 꺼지면 EvenHub 일시 중지",
  "Use microphone control": "마이크 제어 사용",
  "Show BLE bandwidth usage": "BLE 대역폭 사용량 표시",
  "Faceclaw statistics": "Faceclaw 통계",
  "Privacy policy": "개인정보 처리방침",
  "License": "라이선스",
  "Acknowledgements": "감사의 글",
  "Disconnect from glasses": "안경 연결 해제",
  "Disconnect": "연결 해제",
  "Bluetooth keyboard": "Bluetooth 키보드",
  "Keybindings": "키 설정",

  // ---- Setting values ----
  "Auto": "자동",
  "On": "켜짐",
  "Off": "꺼짐",
  "Never": "안 함",
  "Always": "항상",
  "Below 50%": "50% 미만일 때",
  "Until dismissed": "닫을 때까지",
  "Left": "왼쪽",
  "Right": "오른쪽",
  "Bottom": "아래쪽",
  "Top": "위쪽",
  "Popup": "팝업",
  "Tall": "세로 확장",
  "Full Screen": "전체 화면",
  "Band \u00b7 Top": "띠 맨 위",
  "Band \u00b7 High": "띠 위쪽",
  "Band \u00b7 Middle": "띠 가운데",
  "Band \u00b7 Low": "띠 아래쪽",
  "Band \u00b7 Bottom": "띠 맨 아래",
  "With app switcher": "앱 전환과 함께",
  "In app switcher": "앱 전환 중에만",
  "All around": "전체",
  "Status line": "상태 표시줄 선",
  "None": "없음",
  "Icon": "아이콘",
  "Percentage": "퍼센트",
  "Stacked": "두 줄",
  "Stacked percentage": "두 줄 퍼센트",
  "Dense": "촘촘하게",
  "24-hour": "24시간제",
  "12-hour": "12시간제",
  "Celsius": "섭씨",
  "Fahrenheit": "화씨",
  "Kilometers": "킬로미터",
  "Miles": "마일",
  "Ring": "링",
  "Auto-Rotate": "자동 회전",
  "Always Portrait": "항상 세로",
  "Always Landscape": "항상 가로",
  "White": "흰색",
  "Green": "초록색",
  "Scaled": "확대",
  "Raw": "원본",
  "Minimal": "최소",
  "Full": "전체",
  "Voice Input": "음성 입력",
  "Turn Screen On": "화면 켜기",
  "Ignore": "무시",
  "On-phone": "휴대폰 내장",
  "My own agent (bridge)": "내 에이전트(브리지)",
  "Only via glasses": "안경으로만",
  "Via glasses + health sync": "안경 + 건강 동기화",
  "Direct to phone": "휴대폰에 직접",
  "Auto-detect": "자동 감지",
  "Korean": "한국어",
  "Japanese": "일본어",
  "Chinese": "중국어",
  "Spanish": "스페인어",
  "French": "프랑스어",
  "German": "독일어",
  "(not set)": "(설정 안 됨)",
  "(none)": "(없음)",

  // ---- Settings descriptions (primary sections) ----
  "The language of the glasses menus and the phone app. English shows the original text.": "안경 메뉴와 휴대폰 앱의 언어입니다. English를 고르면 영어 원문이 나옵니다.",
  "Auto uses Faceclaw's ambient-light curve; numbers set a fixed level. 2 is the dimmest level.":
    "자동은 Faceclaw의 주변 밝기 곡선을 따르고, 숫자는 밝기를 고정합니다. 2가 가장 어둡습니다.",
  "Lowest brightness Auto will select. Screen fades can still reach 2.": "자동 밝기가 고를 수 있는 최저 밝기입니다. 화면 페이드 중에는 2까지 내려갈 수 있습니다.",
  "Highest brightness Auto will select. A value below the minimum uses the minimum.": "자동 밝기가 고를 수 있는 최고 밝기입니다. 최저 밝기보다 낮게 정하면 최저 밝기를 씁니다.",
  "How long the display stays on after the last input before turning itself off. \"Never\" keeps it on until turned off manually.":
    "마지막 입력 후 화면이 꺼지기까지의 시간입니다. 안 함으로 두면 직접 끌 때까지 켜져 있습니다.",
  "Lock the glasses after they are taken off while the phone is locked. Unlocking the phone unlocks the glasses.":
    "휴대폰이 잠긴 상태에서 안경을 벗으면 안경도 잠깁니다. 휴대폰 잠금을 풀면 안경 잠금도 풀립니다.",
  "Waking the display with a double tap returns to the app you were using. Off: wake into the app switcher.":
    "두 번 탭해 화면을 켜면 쓰던 앱으로 돌아갑니다. 끄면 앱 전환 화면이 열립니다.",
  "Pop up new phone notifications on the glasses. A timed popup closes once left untouched that long; the notification stays on the phone and in the status bar.":
    "새 휴대폰 알림을 안경에 팝업으로 띄웁니다. 시간을 정해 두면 그동안 조작이 없을 때 팝업이 닫히고, 알림은 휴대폰과 상태 표시줄에 남습니다.",
  "What saying \"Hey Even\" does: start voice input, just turn the screen on, or nothing.":
    "\"Hey Even\"이라고 말하면 할 동작입니다. 음성 입력 시작, 화면만 켜기, 아무것도 안 함 중에서 고릅니다.",
  "Language cloud transcription expects (ElevenLabs, OpenAI Whisper, Soniox, and a Whisper server). Korean when unset. Auto-detect can miss short speech. On-device engines do not use this: Moonshine and on-device Whisper are English-only, and Apple's recognizer uses the iPhone's speech language.":
    "클라우드 음성 인식(ElevenLabs, OpenAI Whisper, Soniox, Whisper 서버)에 쓸 언어이며, 정하지 않으면 한국어입니다. 자동 감지는 짧은 말을 놓칠 수 있습니다. 기기 내장 엔진은 이 설정을 쓰지 않습니다. Moonshine과 기기 내장 Whisper는 영어만 지원하고, Apple 음성 인식은 iPhone의 음성 언어를 따릅니다.",
  "Show this app in the launcher, sidebar and watch remote. Off also stops its background work until you turn it back on.":
    "런처, 사이드바, 워치 리모컨에 이 앱을 표시합니다. 끄면 다시 켤 때까지 백그라운드 작업도 멈춥니다.",
  "Which device the touchpad on the phone's main screen imitates. Ring (the default): vertical swipes scroll; tap, double-tap and hold are the ring's click, double-click and long-press. Watch: swipes navigate, tap selects, double-tap or two fingers goes back, a hold opens the menu.":
    "휴대폰 메인 화면의 터치패드가 흉내 낼 기기입니다. 링(기본): 위아래로 밀면 스크롤하고, 탭, 두 번 탭, 길게 누르기가 링의 클릭, 더블클릭, 길게 누르기가 됩니다. 워치: 밀면 이동하고, 탭하면 선택하며, 두 번 탭하거나 두 손가락으로 탭하면 뒤로 가고, 길게 누르면 메뉴가 열립니다.",
  "Who answers assistant queries: an LLM called from the phone (a cloud API with your key, or the downloaded on-phone model), or your own long-running agent (e.g. OpenClaw) reached through the faceclaw-agent-bridge plugin.":
    "어시스턴트 질문에 답할 대상입니다. 휴대폰에서 부르는 LLM(내 키로 쓰는 클라우드 API 또는 내려받은 휴대폰 내장 모델)이나, faceclaw-agent-bridge 플러그인으로 연결한 상시 실행 에이전트(예: OpenClaw) 중에서 고릅니다.",
  "Show the advanced sections: customization, API keys, phone display, watch, keyboard, developer, privacy and about.":
    "맞춤 설정, API 키, 휴대폰 화면, 워치, 키보드, 개발자, 개인정보, 앱 정보 항목을 표시합니다.",
  "Close the Bluetooth connection to the glasses and return them to standby.": "안경과의 Bluetooth 연결을 해제하고 안경을 대기 상태로 돌립니다.",

  // ---- Phone app ----
  "Pair glasses": "안경 페어링",
  "Pair Glasses": "안경 페어링",
  "Permissions": "권한",
  "Conversations": "대화",
  "Take screenshot": "화면 캡처",
  "Record screen": "화면 녹화",
  "Stop recording": "녹화 중지",
  "Check firmware": "펌웨어 확인",
  "Install custom firmware": "커스텀 펌웨어 설치",
  "Uninstall custom firmware": "커스텀 펌웨어 제거",
  "Attention needed": "확인 필요",
  "Open Even app settings": "Even 앱 설정 열기",
  "Open Even App Settings": "Even 앱 설정 열기",
  "Open phone settings": "휴대폰 설정 열기",
  "Allow unrestricted background usage": "백그라운드 사용 제한 해제",
  "Android will slow Faceclaw to a crawl when the phone screen is off unless it is exempt from battery optimization.":
    "배터리 최적화에서 제외하지 않으면 휴대폰 화면이 꺼졌을 때 Android가 Faceclaw를 아주 느리게 만듭니다.",
  "Prepare G2 fonts": "G2 글꼴 준비",
  "Submit": "보내기",
  "Connect": "연결",
  "Disconnecting...": "연결 해제 중...",
  "Connected": "연결됨",
  "Charging": "충전 중",
  "Disconnecting": "연결 해제 중",
  "Reconnecting": "다시 연결 중",
  "Connecting": "연결 중",
  "Failed": "실패",
  "Preview": "미리보기",
  "Disconnected": "연결 안 됨",
  "Connection status": "연결 상태",
  "Installed": "설치됨",
  "Install": "설치",
  "Battery": "배터리",
  "Apple Watch app": "Apple Watch 앱",
  "Language": "언어",
  "Apps on the glasses": "안경에 표시할 앱",
  "Optional": "선택",
  "Glasses": "안경",
  "Ring (optional)": "링(선택)",
  "Selected": "선택됨",
  "Enter addresses manually": "주소 직접 입력",
  "Your Devices": "내 기기",
  "Which devices do you have?": "어떤 기기를 쓰시나요?",
  "Accessories": "액세서리",
  "Even R1 ring": "Even R1 링",
  "Install on Apple Watch": "Apple Watch에 설치",
  "Next": "다음",
  "Configure Devices": "기기 설정",
  "Configure the MAC addresses for the G2 headset arms and optional R1 ring. This page does not test a connection.":
    "G2 안경다리 양쪽과 R1 링(선택)의 MAC 주소를 설정합니다. 이 화면에서는 연결을 확인하지 않습니다.",
  "Right arm MAC": "오른쪽 안경다리 MAC",
  "Left arm MAC": "왼쪽 안경다리 MAC",
  "R1 ring MAC (optional)": "R1 링 MAC(선택)",
  "Load paired devices": "페어링된 기기 불러오기",
  "Scan for glasses": "안경 찾기",
  "Privacy Policy": "개인정보 처리방침",
  "License (GPLv3)": "라이선스(GPLv3)",
  "Ask about conversations": "대화 내용 묻기",
  "Ask AI": "AI에게 묻기",
  "Speakers": "화자",
  "Delete conversation": "대화 삭제",
  "Keyboard input": "키보드 입력",
  "Shown on the glasses only. Tap to type.": "안경에만 표시됩니다. 탭해서 입력하세요.",
  "Type a message": "메시지 입력",
  "Skip": "건너뛰기",
  "Continue": "계속",
  "Disconnect Other Apps": "다른 앱 연결 해제",
  "Agree": "동의",
  "Before You Continue": "시작하기 전에",
  "Custom Firmware Required": "커스텀 펌웨어 필요",
  "Flash Firmware": "펌웨어 설치",
  "Like the watch remote: swipes navigate, tap selects, double-tap or two fingers goes back, a hold opens the menu.":
    "워치 리모컨처럼 밀면 이동하고 탭하면 선택합니다. 두 번 탭하거나 두 손가락으로 탭하면 뒤로 가고, 길게 누르면 메뉴가 열립니다.",
  "Like the R1's touch strip: vertical swipes scroll; tap, double-tap and hold are click, double-click and long-press.":
    "R1 링의 터치 스트립처럼 위아래로 밀면 스크롤하고, 탭, 두 번 탭, 길게 누르기가 각각 클릭, 더블클릭, 길게 누르기가 됩니다.",
  "More settings are in the Settings app on the glasses: hold the ring for the menu and pick Settings. Hidden apps are switched back on in Settings > Apps.":
    "나머지 설정은 안경의 설정 앱에 있습니다. 링을 길게 눌러 메뉴에서 설정을 고르세요. 숨긴 앱은 설정의 앱 항목에서 다시 켤 수 있습니다.",
  "Configure devices": "기기 설정",
  "Connection details": "연결 정보",

  // ---- Compact HUD (ui/fork-hud/) ----
  "hold to talk": "길게 눌러 말하기",
  "Listening sensitivity": "음성 감지 감도",
  "Screen brightness": "화면 밝기",
  "Open all settings": "모든 설정 열기",
  "AI chat": "AI 대화",
  "tap for menu": "탭해서 메뉴",
  "Listening": "듣는 중",
  "Waiting": "대기 중",
  "Hold to talk to your assistant.": "길게 눌러 어시스턴트에게 말하세요.",
  "No upcoming events": "예정된 일정 없음",
  "Glasses battery": "안경 배터리",
  "Ring battery": "링 배터리",
  "Move": "이동",
  "Open": "열기",
  "Menu": "메뉴",
  "Talk": "말하기",
  "Select": "선택",
  "Change": "바꾸기",
  "Map": "지도",
  "Switch apps": "앱 전환",
  "Assistant tools": "어시스턴트 도구",
  "The assistant tools each app has registered, including ones switched off right now.":
    "현재 꺼진 도구를 포함해 각 앱이 등록한 어시스턴트 도구입니다.",
  "Connect glasses to receive iPhone notifications.": "안경을 연결하면 iPhone 알림을 받습니다.",
  "No current iOS notifications.": "지금 iOS 알림이 없습니다.",
  "Grant permission on your phone to view notifications on the glasses.": "안경에서 알림을 보려면 휴대폰에서 권한을 허용하세요.",
  "Connecting to Android notifications...": "Android 알림에 연결하는 중...",
  "No current Android notifications.": "지금 Android 알림이 없습니다.",
  "No events": "일정 없음",
  "No notifications": "알림 없음",
  "Clear skies": "맑음",
  "Partly cloudy": "구름 조금",
  "Cloudy": "흐림",
  "Fog": "안개",
  "Windy": "바람",
  "Drizzle": "이슬비",
  "Showers": "소나기",
  "Rain": "비",
  "Thunderstorms": "뇌우",
  "Snow": "눈",
  "Sleet": "진눈깨비",
  "Waiting for GPS": "GPS 대기 중",
  "Arrive": "도착",
  "Depart": "출발",
  "Roundabout": "회전교차로",
  "Turn right": "우회전",
  "Turn left": "좌회전",
  "Bear right": "오른쪽 방향",
  "Bear left": "왼쪽 방향",
  "Sharp right": "급우회전",
  "Sharp left": "급좌회전",
  "Go straight": "직진",
  "Make a U-turn": "유턴",
  "Compact HUD": "간결 HUD",
  "One-glance layouts for the launcher, AI Chat, Notifications, Glanceboard, Navigate and the ring menu (hold the ring). Off restores the original screens.":
    "런처, AI 대화, 알림, 대시보드, 내비와 링 메뉴(링 길게 누르기)를 한눈에 보는 화면으로 바꿉니다. 끄면 원래 화면으로 돌아갑니다.",
  "Korean font": "한글 글꼴",
  "Draws Korean in Noto Sans KR at any size, bold in bold faces. Off uses the glasses font: light only, at most 20 px. Applies after Faceclaw restarts.":
    "한글을 크기와 관계없이 Noto Sans KR로 표시하고, 굵은 글꼴에서는 굵게 표시합니다. 끄면 안경 글꼴(가는 글씨, 최대 20px)을 씁니다. Faceclaw를 다시 시작하면 적용됩니다.",
  "How readily voice input hears you start speaking. Higher catches quieter speech; lower ignores more background noise.":
    "말을 시작했을 때 음성 입력이 얼마나 쉽게 알아챌지 정합니다. 높이면 작은 목소리도 잡고, 낮추면 주변 소음을 더 걸러냅니다.",

  // ---- Onboarding (phone-ui/onboarding-view-model.ts, onboarding-devices-view-model.ts) ----
  "Perching on the faces of giants": "거인의 얼굴 위에 올라앉아",
  "This software provides a custom user interface and functionality for the {0} smart glasses. It is not created or supported by {1}. If this software somehow breaks your headset, this is not {2} fault and is not covered by the hardware's warranty. If this software doesn't break your headset, using this software may void the hardware's warranty anyways, at the sole discretion of {1}. This software is beta; don't rely on it for anything critically important.":
    "이 소프트웨어는 {0} 스마트 안경용 사용자 인터페이스와 기능을 따로 만들어 제공합니다. {1}에서 만들거나 지원하는 소프트웨어가 아닙니다. 이 소프트웨어 때문에 헤드셋이 고장 나더라도 {1}의 책임이 아니며 하드웨어 보증도 받을 수 없습니다. 고장 나지 않더라도 이 소프트웨어를 쓰면 {1}의 단독 재량에 따라 하드웨어 보증이 무효가 될 수 있습니다. 이 소프트웨어는 베타 버전이니 아주 중요한 일에는 의존하지 마세요.",
  "Even Realities G1 and G2 and RayNeo iO": "Even Realities G1, G2, RayNeo iO",
  "Even Realities or RayNeo": "Even Realities 또는 RayNeo",
  "Faceclaw only runs on {0} glasses that have Faceclaw's custom firmware installed. Next, Faceclaw will pair with your glasses, check their firmware, and install the custom firmware if it isn't there yet.":
    "Faceclaw는 Faceclaw 커스텀 펌웨어를 설치한 {0} 안경에서만 실행됩니다. 이제 Faceclaw가 안경과 페어링하고 펌웨어를 확인한 뒤, 커스텀 펌웨어가 없으면 설치합니다.",
  "Flashing replaces the official firmware.": "설치하면 공식 펌웨어가 커스텀 펌웨어로 바뀝니다.",
  "You can return to the official firmware later from Faceclaw, as version {0}.": "나중에 Faceclaw에서 공식 펌웨어 {0} 버전으로 되돌릴 수 있습니다.",
  "You can return to RayNeo's firmware later from Faceclaw's menu.": "나중에 Faceclaw 메뉴에서 RayNeo 펌웨어로 되돌릴 수 있습니다.",
  "You can uninstall and return to the official firmware later, by reconnecting the official Even Realities app.":
    "나중에 공식 Even Realities 앱에 다시 연결하면 커스텀 펌웨어를 제거하고 공식 펌웨어로 되돌릴 수 있습니다.",
  "Installing custom firmware is not covered by warranty.": "커스텀 펌웨어 설치는 보증 대상이 아닙니다.",
  "Not ready? Go back to Your Devices and choose Preview Only to explore Faceclaw on your phone's screen instead.":
    "아직 준비가 안 됐나요? 내 기기로 돌아가 미리보기 전용을 고르면 휴대폰 화면에서 Faceclaw를 둘러볼 수 있습니다.",
  "Preview Only": "미리보기 전용",
  "No glasses: explore Faceclaw on your phone's screen": "안경 없이 휴대폰 화면에서 Faceclaw를 둘러봅니다",
  "Not supported on iOS yet": "iOS에서는 아직 지원하지 않습니다",
  "Wear OS watch": "Wear OS 워치",
  "Faceclaw is installed on your watch.": "워치에 Faceclaw가 설치되어 있습니다.",

  // ---- Permissions (phone-ui/permissions-view-model.ts) ----
  "Nearby Devices": "근처 기기",
  "Needed to communicate with your smart glasses over Bluetooth.": "Bluetooth로 스마트 안경과 통신하는 데 필요합니다.",
  "Send Notifications": "알림 보내기",
  "A notification will be pinned, to keep Faceclaw running while your phone screen is off.": "휴대폰 화면이 꺼져 있어도 Faceclaw가 계속 실행되도록 알림이 고정됩니다.",
  "Battery Optimization": "배터리 최적화",
  "Needed to keep running while your phone screen is off.": "휴대폰 화면이 꺼져 있을 때도 계속 실행하는 데 필요합니다.",
  "Read Notifications": "알림 읽기",
  "Needed to display your Android notifications on the glasses.": "Android 알림을 안경에 표시하는 데 필요합니다.",
  "Microphone": "마이크",
  "Needed to use voice input.": "음성 입력에 필요합니다.",
  "Location": "위치",
  "Needed to use location-based features like navigation inside glasses apps.": "안경 앱에서 길 안내 같은 위치 기반 기능을 쓰는 데 필요합니다.",
  "Needed to display your calendar on the glasses.": "안경에 캘린더 일정을 표시하는 데 필요합니다.",
  "All Files Access": "모든 파일 접근",
  "Needed to browse and view files in the Files app on the glasses.": "안경의 파일 앱에서 파일을 찾아보고 여는 데 필요합니다.",
  "Optional: display upcoming events in Calendar and Glanceboard on your glasses. Choose Full Access when asked.":
    "선택 사항: 안경의 캘린더와 대시보드에 다가오는 일정을 표시합니다. 권한을 물으면 전체 접근 허용을 고르세요.",
  "Optional: show and control what's playing in Apple Music, and play your music library, from the glasses.":
    "선택 사항: 안경에서 Apple Music의 재생 중인 곡을 보고 제어하며, 보관함의 음악을 재생합니다.",
  "Faceclaw uses Bluetooth to communicate with your smart glasses. Calendar and Apple Music access are optional. Tap a card to allow access; a checkmark means access is allowed.":
    "Faceclaw는 Bluetooth로 스마트 안경과 통신합니다. 캘린더와 Apple Music 접근은 선택 사항입니다. 카드를 탭해 접근을 허용하세요. 체크 표시는 허용되었다는 뜻입니다.",
  "Faceclaw uses these {0} permissions. Tap a card to grant one; a checkmark means it is already granted. Optional permissions can also be granted later, from the Permissions item in the main-screen menu.":
    "Faceclaw가 쓰는 {0} 권한입니다. 카드를 탭해 권한을 허용하세요. 체크 표시는 이미 허용되었다는 뜻입니다. 선택 권한은 나중에 메인 화면 메뉴의 권한에서도 허용할 수 있습니다.",
  "Tap a card to grant a permission; a checkmark means it is already granted.": "카드를 탭해 권한을 허용하세요. 체크 표시는 이미 허용되었다는 뜻입니다.",
  "Missing Permissions": "권한 누락",
  "You haven't enabled all of the necessary permissions. Are you sure you want to continue?": "필요한 권한을 모두 허용하지 않았습니다. 그래도 계속할까요?",
  "Go Back": "돌아가기",
  "{0} Unavailable": "{0} 사용 불가",

  // ---- Phone main screen and accessibility labels (phone-ui/main-page*.ts, *.xml) ----
  "More options": "더보기",
  "Interactive glasses screen preview": "조작할 수 있는 안경 화면 미리보기",
  "Preview only": "미리보기 전용",
  "\u25cf\u25cf wake": "더블탭 화면 켜기",
  "R1 ring MAC": "R1 링 MAC",
  "Recent inputs": "최근 입력",
  "The G2 fonts have not been extracted, so EvenHub apps will render with fallback fonts. Preparing them downloads the official firmware to extract its fonts; your glasses are not reflashed.":
    "G2 글꼴을 아직 추출하지 않아 EvenHub 앱이 대체 글꼴로 표시됩니다. 준비하면 글꼴을 추출하려고 공식 펌웨어를 내려받으며, 안경 펌웨어를 다시 설치하지는 않습니다.",

  // ---- Clock (ui/clock-format.ts) ----
  "{0} AM": "오전 {0}",
  "{0} PM": "오후 {0}",

  // ---- Glasses Settings: menus and states (ui/dashboard/settings-menus.ts) ----
  "Auto-brightness": "자동 밝기",
  "Adjust the minimum, maximum, and ambient-light curve used by Auto brightness.": "자동 밝기가 쓰는 최저 밝기, 최고 밝기, 주변 밝기 곡선을 조절합니다.",
  "Animations": "애니메이션",
  "Speed up, slow down, or turn off menu and icon-grid motion and the fade when the screen turns on and off.":
    "메뉴와 아이콘 격자의 움직임, 화면을 켜고 끌 때의 페이드를 빠르게 하거나 느리게 하거나 끕니다.",
  "Choose which apps' new notifications pop up on the glasses. All of them still appear in the Notifications app.":
    "새 알림을 안경에 팝업으로 띄울 앱을 고릅니다. 모든 알림은 그대로 알림 앱에 표시됩니다.",
  "Top-bar battery indicators for the phone, watch, glasses, and ring: their style, and whether each shows always, only when low, or never.":
    "휴대폰, 워치, 안경, 링의 상단 바 배터리 표시입니다. 모양과 함께, 각각 항상 표시할지, 배터리가 부족할 때만 표시할지, 표시하지 않을지 정합니다.",
  "ready": "준비됨",
  "downloaded": "다운로드됨",
  "not downloaded": "다운로드 안 됨",
  "unavailable": "사용 불가",
  "{0}% of {1}": "{1} 중 {0}%",
  "Download ({0})": "다운로드({0})",
  "Cancel download": "다운로드 취소",
  "Delete model": "모델 삭제",
  "Apple Intelligence's on-device model answers assistant queries on the phone itself, with no API key or cloud service. Needs iOS 26 and an iPhone that supports Apple Intelligence, with Apple Intelligence turned on in iOS Settings. Faster and more private than the cloud models, but simpler, with a short memory. Used automatically when no API key is set.":
    "Apple Intelligence 기기 내장 모델이 API 키나 클라우드 서비스 없이 휴대폰에서 직접 어시스턴트 질문에 답합니다. iOS 26과 Apple Intelligence를 지원하는 iPhone이 필요하며, iOS 설정에서 Apple Intelligence를 켜야 합니다. 클라우드 모델보다 빠르고 개인정보 보호에 유리하지만, 더 단순하고 기억이 짧습니다. API 키가 없으면 자동으로 쓰입니다.",
  "{0} ({1} download over Wi-Fi recommended). Answers assistant queries on the phone itself, with no API key or cloud service. Slower and simpler than the cloud models, but free and private. Used automatically when no API key is set. An interrupted download resumes where it left off.":
    "{0}({1}, Wi-Fi로 다운로드 권장). API 키나 클라우드 서비스 없이 휴대폰에서 직접 어시스턴트 질문에 답합니다. 클라우드 모델보다 느리고 단순하지만, 무료이고 개인정보가 밖으로 나가지 않습니다. API 키가 없으면 자동으로 쓰입니다. 다운로드가 끊기면 멈춘 곳부터 이어 받습니다.",
  "On-device model: {0}": "기기 내장 모델: {0}",
  "{0} ({1} download). Transcribes voice input on the phone itself, with no API key or cloud service. Required for its matching Transcription Provider option; the other providers work without it. An interrupted download resumes where it left off.":
    "{0}({1} 다운로드). API 키나 클라우드 서비스 없이 휴대폰에서 직접 음성 입력을 받아씁니다. 음성 인식 엔진에서 같은 이름의 옵션을 쓰려면 필요하며, 다른 엔진은 이 모델 없이 동작합니다. 다운로드가 끊기면 멈춘 곳부터 이어 받습니다.",
  "This device can't pair with an Apple Watch.": "이 기기는 Apple Watch와 페어링할 수 없습니다.",
  "Google Play services is unavailable on this phone, so no watch can connect.": "이 휴대폰에서는 Google Play 서비스를 쓸 수 없어 워치를 연결할 수 없습니다.",
  "The Faceclaw app is installed on your Apple Watch.": "Apple Watch에 Faceclaw 앱이 설치되어 있습니다.",
  "Your Apple Watch doesn't have the Faceclaw app.": "Apple Watch에 Faceclaw 앱이 없습니다.",
  "No Apple Watch is paired with this iPhone.": "이 iPhone과 페어링된 Apple Watch가 없습니다.",
  "Connected to {0}.": "{0}에 연결되었습니다.",
  "a watch": "워치",
  "No watch connected. Install the Faceclaw watch app (wear/ in the source tree) on a Wear OS watch paired with this phone.":
    "연결된 워치가 없습니다. 이 휴대폰과 페어링된 Wear OS 워치에 Faceclaw 워치 앱(소스 트리의 wear/)을 설치하세요.",
  "Font": "글꼴",
  "Typeface for UI text on the glasses: a bitmap Terminus variant or any installed TTF face at a chosen weight and size. Install more fonts from the Files app.":
    "안경 UI 글자에 쓸 글꼴입니다. 비트맵 Terminus 글꼴이나 설치된 TTF 글꼴을 원하는 굵기와 크기로 고를 수 있습니다. 글꼴은 파일 앱에서 더 설치할 수 있습니다.",
  "Pair a Bluetooth keyboard with the glasses. It types into Terminal sessions, and its arrow keys, Enter and Escape work everywhere as scroll, select and back.":
    "안경에 Bluetooth 키보드를 페어링합니다. 터미널 세션에 입력할 수 있고, 화살표 키, Enter, Esc는 어디서나 스크롤, 선택, 뒤로로 동작합니다.",
  "Choose what keys do: arrows, Enter, Esc and a mouse's buttons and wheel navigate by default, and any key (or a remote's button) can be bound to select, back, a swipe, a scroll or a menu.":
    "키마다 할 동작을 정합니다. 기본으로 화살표, Enter, Esc, 마우스 버튼과 휠로 이동하며, 어떤 키(또는 리모컨 버튼)든 선택, 뒤로, 밀기, 스크롤, 메뉴에 지정할 수 있습니다.",
  "Input tokens": "입력 토큰",
  "Allow another app to provide ring/watch input, type into the foreground window, or send messages to the voice assistant. Create tokens with individual permissions and revoke them here.":
    "다른 앱이 링이나 워치 입력을 보내고, 앞에 있는 창에 입력하거나, 음성 어시스턴트에 메시지를 보낼 수 있게 합니다. 권한별로 토큰을 만들고 여기서 취소할 수 있습니다.",
  "Direct (Even G1)": "직접 연결(Even G1)",
  "Direct (RayNeo iO)": "직접 연결(RayNeo iO)",

  // ---- Glasses Settings: values (ui/dashboard-settings.ts, ui/animation-speed.ts) ----
  "(empty)": "(비어 있음)",
  "Disabled": "사용 안 함",
  "Very Fast": "아주 빠르게",
  "Fast": "빠르게",
  "Normal": "보통",
  "Slow": "느리게",
  "1min": "1분",
  "+{0} (nearer)": "+{0}(가깝게)",
  "{0} (farther)": "{0}(멀게)",
  "Use global": "전체 설정 따르기",
  "Tall sessions (default)": "세로 확장 세션(기본)",
  "Phone": "휴대폰",
  "On-device (Moonshine)": "기기 내장(Moonshine)",
  "On-device (Whisper)": "기기 내장(Whisper)",
  "Whisper server (self-hosted)": "Whisper 서버(직접 운영)",
  "Hermes agent": "Hermes 에이전트",
  "OpenAI-compatible": "OpenAI 호환",

  // ---- Glasses Settings: labels (ui/dashboard-settings.ts) ----
  "Enable": "사용",
  "Hermes URL": "Hermes URL",
  "Hermes key": "Hermes 키",
  "Agent bridge port": "에이전트 브리지 포트",
  "Agent bridge auth token": "에이전트 브리지 인증 토큰",
  "Compatible API URL": "호환 API URL",
  "Compatible API key": "호환 API 키",
  "Compatible model ID": "호환 모델 ID",
  "Venice web search": "Venice 웹 검색",
  "ElevenLabs key": "ElevenLabs 키",
  "OpenAI key": "OpenAI 키",
  "Soniox key": "Soniox 키",
  "Anthropic key": "Anthropic 키",
  "Mapbox token": "Mapbox 토큰",
  "Client ID": "클라이언트 ID",
  "New connection": "새 연결",
  "SSH password": "SSH 비밀번호",
  "T3 Code pairing link": "T3 Code 페어링 링크",
  "Wake when a thread needs you": "스레드가 응답을 기다리면 깨우기",
  "App URL": "앱 URL",
  "Launch presets": "실행 프리셋",
  "Auto-reconnect": "자동 재연결",
  "Wake glasses on terminal bell": "터미널 벨이 울리면 안경 깨우기",
  "Roam graph name": "Roam 그래프 이름",
  "Roam API token": "Roam API 토큰",
  "Nightscout site URL": "Nightscout 사이트 URL",
  "Nightscout API token": "Nightscout API 토큰",
  "Always show in status bar": "상태 표시줄에 항상 표시",
  "Missed-bolus alerts": "볼루스 누락 알림",
  "Missed-bolus alert cooldown": "볼루스 누락 알림 간격",
  "Home address": "집 주소",
  "Work address": "회사 주소",
  "Remember recent destinations": "최근 목적지 기억",
  "Saved destinations": "저장한 목적지",
  "Recent destinations": "최근 목적지",
  "Destination name": "목적지 이름",
  "Destination address": "목적지 주소",
  "Email": "이메일",
  "Password": "비밀번호",

  // ---- Glasses Settings: edit screens (ConfigSettingString editorTitle on the phone, glassesEditTitle on the glasses) ----
  "Edit {0}": "{0} 편집",
  "Look at the phone app to type a value.": "휴대폰 앱에서 값을 입력하세요.",
  "Hermes API server (e.g. http://host:8642/v1)": "Hermes API 서버(예: http://host:8642/v1)",
  "Edit Hermes URL": "Hermes URL 편집",
  "Hermes API server key": "Hermes API 서버 키",
  "Edit Hermes key": "Hermes 키 편집",
  "Agent bridge host (tailscale IP, or a wss:// URL)": "에이전트 브리지 호스트(Tailscale IP 또는 wss:// URL)",
  "Edit bridge host": "브리지 호스트 편집",
  "Edit bridge port": "브리지 포트 편집",
  "Edit bridge token": "브리지 토큰 편집",
  "OpenAI-compatible API root": "OpenAI 호환 API 루트",
  "Edit compatible API URL": "호환 API URL 편집",
  "OpenAI-compatible API key (optional)": "OpenAI 호환 API 키(선택)",
  "Edit compatible API key": "호환 API 키 편집",
  "OpenAI-compatible model ID": "OpenAI 호환 모델 ID",
  "Edit compatible model ID": "호환 모델 ID 편집",
  "ElevenLabs API key": "ElevenLabs API 키",
  "Edit ElevenLabs key": "ElevenLabs 키 편집",
  "OpenAI API key": "OpenAI API 키",
  "Edit OpenAI key": "OpenAI 키 편집",
  "Soniox API key": "Soniox API 키",
  "Edit Soniox key": "Soniox 키 편집",
  "Whisper server URL (e.g. http://100.x.y.z:8004/v1)": "Whisper 서버 URL(예: http://100.x.y.z:8004/v1)",
  "Edit Whisper server URL": "Whisper 서버 URL 편집",
  "Whisper model id (empty: server's first)": "Whisper 모델 ID(비우면 서버의 첫 모델)",
  "Edit Whisper model": "Whisper 모델 편집",
  "Language code, e.g. en or sk (empty: auto)": "언어 코드(예: en 또는 sk, 비우면 자동)",
  "Edit Whisper language": "Whisper 언어 편집",
  "Whisper server API key (optional)": "Whisper 서버 API 키(선택)",
  "Edit Whisper server key": "Whisper 서버 키 편집",
  "Anthropic API key": "Anthropic API 키",
  "Edit Anthropic key": "Anthropic 키 편집",
  "Mapbox public token (pk.\u2026)": "Mapbox 공개 토큰(pk.로 시작)",
  "Edit Mapbox token": "Mapbox 토큰 편집",
  "Spotify client ID (from your app in the Spotify Developer Dashboard)": "Spotify 클라이언트 ID(Spotify Developer Dashboard의 내 앱에서 확인)",
  "Edit Spotify client ID": "Spotify 클라이언트 ID 편집",
  "Connection (ssh://user@host or g2mirror://token@host)": "연결(ssh://user@host 또는 g2mirror://token@host)",
  "Add connection": "연결 추가",
  "T3 Code pairing link (from `t3 pair`)": "T3 Code 페어링 링크(`t3 pair`로 생성)",
  "Pair T3 Code": "T3 Code 페어링",
  "EvenHub app URL (http:// or https://)": "EvenHub 앱 URL(http:// 또는 https://)",
  "Load app from URL": "URL에서 앱 불러오기",
  "g2mirror launch presets (comma-separated)": "g2mirror 실행 프리셋(쉼표로 구분)",
  "Edit launch presets": "실행 프리셋 편집",
  "Edit Roam graph": "Roam 그래프 편집",
  "Roam API token (roam-graph-token-...)": "Roam API 토큰(roam-graph-token-...)",
  "Edit Roam token": "Roam 토큰 편집",
  "Edit Nightscout URL": "Nightscout URL 편집",
  "Edit API token": "API 토큰 편집",
  "Missed-bolus alert cooldown (min)": "볼루스 누락 알림 간격(분)",
  "Set Home address": "집 주소 설정",
  "Set Work address": "회사 주소 설정",
  "Destination name (e.g. Gym)": "목적지 이름(예: 헬스장)",
  "Destination address or place name": "목적지 주소 또는 장소 이름",
  "Edit Even email": "Even 이메일 편집",
  "Edit Even password": "Even 비밀번호 편집",
  "Search EvenHub": "EvenHub 검색",

  // ---- Glasses Settings: descriptions (ui/dashboard-settings.ts) ----
  "How the top bar shows battery levels: a gauge icon or exact percentage beside the label, a compact gauge or percentage with the label stacked above it, or (dense) a device icon beside each gauge with two indicators stacked per column.":
    "상단 바에 배터리를 표시하는 방식입니다. 아이콘과 퍼센트는 라벨 옆에 게이지나 정확한 퍼센트를, 두 줄은 라벨 아래에 작은 게이지나 퍼센트를 놓고, 촘촘하게는 게이지마다 기기 아이콘을 붙여 한 열에 두 개씩 쌓습니다.",
  "When the top bar shows the Phone battery: always, only once it drops below 50%, or never.":
    "상단 바에 휴대폰 배터리를 표시할 때를 정합니다. 항상, 50% 미만일 때만, 또는 표시 안 함 중에서 고릅니다.",
  "When the top bar shows the Glasses battery: always, only once it drops below 50%, or never.":
    "상단 바에 안경 배터리를 표시할 때를 정합니다. 항상, 50% 미만일 때만, 또는 표시 안 함 중에서 고릅니다.",
  "When the top bar shows the R1 battery: always, only once it drops below 50%, or never.":
    "상단 바에 R1 배터리를 표시할 때를 정합니다. 항상, 50% 미만일 때만, 또는 표시 안 함 중에서 고릅니다.",
  "When the top bar shows the Watch battery: always, only once it drops below 50%, or never.":
    "상단 바에 워치 배터리를 표시할 때를 정합니다. 항상, 50% 미만일 때만, 또는 표시 안 함 중에서 고릅니다.",
  "Whether the top-bar clock and other times of day, such as Navigate's arrival time, show 24-hour or 12-hour time.":
    "상단 바 시계와 내비 도착 시간 같은 시각을 24시간제로 표시할지 12시간제로 표시할지 정합니다.",
  "Whether the Weather app, its top-bar indicator, and the Glanceboard's system card show temperatures in Fahrenheit or Celsius.":
    "날씨 앱, 상단 바의 날씨 표시, 대시보드 시스템 카드의 기온을 화씨로 표시할지 섭씨로 표시할지 정합니다.",
  "Whether the Weather app shows wind speed in mph or km/h, and the Navigate app shows distances in miles and feet or kilometers and meters.":
    "날씨 앱의 풍속을 mph와 km/h 중 무엇으로, 내비 앱의 거리를 마일과 피트, 킬로미터와 미터 중 무엇으로 표시할지 정합니다.",
  "Where the open-app icons go. Left and right take a column beside windows; bottom puts a row beneath the window, which makes full-height windows a little shorter; popup shows them only while you're in the app switcher, in a box over the dimmed window. Bottom and popup leave room at the sides to set the display's depth. Open apps reopen at their new size when a change resizes windows.":
    "열린 앱 아이콘을 둘 위치입니다. 왼쪽과 오른쪽은 창 옆에 한 열을 쓰고, 아래쪽은 창 아래에 한 줄을 두어 전체 높이 창이 조금 낮아집니다. 팝업은 앱 전환 중에만 어두워진 창 위의 상자에 아이콘을 표시합니다. 아래쪽과 팝업은 양옆에 여유가 있어 화면 깊이를 조절할 수 있습니다. 창 크기가 바뀌면 열린 앱이 새 크기로 다시 열립니다.",
  "Band: the stock 288px-tall window, at the height in your field of view you choose. Tall: full-height windows. Full Screen: full-height windows across the display's whole width; it needs the app switcher at the bottom or as a popup, and turns depth off, since windows reach the display's edges. Navigate and Terminal can override this. Open apps reopen in the new size.":
    "띠: 시야에서 고른 높이에 놓이는 기본 높이 288px 창입니다. 세로 확장: 전체 높이 창입니다. 전체 화면: 화면 너비 전체를 쓰는 전체 높이 창으로, 앱 전환이 아래쪽이나 팝업일 때만 쓸 수 있고 창이 화면 가장자리까지 닿아 깊이가 꺼집니다. 내비와 터미널은 따로 정할 수 있습니다. 열린 앱은 새 크기로 다시 열립니다.",
  "Moves the whole display nearer (positive) or farther away (negative) by shifting it in opposite directions on the two lenses. Available with the app switcher at the bottom or as a popup; not applied in the Full Screen display mode, whose windows reach the display's edges.":
    "두 렌즈의 화면을 서로 반대 방향으로 옮겨 화면 전체가 더 가깝게(양수) 또는 더 멀게(음수) 보이게 합니다. 앱 전환이 아래쪽이나 팝업일 때 쓸 수 있으며, 창이 화면 가장자리까지 닿는 전체 화면 모드에서는 적용되지 않습니다.",
  "Where the clock, notification icons, app widgets and battery indicators go. With the app switcher at the bottom, With app switcher puts them at the right end of its row, and windows grow into the top bar's space; with a popup app switcher, Bottom puts them under the window. Available with the app switcher at the bottom or as a popup. Changing it reopens open apps in the new size.":
    "시계, 알림 아이콘, 앱 위젯, 배터리 표시를 둘 위치입니다. 앱 전환이 아래쪽이면 앱 전환과 함께는 이것들을 앱 전환 줄 오른쪽 끝에 두고, 창이 상단 바 자리까지 커집니다. 앱 전환이 팝업이면 아래쪽은 창 아래에 둡니다. 앱 전환이 아래쪽이나 팝업일 때 쓸 수 있습니다. 바꾸면 열린 앱이 새 크기로 다시 열립니다.",
  "Always keeps the clock, notification icons, app widgets and battery indicators beside the window. In app switcher shows them only while the app switcher is open, over the edge of the window, and windows grow into their space. Available with a popup app switcher. Changing it reopens open apps in the new size.":
    "항상은 시계, 알림 아이콘, 앱 위젯, 배터리 표시를 창 옆에 계속 둡니다. 앱 전환 중에만은 앱 전환이 열려 있을 때만 창 가장자리 위에 표시하고, 창이 그 자리까지 커집니다. 앱 전환이 팝업일 때 쓸 수 있습니다. 바꾸면 열린 앱이 새 크기로 다시 열립니다.",
  "All around draws a rounded border around the window. Status line draws only a straight line between the window and the status bar. None draws no lines. Available with the app switcher at the bottom or as a popup. Open apps reopen at their new size when a change resizes windows.":
    "전체는 창 둘레에 둥근 테두리를 그립니다. 상태 표시줄 선은 창과 상태 표시줄 사이에 직선 하나만 그립니다. 없음은 선을 그리지 않습니다. 앱 전환이 아래쪽이나 팝업일 때 쓸 수 있습니다. 창 크기가 바뀌면 열린 앱이 새 크기로 다시 열립니다.",
  "2\u201316 lux:percent pairs, separated by commas. Percent is within your minimum\u2013maximum range. Start at 0:0, end at 100%, and increase lux without decreasing percent. Incomplete edits stay in the preview; brightness keeps using the last valid curve.":
    "럭스:퍼센트 쌍 2~16개를 쉼표로 구분해 입력합니다. 퍼센트는 최저~최고 밝기 범위 안의 값입니다. 0:0으로 시작해 100%로 끝내고, 럭스가 커질 때 퍼센트가 줄면 안 됩니다. 완성되지 않은 값은 미리보기에만 쓰이고, 밝기는 마지막으로 올바르게 입력한 곡선을 계속 씁니다.",
  "How fast the highlight slides, lists scroll, and the ends bounce in menus, lists, and the launcher and Files icon grids. Disabled moves them instantly.":
    "메뉴, 목록, 런처와 파일 앱 아이콘 격자에서 강조 표시가 움직이고 목록이 스크롤되고 끝에서 튕기는 속도입니다. 사용 안 함은 바로 움직입니다.",
  "How fast the display fades in and out when the screen turns on or off. Disabled switches it instantly.":
    "화면을 켜고 끌 때 화면이 서서히 나타나고 사라지는 속도입니다. 사용 안 함은 바로 바뀝니다.",
  "Automatically rotate with the phone, or keep the phone app in portrait or landscape. Auto-Rotate follows the phone's system rotation preference.":
    "휴대폰을 따라 자동으로 회전하거나, 휴대폰 앱을 세로나 가로로 고정합니다. 자동 회전은 휴대폰의 시스템 회전 설정을 따릅니다.",
  "How the phone's mirror of the glasses display renders: white/grayscale (clearest), or green to match the physical glasses.":
    "휴대폰에 비치는 안경 화면의 색입니다. 흰색(회색조, 가장 선명함) 또는 실제 안경과 같은 초록색 중에서 고릅니다.",
  "How much of the glasses display the phone's mirror shows: Scaled centers and enlarges the part the current display mode uses; Raw shows the whole 640x480 panel.":
    "휴대폰 미러에 안경 화면을 얼마나 보여 줄지 정합니다. 확대는 현재 화면 모드가 쓰는 부분을 가운데에 크게 표시하고, 원본은 640x480 패널 전체를 표시합니다.",
  "Let touches on the phone's mirror act on the glasses UI: tap selects what it lands on, double-tap goes back, a hold opens the menu, swipes navigate.":
    "휴대폰 미러를 터치해 안경 화면을 조작합니다. 탭하면 그 자리를 선택하고, 두 번 탭하면 뒤로 가고, 길게 누르면 메뉴가 열리고, 밀면 이동합니다.",
  "Accept input from the Faceclaw watch app: spatial swipes, taps, holds, crown, voice queries and app commands. The ring's scheme is unaffected. Turn off to ignore the watch.":
    "Faceclaw 워치 앱의 입력(방향 밀기, 탭, 길게 누르기, 크라운, 음성 질문, 앱 명령)을 받습니다. 링 조작 방식은 그대로입니다. 끄면 워치 입력을 무시합니다.",
  "Let the watch unlock the glasses' lock screen (which otherwise waits for the phone to be unlocked). Your watch is on your wrist; turn this off if you would rather it stay a phone-only unlock.":
    "워치로 안경 잠금 화면을 풀 수 있게 합니다(끄면 휴대폰 잠금이 풀릴 때까지 기다립니다). 워치는 손목에 있으니, 휴대폰으로만 잠금을 풀고 싶다면 끄세요.",
  "Choose which crown direction moves to the next item. Off: clockwise moves to the previous item. On: clockwise moves to the next item.":
    "다음 항목으로 넘어갈 크라운 방향을 정합니다. 꺼짐: 시계 방향으로 돌리면 이전 항목으로 갑니다. 켜짐: 시계 방향으로 돌리면 다음 항목으로 갑니다.",
  "Adds a slight vibration with each watch input": "워치로 입력할 때마다 가볍게 진동합니다",
  "On: each input gets its own watchOS feedback, a sound with a vibration (watchOS can't play one alone, so this vibrates even with Vibrate on input off). Off: a light tap for every input. Only Silent Mode on the watch guarantees no sound.":
    "켜짐: 입력마다 watchOS 피드백(소리와 진동)을 줍니다. watchOS는 소리만 낼 수 없어 입력 시 진동이 꺼져 있어도 진동합니다. 꺼짐: 입력마다 가볍게 톡 칩니다. 소리를 확실히 끄려면 워치의 무음 모드를 켜세요.",
  "Stream assistant replies and on-glasses alerts to the watch so they can be read from the wrist.":
    "어시스턴트 응답과 안경 알림을 워치로 보내 손목에서 읽을 수 있게 합니다.",
  "Display mode for Terminal. The default keeps session windows tall and the terminals list in the global mode. Use global follows Display settings for all Terminal windows. Resizing an open session reconnects its view at the new size.":
    "터미널의 화면 모드입니다. 기본값은 세션 창을 세로 확장으로, 터미널 목록을 전체 설정 모드로 둡니다. 전체 설정 따르기는 모든 터미널 창에 화면 설정을 따릅니다. 열린 세션의 크기를 바꾸면 새 크기로 다시 연결됩니다.",
  "Display mode for Navigate. Choose a Band to leave more of your field of view clear, or Use global to follow Display settings. Applies to the current route too.":
    "내비의 화면 모드입니다. 띠를 고르면 시야를 더 넓게 비워 둘 수 있고, 전체 설정 따르기는 화면 설정을 따릅니다. 진행 중인 경로에도 적용됩니다.",
  "Master switch for voice features, including wakeword detection and voice input.": "호출어 감지와 음성 입력을 비롯한 음성 기능 전체를 켜고 끕니다.",
  "Overlay debug information provided by custom firmware that shows draw timings and dirty rects. Only useful for firmware development.":
    "커스텀 펌웨어가 제공하는 그리기 시간과 갱신 영역 같은 디버그 정보를 화면에 겹쳐 표시합니다. 펌웨어 개발에만 쓸모가 있습니다.",
  "Suspend the EvenHub session while the display is off. This significantly improves battery life, but increases the latency of waking the screen.":
    "화면이 꺼져 있는 동안 EvenHub 세션을 일시 중지합니다. 배터리가 훨씬 오래가지만 화면을 켤 때 반응이 늦어집니다.",
  "Use the custom firmware's per-temple mic-control channel for capturing the microphones separately (the Microphones app's array capture, and Transcribe's Microphones option). When off, use the standard single mixed stream.":
    "커스텀 펌웨어의 안경다리별 마이크 제어 채널로 마이크를 따로따로 녹음합니다(마이크 앱의 배열 녹음, 받아쓰기의 마이크 옵션). 끄면 하나로 섞인 기본 스트림을 씁니다.",
  "Show Bluetooth messages and bytes sent, throughput, acknowledged display fps, and bytes per frame at the bottom of the phone screen. Rates use a five-second window; bytes include control traffic and protocol framing.":
    "휴대폰 화면 아래쪽에 보낸 Bluetooth 메시지 수와 바이트, 처리량, 확인된 화면 fps, 프레임당 바이트를 표시합니다. 속도는 5초 구간 기준이며, 바이트에는 제어 트래픽과 프로토콜 프레이밍이 포함됩니다.",
  "How the R1 ring reaches the phone. Only via glasses: the glasses relay the ring's gestures and the phone never connects to it. Via glasses + health sync: the same, plus the phone connects to the ring to sync health data. Direct to phone (experimental): the phone takes the ring over from the glasses and gets its gestures and battery itself; the glasses lose ring input. Health still syncs, but each sync (on opening Health, and at :01 and :31) pauses ring gestures for up to a minute while the phone briefly reconnects to the ring in its health role. Leaving Direct hands the ring back to the glasses. A RayNeo iO has no ring link of its own, so with one the phone always connects to the ring directly. Takes effect on the next connection to the glasses.":
    "R1 링이 휴대폰과 이어지는 방식입니다. 안경으로만: 안경이 링 제스처를 전달하고 휴대폰은 링에 연결하지 않습니다. 안경 + 건강 동기화: 같은 방식에 더해 휴대폰이 링에 연결해 건강 데이터를 동기화합니다. 휴대폰에 직접(실험 기능): 휴대폰이 안경에서 링을 넘겨받아 제스처와 배터리를 직접 받으며, 안경은 링 입력을 받지 못합니다. 건강 데이터는 계속 동기화되지만, 동기화할 때마다(건강 앱을 열 때, 매시 1분과 31분) 휴대폰이 건강 모드로 링에 잠시 다시 연결하느라 링 제스처가 최대 1분 멈춥니다. 직접 연결을 끄면 링이 다시 안경으로 돌아갑니다. RayNeo iO는 자체 링 연결이 없어 휴대폰이 항상 링에 직접 연결합니다. 다음에 안경에 연결할 때 적용됩니다.",
  "Speech-to-text engine for voice input. ElevenLabs, OpenAI, and Soniox are cloud services that need an API key (Settings > API Keys), with significantly better accuracy than on-device transcription. Whisper server is your own OpenAI-compatible Whisper; choosing it shows its settings below. On-device uses your iPhone's speech language and never leaves the phone.":
    "음성 입력을 텍스트로 바꾸는 엔진입니다. ElevenLabs, OpenAI, Soniox는 API 키(설정 > API 키)가 필요한 클라우드 서비스로, 기기 내장 인식보다 훨씬 정확합니다. Whisper 서버는 직접 운영하는 OpenAI 호환 Whisper이며, 고르면 아래에 설정이 나타납니다. 기기 내장은 iPhone의 음성 언어를 쓰고 음성이 휴대폰 밖으로 나가지 않습니다.",
  "Speech-to-text engine for voice input. ElevenLabs, OpenAI, and Soniox are cloud services that need an API key, with significantly better accuracy than on-device transcription. Whisper server is your own OpenAI-compatible Whisper; choosing it shows its settings below. The two On-device options need their voice model downloaded (below) and never leave the phone.":
    "음성 입력을 텍스트로 바꾸는 엔진입니다. ElevenLabs, OpenAI, Soniox는 API 키가 필요한 클라우드 서비스로, 기기 내장 인식보다 훨씬 정확합니다. Whisper 서버는 직접 운영하는 OpenAI 호환 Whisper이며, 고르면 아래에 설정이 나타납니다. 기기 내장 옵션 두 가지는 음성 모델을 내려받아야 하며(아래), 음성이 휴대폰 밖으로 나가지 않습니다.",
  "Record the audio of Transcribe and Translate sessions as Matroska audio (.mka) files in Downloads (about 2 MB per minute), named after the app and the session's start time. Recordings are kept until you delete them.":
    "받아쓰기와 통역 세션의 소리를 Matroska 오디오(.mka) 파일로 다운로드 폴더에 녹음합니다(1분에 약 2MB). 파일 이름은 앱 이름과 세션 시작 시각이며, 직접 지울 때까지 보관됩니다.",
  "Record the audio of Transcribe and Translate sessions as Matroska audio (.mka) files in Downloads: about 2 MB per minute, or 10 MB with all four microphones. Named after the app and the session's start time, and kept until you delete them. Transcribe can replay one: pick it in the Files app.":
    "받아쓰기와 통역 세션의 소리를 Matroska 오디오(.mka) 파일로 다운로드 폴더에 녹음합니다. 1분에 약 2MB, 마이크 4개를 모두 쓰면 10MB입니다. 파일 이름은 앱 이름과 세션 시작 시각이며, 직접 지울 때까지 보관됩니다. 파일 앱에서 고르면 받아쓰기로 다시 재생할 수 있습니다.",
  "After a wakeword utterance, send the transcript straight to the assistant instead of stopping at the Send/Type confirmation menu.":
    "호출어로 말한 뒤 보내기/입력 확인 메뉴에서 멈추지 않고, 받아쓴 내용을 바로 어시스턴트에게 보냅니다.",
  "Who answers assistant queries: an LLM called from the phone (a cloud API with your key, or Apple Intelligence's on-device model), or your own long-running agent (e.g. OpenClaw) reached through the faceclaw-agent-bridge plugin.":
    "어시스턴트 질문에 답할 대상입니다. 휴대폰에서 부르는 LLM(내 키로 쓰는 클라우드 API 또는 Apple Intelligence 기기 내장 모델)이나, faceclaw-agent-bridge 플러그인으로 연결한 상시 실행 에이전트(예: OpenClaw) 중에서 고릅니다.",
  "Address of a Hermes Agent gateway's API server, used when Hermes agent is the assistant model.":
    "어시스턴트 모델이 Hermes 에이전트일 때 쓰는 Hermes Agent 게이트웨이의 API 서버 주소입니다.",
  "The API server's key (API_SERVER_KEY in Hermes's .env).": "API 서버의 키입니다(Hermes .env의 API_SERVER_KEY).",
  "TCP port the agent bridge listens on. The default is 8790. Not used when Bridge host is a full wss:// or ws:// address.":
    "에이전트 브리지가 수신하는 TCP 포트입니다. 기본값은 8790입니다. 브리지 호스트가 wss:// 또는 ws://로 시작하는 전체 주소면 쓰지 않습니다.",
  "Shared secret that must match the bridge's configured token.": "브리지에 설정한 토큰과 같아야 하는 공유 비밀 값입니다.",
  "Let the external agent use glasses tools outside of a conversation, e.g. showing an alert when a long-running job finishes. Rate-limited; only tools marked proactive-safe are allowed.":
    "외부 에이전트가 대화 밖에서도 안경 도구를 쓰게 합니다. 예를 들어 오래 걸리는 작업이 끝나면 알림을 띄웁니다. 호출 횟수가 제한되며 proactive-safe로 표시된 도구만 쓸 수 있습니다.",
  "Explicit API root for the OpenAI-compatible Chat Completions assistant. Venice: https://api.venice.ai/api/v1. Open WebUI: https://your-host/api. The provider's path is not guessed.":
    "OpenAI 호환 Chat Completions 어시스턴트의 API 루트를 정확히 입력합니다. Venice: https://api.venice.ai/api/v1. Open WebUI: https://your-host/api. 제공자 경로는 추측하지 않습니다.",
  "Bearer key sent only to the compatible assistant URL above. Optional for private servers that do not require authentication.":
    "위의 호환 어시스턴트 URL로만 보내는 Bearer 키입니다. 인증이 필요 없는 개인 서버라면 비워 둬도 됩니다.",
  "Exact model ID sent to the compatible provider. For glasses tools, choose a model that supports function calling.":
    "호환 제공자에 보내는 정확한 모델 ID입니다. 안경 도구를 쓰려면 함수 호출을 지원하는 모델을 고르세요.",
  "Allow supported Venice models to search the web for current information. Shown only when OpenAI-compatible is the assistant model and its URL is the official Venice API. Search queries are processed by Venice's search service and may incur additional charges.":
    "지원하는 Venice 모델이 웹에서 최신 정보를 검색하게 합니다. 어시스턴트 모델이 OpenAI 호환이고 URL이 공식 Venice API일 때만 표시됩니다. 검색어는 Venice 검색 서비스가 처리하며 추가 요금이 들 수 있습니다.",
  "ElevenLabs API key, used when ElevenLabs is the transcription provider. The key needs the speech-to-text permission.":
    "음성 인식 엔진이 ElevenLabs일 때 쓰는 ElevenLabs API 키입니다. 키에 speech-to-text 권한이 있어야 합니다.",
  "OpenAI API key, used when Whisper is the transcription provider or an OpenAI model is selected for the voice assistant.":
    "음성 인식 엔진이 Whisper이거나 음성 어시스턴트에 OpenAI 모델을 고를 때 쓰는 OpenAI API 키입니다.",
  "Soniox API key, used when Soniox is the transcription provider.": "음성 인식 엔진이 Soniox일 때 쓰는 Soniox API 키입니다.",
  "API root of an OpenAI-compatible Whisper server (vLLM, speaches, LocalAI...), used when Whisper server is the transcription provider. On iOS a plain-http address must also be allowed by the app's App Transport Security exceptions.":
    "음성 인식 엔진이 Whisper 서버일 때 쓰는 OpenAI 호환 Whisper 서버(vLLM, speaches, LocalAI 등)의 API 루트입니다. iOS에서 http:// 주소를 쓰려면 앱의 App Transport Security 예외에도 허용되어 있어야 합니다.",
  "Model id sent to the Whisper server. Leave empty to use the first model the server lists.":
    "Whisper 서버에 보내는 모델 ID입니다. 비워 두면 서버 목록의 첫 모델을 씁니다.",
  "Spoken language for the Whisper server. Leave empty to auto-detect; a wrong fixed language makes Whisper translate into it instead of transcribing.":
    "Whisper 서버가 알아들을 언어입니다. 비워 두면 자동으로 감지하며, 언어를 잘못 고정하면 Whisper가 받아쓰지 않고 그 언어로 번역합니다.",
  "Bearer token for the Whisper server, if it requires one.": "Whisper 서버에 인증이 필요할 때 쓰는 Bearer 토큰입니다.",
  "Anthropic API key, used when an Anthropic model is selected for the voice assistant.":
    "음성 어시스턴트에 Anthropic 모델을 고를 때 쓰는 Anthropic API 키입니다.",
  "Model used by the assistant. Auto prefers Terra with an OpenAI key, then Sonnet with an Anthropic key, then Apple Intelligence's on-device model; it never picks OpenAI-compatible or Hermes agent. Choosing either of those shows its settings below.":
    "어시스턴트가 쓰는 모델입니다. 자동은 OpenAI 키가 있으면 Terra, Anthropic 키가 있으면 Sonnet, 그다음 Apple Intelligence 기기 내장 모델 순으로 고르며, OpenAI 호환과 Hermes 에이전트는 고르지 않습니다. 둘 중 하나를 고르면 아래에 설정이 나타납니다.",
  "Model used by the assistant. Auto prefers Terra when an OpenAI key is set, then Sonnet when an Anthropic key is set, then the downloaded on-phone model; it never picks OpenAI-compatible or Hermes agent. Choosing either of those shows its settings below.":
    "어시스턴트가 쓰는 모델입니다. 자동은 OpenAI 키가 있으면 Terra, Anthropic 키가 있으면 Sonnet, 그다음 내려받은 휴대폰 내장 모델 순으로 고르며, OpenAI 호환과 Hermes 에이전트는 고르지 않습니다. 둘 중 하나를 고르면 아래에 설정이 나타납니다.",
  "Mapbox public token (pk. prefix), used by the Navigate app for maps, geocoding, and directions.":
    "내비 앱이 지도, 지오코딩, 경로 안내에 쓰는 Mapbox 공개 토큰(pk.로 시작)입니다.",
  "The client ID of your own Spotify developer app, which Faceclaw signs in with.": "Faceclaw가 로그인에 쓰는 내 Spotify 개발자 앱의 클라이언트 ID입니다.",
  "When a T3 Code agent asks for approval or asks a question while the glasses are asleep, wake them and show the T3 Code thread list.":
    "안경이 잠든 동안 T3 Code 에이전트가 승인을 요청하거나 질문하면 안경을 깨우고 T3 Code 스레드 목록을 표시합니다.",
  "Comma-separated names of g2mirror launch presets that can be started from the glasses. Presets are defined in the server's config; the wire protocol has no way to list them, so name them here. The default server config defines \"shell\".":
    "안경에서 시작할 수 있는 g2mirror 실행 프리셋 이름을 쉼표로 구분해 입력합니다. 프리셋은 서버 설정에서 정의하며, 통신 프로토콜로는 목록을 가져올 수 없어 여기에 이름을 적어야 합니다. 기본 서버 설정에는 \"shell\"이 있습니다.",
  "While at least one Terminal window is open, automatically reconnect to the g2mirror server when the connection drops, retrying with backoff until it succeeds.":
    "터미널 창이 하나라도 열려 있으면 연결이 끊겼을 때 g2mirror 서버에 자동으로 다시 연결하고, 성공할 때까지 간격을 늘려 가며 다시 시도합니다.",
  "When a terminal rings its bell while the glasses are asleep, wake them and focus that terminal's window (or the terminals list if it has no window open).":
    "안경이 잠든 동안 터미널 벨이 울리면 안경을 깨우고 그 터미널 창(창이 없으면 터미널 목록)으로 이동합니다.",
  "Name of the Roam Research graph the Roam app reads and writes (as shown in Roam's graph switcher).":
    "Roam 앱이 읽고 쓰는 Roam Research 그래프 이름입니다(Roam 그래프 목록에 보이는 이름).",
  "API token for the graph, created in Roam under Settings > Graph > API tokens. Needs edit access for checking off todos.":
    "Roam의 Settings > Graph > API tokens에서 만든 그래프용 API 토큰입니다. 할 일을 완료로 표시하려면 편집 권한이 필요합니다.",
  "Base URL of a Nightscout site to fetch glucose readings from, for the dashboard's glucose card.":
    "대시보드 혈당 카드에 쓸 혈당 값을 가져올 Nightscout 사이트의 기본 URL입니다.",
  "Access token for the Nightscout site's API.": "Nightscout 사이트 API의 액세스 토큰입니다.",
  "Keep the Nightscout glucose graph and warnings in the top bar even when all Nightscout windows are closed.":
    "Nightscout 창을 모두 닫아도 상단 바에 Nightscout 혈당 그래프와 경고를 계속 표시합니다.",
  "Show a notification on the glasses when glucose rises like an unannounced meal with no bolus or carbs entered. Experimental.":
    "볼루스나 탄수화물 입력 없이 식사한 것처럼 혈당이 오르면 안경에 알림을 띄웁니다. 실험 기능입니다.",
  "After a missed-bolus alert, wait at least this many minutes before showing another.": "볼루스 누락 알림을 띄운 뒤 다음 알림까지 최소한 기다릴 시간(분)입니다.",
  "Address (or place name) the Navigate app's Home destination routes to.": "내비 앱의 집 목적지로 안내할 주소(또는 장소 이름)입니다.",
  "Address (or place name) the Navigate app's Work destination routes to.": "내비 앱의 회사 목적지로 안내할 주소(또는 장소 이름)입니다.",
  "Keep a short list of places you have navigated to, offered as destinations on the Navigate app's start page. Turning this off clears the list.":
    "길 안내를 받은 장소를 짧은 목록으로 기억해 내비 앱 시작 화면에서 목적지로 제안합니다. 끄면 목록을 지웁니다.",

  // ---- Firmware check and installation ----
  "Put the glasses in their charging case with the lid open, and plug the case in. Stay nearby, and leave Faceclaw open.": "안경을 충전 케이스에 넣고 뚜껑을 열어 둔 채 전원을 연결하세요. 가까이에 두고 Faceclaw를 열어 두세요.",
  "A fully charged arm can take up to 5 minutes to notice it's in the case, so this may take a while.": "완전히 충전된 안경 다리는 케이스에 들어간 것을 감지하기까지 최대 5분이 걸릴 수 있습니다.",
  "This replaces the firmware on both arms, about two minutes each. Faceclaw can put Even's firmware back later, but as version {0}, which may not be the version you have now. Installing custom firmware is not covered by warranty.": "양쪽 안경 다리의 펌웨어를 교체하며, 한쪽당 약 2분 걸립니다. 나중에 Even 펌웨어 {0} 버전으로 복원할 수 있지만 현재 버전과 다를 수 있습니다. 맞춤 펌웨어 설치는 보증 대상이 아닙니다.",
  "This puts Even's official firmware {0} back on both arms, Bluetooth controller included, a few minutes each. It may not be the version they came with. Afterwards they work with Even's app again, and not with Faceclaw until you install its firmware again.": "Bluetooth 컨트롤러를 포함한 양쪽 안경 다리에 Even 공식 펌웨어 {0} 버전을 복원합니다. 한쪽당 몇 분 걸리며 출고 버전과 다를 수 있습니다. 이후 Even 앱을 다시 쓸 수 있으며, Faceclaw를 쓰려면 맞춤 펌웨어를 다시 설치해야 합니다.",
  "Charge your glasses to at least 50% and take them out of the case: in a closed case on the charger they drop the connection after a few minutes. Keep them next to the phone, and keep Faceclaw open with the screen on. The install takes about 12 minutes.": "안경을 50% 이상 충전하고 케이스에서 꺼내세요. 전원이 연결된 케이스의 뚜껑이 닫혀 있으면 몇 분 뒤 연결이 해제됩니다. 안경을 휴대폰 가까이에 두고 Faceclaw와 화면을 켜 두세요. 설치에는 약 12분이 걸립니다.",
  "Checking Firmware": "펌웨어 확인 중",
  "Finish": "완료",
  "Install Firmware": "펌웨어 설치",
  "Proceed Anyway": "그래도 진행",
  "Retry": "다시 시도",
  "Firmware checking is only available on Android.": "펌웨어 확인은 Android에서만 할 수 있습니다.",
  "Connecting to your glasses to read their firmware version...": "펌웨어 버전을 읽기 위해 안경에 연결하는 중...",
  "No glasses address is configured. Go back and set the device addresses.": "안경 주소가 설정되지 않았습니다. 뒤로 돌아가 기기 주소를 설정하세요.",
  "Listening for your glasses...": "안경을 찾는 중...",
  "Ready to Install": "설치 준비 완료",
  "Firmware Needs Reinstalling": "펌웨어 재설치 필요",
  "Firmware Update Available": "펌웨어 업데이트 가능",
  "No glasses address is configured. Go back and pair your RayNeo iO.": "안경 주소가 설정되지 않았습니다. 뒤로 돌아가 RayNeo iO를 페어링하세요.",
  "Reading the firmware version...": "펌웨어 버전을 읽는 중...",
  "Other Custom Firmware": "다른 맞춤 펌웨어",
  "Unrecognized Firmware": "알 수 없는 펌웨어",
  "Preparing G2 Fonts": "G2 글꼴 준비 중",
  "Couldn't Prepare Fonts": "글꼴을 준비하지 못했습니다",
  "Downloading the official firmware from Even's CDN...": "Even CDN에서 공식 펌웨어를 내려받는 중...",
  "Verifying the downloaded firmware...": "내려받은 펌웨어를 확인하는 중...",
  "Extracting the G2 fonts for EvenHub apps...": "EvenHub 앱용 G2 글꼴을 추출하는 중...",
  "Fonts Ready": "글꼴 준비 완료",
  "Custom Firmware Detected": "맞춤 펌웨어 감지",
  "Couldn't Check Firmware": "펌웨어를 확인하지 못했습니다",
  "Couldn't hear both arms of your glasses. {0} Make sure no other app or phone is connected to them, then retry.": "안경 양쪽 다리를 모두 찾지 못했습니다. {0} 다른 앱이나 휴대폰과 연결되지 않았는지 확인한 뒤 다시 시도하세요.",
  "Pairing with the {0} arm. If your phone asks, accept it. A G1 pairs only in its case, with the lid open. {1}": "{0} 안경 다리와 페어링 중입니다. 휴대폰에 요청이 뜨면 승인하세요. G1은 케이스에 넣고 뚜껑을 열어야 페어링할 수 있습니다. {1}",
  "Checking the {0} arm...": "{0} 안경 다리를 확인하는 중...",
  "Your glasses run Even's firmware.\n\n{0}\n\n{1}": "안경이 Even 펌웨어를 사용 중입니다.\n\n{0}\n\n{1}",
  "An arm of your glasses is in safe mode: its firmware restarted repeatedly. Installing it again usually fixes this.\n\n{0}": "안경 한쪽 다리에서 펌웨어가 반복해서 재시작되어 안전 모드로 전환됐습니다. 대개 다시 설치하면 해결됩니다.\n\n{0}",
  "Your glasses run Faceclaw's firmware {0}, and this version of Faceclaw comes with {1}.\n\n{2}": "안경은 Faceclaw 펌웨어 {0} 버전을 사용 중이며, 이 앱에는 {1} 버전이 들어 있습니다.\n\n{2}",
  " Their battery is at {0}%: charge them to at least 50% first.": " 안경 배터리가 {0}%입니다. 먼저 50% 이상 충전하세요.",
  " Their battery is at {0}%.": " 안경 배터리는 {0}%입니다.",
  " Faceclaw's firmware is built on RayNeo's {0}, so installing it also takes your glasses back to that version; RayNeo's app can update them again if you return to its firmware.": " Faceclaw 펌웨어는 RayNeo의 {0} 버전을 기반으로 하므로 설치하면 안경도 해당 버전으로 돌아갑니다. RayNeo 펌웨어로 복원한 뒤 RayNeo 앱에서 다시 업데이트할 수 있습니다.",
  "Your glasses run RayNeo's firmware{0}.{1}{2}\n\n{3}": "안경은 RayNeo 펌웨어{0}를 사용 중입니다.{1}{2}\n\n{3}",
  "build {0}": "빌드 {0}",
  "an earlier build": "이전 빌드",
  "Your glasses run {0} of Faceclaw's firmware; this version of Faceclaw has build {1}.{2}\n\n{3}": "안경은 {0}의 Faceclaw 펌웨어를 사용 중이며, 이 앱에는 빌드 {1}이 들어 있습니다.{2}\n\n{3}",
  "Your glasses run Faceclaw's firmware revision {0}, and this version of Faceclaw needs revision {1}.{2}\n\n{3}": "안경은 Faceclaw 펌웨어 리비전 {0}을 사용 중이며, 이 앱에는 리비전 {1}이 필요합니다.{2}\n\n{3}",
  "other custom firmware": "다른 맞춤 펌웨어",
  "Your glasses run {0}. Faceclaw needs its own firmware; installing it replaces that one.{1}\n\n{2}": "안경은 {0}을 사용 중입니다. Faceclaw 펌웨어를 설치하면 현재 펌웨어를 교체합니다.{1}\n\n{2}",
  "the {0} lens": "{0} 렌즈",
  "your glasses": "안경",
  "Connecting to {0}...": "{0}에 연결하는 중...",
  "Pairing with {0}... Each lens pairs separately; if your phone asks to pair, tap Pair.": "{0} 페어링 중... 양쪽 렌즈는 따로 페어링합니다. 휴대폰에 요청이 뜨면 페어링을 탭하세요.",
  ", based on stock {0}": ", 기본 펌웨어 {0} 기반",
  "Your glasses run {0}. This version of Faceclaw needs revision {1}. Tap Install Firmware to update it.": "안경의 현재 펌웨어: {0}. 이 Faceclaw 버전에 필요한 리비전은 {1}입니다. 업데이트하려면 펌웨어 설치를 탭하세요.",
  "Your glasses run {0}. Faceclaw needs its own custom firmware (revision {1}). Tap Install Firmware to replace the current firmware with it.": "안경의 현재 펌웨어: {0}. Faceclaw 맞춤 펌웨어(리비전 {1})가 필요합니다. 현재 펌웨어를 교체하려면 펌웨어 설치를 탭하세요.",
  "Your glasses run stock firmware {0}. This is compatible \u2014 tap Install Firmware to flash Faceclaw's custom firmware.": "안경의 기본 펌웨어 {0} 버전은 호환됩니다. Faceclaw 맞춤 펌웨어를 설치하려면 펌웨어 설치를 탭하세요.",
  "Your glasses run stock firmware {0}, which is compatible. This version is newer than the {1} release Faceclaw's custom image is built from. You may not be able to use the official Even app without upgrading back to {2} first (the official Even app will perform that upgrade for you if you re-pair it).": "안경의 기본 펌웨어 {0} 버전은 호환됩니다. Faceclaw 맞춤 펌웨어의 기반인 {1} 버전보다 최신입니다. Even 공식 앱을 다시 쓰려면 먼저 {2} 버전으로 업데이트해야 할 수 있습니다(Even 앱에서 다시 페어링하면 업데이트합니다).",
  "Your glasses run stock firmware {0}, which is newer than the {1} release Faceclaw's custom image is built from. Flashing may not work correctly and carries extra risk. You can proceed anyway, or go back.": "안경의 기본 펌웨어 {0} 버전은 Faceclaw 맞춤 펌웨어의 기반인 {1} 버전보다 최신입니다. 설치가 제대로 되지 않을 수 있고 위험이 더 큽니다. 그래도 진행하거나 뒤로 돌아갈 수 있습니다.",
  "Connected, but couldn't read a firmware version. Make sure the glasses are on and the Even app is disconnected, then retry.": "안경에 연결했지만 펌웨어 버전을 읽지 못했습니다. 안경이 켜져 있고 Even 앱 연결이 해제됐는지 확인한 뒤 다시 시도하세요.",
  "Custom firmware is already installed, but its phone-side fonts are missing. Downloading the official firmware to extract them; your glasses will not be reflashed.": "맞춤 펌웨어는 이미 설치됐지만 휴대폰에 필요한 글꼴이 없습니다. 글꼴을 가져오기 위해 공식 펌웨어를 내려받으며, 안경의 펌웨어를 다시 설치하지는 않습니다.",
  "Custom firmware is installed, but the G2 fonts could not be prepared: {0}": "맞춤 펌웨어는 설치됐지만 G2 글꼴을 준비하지 못했습니다: {0}",
  "revision {0}": "리비전 {0}",
  "based on stock {0}": "기본 펌웨어 {0} 기반",
  "The phone-side G2 fonts were extracted successfully. No flashing was needed \u2014 you're all set.": "휴대폰에서 쓸 G2 글꼴을 가져왔습니다. 펌웨어를 다시 설치할 필요가 없습니다.",
  "The phone-side G2 fonts are present. No flashing needed \u2014 you're all set.": "휴대폰에 G2 글꼴이 있습니다. 펌웨어를 다시 설치할 필요가 없습니다.",
  "Your glasses already run Faceclaw's custom firmware{0}. {1}": "안경은 이미 Faceclaw 맞춤 펌웨어{0}를 사용 중입니다. {1}",
  "Faceclaw firmware revision {0}": "Faceclaw 펌웨어 리비전 {0}",
  "an older Faceclaw firmware (reported \"{0}\")": "이전 Faceclaw 펌웨어(보고된 이름: \"{0}\")",
  "custom firmware from a different source (reported \"{0}\")": "다른 곳에서 만든 맞춤 펌웨어(보고된 이름: \"{0}\")",
  "stock firmware": "기본 펌웨어",
  "Hide Details": "상세 정보 숨기기",
  "Show Details": "상세 정보 보기",
  "Install Faceclaw's Firmware": "Faceclaw 펌웨어 설치",
  "Back to Even's Firmware": "Even 펌웨어로 복원",
  "Uninstall": "제거",
  "Preparing Firmware": "펌웨어 준비 중",
  "Getting Even's firmware ready...": "Even 펌웨어를 준비하는 중...",
  "Getting the firmware ready...": "펌웨어를 준비하는 중...",
  "Restoring Even's Firmware": "Even 펌웨어 복원 중",
  "Installing Firmware": "펌웨어 설치 중",
  "Preparing fonts...": "글꼴을 준비하는 중...",
  "All Done": "완료",
  "Both arms already run Even's firmware.": "양쪽 다리에서 이미 Even 펌웨어를 사용 중입니다.",
  "To use them, pair them in Even's app.": "Even 앱에서 페어링하면 사용할 수 있습니다.",
  "Even's Chinese, Japanese and Korean text and its demo pictures were erased with Faceclaw's storage, and don't come back.": "Faceclaw 저장 공간을 지우면서 Even의 중국어, 일본어, 한국어 글꼴과 데모 이미지도 삭제되었습니다. 이 항목은 복원되지 않습니다.",
  "Something Went Wrong": "문제가 발생했습니다",
  "Downloading Even's firmware from Even's firmware server...": "Even 서버에서 Even 펌웨어를 내려받는 중...",
  "Verifying the download...": "다운로드를 확인하는 중...",
  "Saving the firmware...": "펌웨어를 저장하는 중...",
  "Downloading the parts it needs from Even's firmware server...": "Even 서버에서 필요한 구성 요소를 내려받는 중...",
  "Assembling the firmware...": "펌웨어를 조립하는 중...",
  "Even's firmware {0} downloaded and verified ({1} bytes)": "Even 펌웨어 {0} 다운로드 및 확인 완료({1}바이트)",
  "firmware {0} prepared and verified ({1} bytes)": "펌웨어 {0} 준비 및 확인 완료({1}바이트)",
  "Couldn't hear both arms of your glasses. Make sure they're in the case with the lid open, and that no other app or phone is connected to them, then retry.": "안경 양쪽 다리를 모두 찾지 못했습니다. 안경을 케이스에 넣고 뚜껑을 여세요. 다른 앱이나 휴대폰과 연결되지 않았는지 확인한 뒤 다시 시도하세요.",
  "Connecting to the {0} arm...": "{0} 안경 다리에 연결하는 중...",
  "Pairing with the {0} arm. If your phone asks, accept it.": "{0} 안경 다리와 페어링 중입니다. 휴대폰에 요청이 뜨면 승인하세요.",
  "Installing on the {0} arm. Keep the glasses in the case.": "{0} 안경 다리에 설치 중입니다. 안경을 케이스에 넣어 두세요.",
  "Sending the firmware to the {0} arm. Nothing has changed yet.": "{0} 안경 다리로 펌웨어를 보내는 중입니다. 아직 안경에 적용되지 않았습니다.",
  "{0} arm already runs {1}": "{0} 안경 다리는 이미 {1} 버전을 사용 중입니다.",
  "The {0} arm is restarting into the new firmware. This takes about 20 seconds; keep it in the case.": "{0} 안경 다리가 새 펌웨어로 재시작하는 중입니다. 약 20초 동안 케이스에 넣어 두세요.",
  "The {0} arm hasn't come back yet. Leave the glasses in the plugged-in case for a few minutes, with the lid open: an interrupted install finishes by itself. Then retry.": "{0} 안경 다리가 아직 다시 켜지지 않았습니다. 전원이 연결된 케이스에 안경을 넣고 뚜껑을 열어 몇 분간 기다리면 중단된 설치가 자동으로 끝납니다. 그런 다음 다시 시도하세요.",
  "The {0} arm came back in safe mode: the new firmware restarted repeatedly. Retry to install it again.": "{0} 안경 다리에서 새 펌웨어가 반복해서 재시작되어 안전 모드로 전환됐습니다. 다시 시도해서 펌웨어를 재설치하세요.",
  "Checking the {0} arm. If your phone asks to pair, accept it. {1}": "{0} 안경 다리를 확인하는 중입니다. 휴대폰에 페어링 요청이 뜨면 승인하세요. {1}",
  "{0} arm not paired yet: {1}": "{0} 안경 다리가 아직 페어링되지 않았습니다: {1}",
  "The {0} arm runs {1}, not {2}: it didn't take the new firmware. Retry to try again.": "{0} 안경 다리가 {1}을 사용 중이며, 새 펌웨어 {2}가 적용되지 않았습니다. 설치를 다시 시도하세요.",
  "{0} arm runs {1}": "{0} 안경 다리가 {1} 버전을 사용 중입니다.",
  "{0} arm already runs Even's firmware": "{0} 안경 다리는 이미 Even 펌웨어를 사용 중입니다.",
  "Erasing Faceclaw's storage on the {0} arm, where Even's fonts were. This can take several minutes; keep the glasses in the case. Nothing else has changed yet.": "{0} 안경 다리에서 Even 글꼴이 있던 Faceclaw 저장 공간을 지우는 중입니다. 몇 분 걸릴 수 있으니 안경을 케이스에 넣어 두세요. 그 밖의 변경 사항은 아직 없습니다.",
  "Sending Even's firmware to the {0} arm. Its firmware hasn't changed yet.": "{0} 안경 다리로 Even 펌웨어를 보내는 중입니다. 아직 펌웨어는 바뀌지 않았습니다.",
  "The {0} arm is restarting into Even's firmware. This takes a minute or two; keep it in the case.": "{0} 안경 다리가 Even 펌웨어로 재시작하는 중입니다. 1~2분 동안 케이스에 넣어 두세요.",
  "The {0} arm came back on Faceclaw's firmware: it didn't take Even's. Retry to try again.": "{0} 안경 다리에 Even 펌웨어가 적용되지 않아 Faceclaw 펌웨어로 재시작했습니다. 복원을 다시 시도하세요.",
  "{0} arm runs Even's firmware": "{0} 안경 다리가 Even 펌웨어를 사용 중입니다.",
  "fonts not prepared: {0}": "글꼴을 준비하지 못했습니다: {0}",
  "Both arms run Faceclaw's firmware {0}.": "양쪽 다리가 Faceclaw 펌웨어 {0} 버전을 사용 중입니다.",
  " Keep the glasses in the case with the lid open until Faceclaw has connected: they only pair in the case.": " Faceclaw가 연결될 때까지 안경을 케이스에 넣고 뚜껑을 열어 두세요. 케이스에 넣어야 페어링할 수 있습니다.",
  "Both arms run Even's firmware {0}.": "양쪽 다리가 Even 펌웨어 {0} 버전을 사용 중입니다.",
  "Before pairing them in Even's app, remove both arms in this phone's Bluetooth settings (\"Forget This Device\"): Faceclaw's firmware made that pairing, and Even's firmware makes its own.": "Even 앱에서 페어링하기 전에 이 휴대폰의 Bluetooth 설정에서 양쪽 안경 다리를 등록 해제하세요. 기존 연결은 Faceclaw 펌웨어로 페어링한 것이며, Even 펌웨어로 다시 페어링해야 합니다.",
  "Back to RayNeo's Firmware": "RayNeo 펌웨어로 복원",
  "Reinstall": "다시 설치",
  "No glasses are paired. Go back and pair your RayNeo iO first.": "페어링된 안경이 없습니다. 뒤로 돌아가 RayNeo iO를 먼저 페어링하세요.",
  "Connecting to your glasses...": "안경에 연결하는 중...",
  "The update installed and your glasses restarted. Faceclaw will check its firmware when it connects.": "업데이트가 설치되어 안경이 재시작했습니다. Faceclaw가 연결할 때 펌웨어를 확인합니다.",
  "Adding Faceclaw's changes...": "Faceclaw 변경 사항을 적용하는 중...",
  "Checking your glasses' battery and space...": "안경의 배터리와 저장 공간을 확인하는 중...",
  "Sending the firmware. Nothing changes on your glasses until all of it has arrived; keep them next to the phone.": "펌웨어를 보내는 중입니다. 전송이 끝나기 전에는 안경에 변경 사항이 적용되지 않습니다. 안경을 휴대폰 가까이에 두세요.",
  "Your glasses are installing the firmware and restarting. This takes a minute or two; leave them on.": "안경이 펌웨어를 설치하고 재시작하는 중입니다. 1~2분 동안 안경을 켜 두세요.",
  "Checking the installed firmware...": "설치된 펌웨어를 확인하는 중...",
  "Faceclaw will download RayNeo's firmware, add its own changes, check the result, and install it on your glasses.\n\n{0}": "Faceclaw가 RayNeo 펌웨어를 내려받아 변경 사항을 적용하고 확인한 뒤 안경에 설치합니다.\n\n{0}",
  "This puts RayNeo's firmware {0} back on your glasses, removing Faceclaw's. If they came with a newer version, RayNeo's app can update them again.\n\n{1}": "Faceclaw 펌웨어를 제거하고 안경을 RayNeo 펌웨어 {0} 버전으로 복원합니다. 출고 버전이 더 최신이었다면 RayNeo 앱에서 다시 업데이트할 수 있습니다.\n\n{1}",
  "firmware package prepared and verified ({0} bytes)": "펌웨어 패키지 준비 및 확인 완료({0}바이트)",
  "Your glasses run RayNeo's firmware {0} again. Faceclaw can't use them until its firmware is installed again.": "안경이 RayNeo 펌웨어 {0} 버전으로 복원됐습니다. Faceclaw에 연결하려면 맞춤 펌웨어를 다시 설치해야 합니다.",
  "other firmware": "다른 펌웨어",
  "none": "없음",
  "The update installed, but the glasses report {0} (Faceclaw revision {1}), not build {2} at the revision {3} this version of Faceclaw needs.": "업데이트가 설치됐지만 안경이 {0}(Faceclaw 리비전 {1})을 보고했습니다. 이 Faceclaw 버전에는 빌드 {2}, 리비전 {3}이 필요합니다.",
  "Your glasses run Faceclaw's firmware (revision {0}, based on RayNeo's {1}).": "안경이 Faceclaw 펌웨어(리비전 {0}, RayNeo {1} 기반)를 사용 중입니다.",
  "Downloading RayNeo's firmware {0} ({1} MB)...": "RayNeo 펌웨어 {0} 버전({1} MB)을 내려받는 중...",
  "Flash Custom Firmware": "맞춤 펌웨어 설치",
  "Uninstall Custom Firmware": "맞춤 펌웨어 제거",
  "Reinstalling the official firmware removes Faceclaw's custom features. Continue?": "공식 펌웨어 재설치 시\nFaceclaw 맞춤 기능이\n제거됩니다. 계속할까요?",
  "Flashing custom firmware will void your warranty. Continue?": "맞춤 펌웨어를 설치하면\n보증이 무효가 됩니다.\n계속할까요?",
  "official firmware": "공식 펌웨어",
  "custom firmware": "맞춤 펌웨어",
  "Connect & Confirm": "연결 및 확인",
  "Flashing is only available on Android.": "펌웨어 설치는 Android에서만 할 수 있습니다.",
  "Checking Battery": "배터리 확인 중",
  "Confirm On Your Glasses": "안경에서 확인",
  "Preparing to connect. Make sure your glasses are on and the Even app is disconnected.": "연결을 준비하는 중입니다. 안경을 켜고 Even 앱의 연결을 해제하세요.",
  "Couldn't find both glasses arms. Make sure the glasses are powered on and the Even app is disconnected, then retry.": "안경 양쪽 다리를 모두 찾지 못했습니다. 안경이 켜져 있고 Even 앱 연결이 해제됐는지 확인한 뒤 다시 시도하세요.",
  "Connecting to your glasses to re-check the battery...": "배터리를 다시 확인하기 위해 안경에 연결하는 중...",
  "Connecting to your glasses. Watch the lens for a Yes/No prompt.": "안경에 연결하는 중입니다. 렌즈에 확인 창이 뜨면 응답하세요.",
  "Checking the glasses' battery level...": "안경의 배터리 잔량을 확인하는 중...",
  "Look at the lens and choose Yes to flash or No to cancel. (Use the ring or a temple tap to select.)": "렌즈에서 설치하려면 예, 취소하려면 아니요를 선택하세요. 링이나 안경 다리 탭으로 선택할 수 있습니다.",
  "Cancelled.": "취소했습니다.",
  "No response from the glasses.": "안경에서 응답이 없습니다.",
  "Lost connection to the glasses.": "안경 연결이 해제됐습니다.",
  "Connection failed.": "연결에 실패했습니다.",
  "You declined on the glasses. Firmware was not installed.": "안경에서 설치를 거절했습니다. 펌웨어를 설치하지 않았습니다.",
  "Charge Your Glasses": "안경을 충전하세요",
  "battery level unknown; proceeding": "배터리 잔량을 알 수 없어 계속 진행합니다.",
  "battery ok; confirmed earlier on the lens": "배터리 정상. 렌즈에서 이미 확인했습니다.",
  "confirmed on the lens; battery ok": "렌즈에서 확인했습니다. 배터리 정상.",
  "Cancelling...": "취소하는 중...",
  "Confirmed. Downloading the stock firmware...": "확인했습니다. 기본 펌웨어를 내려받는 중...",
  "Downloading the stock firmware from Even's CDN...": "Even CDN에서 기본 펌웨어를 내려받는 중...",
  "Extracting the glasses' fonts for EvenHub apps...": "EvenHub 앱용 안경 글꼴을 추출하는 중...",
  "Verifying the patched firmware...": "패치한 펌웨어를 확인하는 중...",
  "Saving the prepared firmware...": "준비된 펌웨어를 저장하는 중...",
  "Missing glasses addresses or firmware; start over.": "안경 주소나 펌웨어가 없습니다. 처음부터 다시 시도하세요.",
  "Flashing Firmware": "펌웨어 설치 중",
  "Validating the firmware image...": "펌웨어 이미지를 확인하는 중...",
  "Lenses rebooting; reconnecting...": "렌즈가 재시작되어 다시 연결하는 중...",
  "Official firmware reinstalled. Your glasses are rebooting into the stock firmware.": "공식 펌웨어를 다시 설치했습니다. 안경이 기본 펌웨어로 재시작하는 중입니다.",
  "Firmware installed. Your glasses are rebooting into Faceclaw's custom firmware.": "펌웨어를 설치했습니다. 안경이 Faceclaw 맞춤 펌웨어로 재시작하는 중입니다.",
  "Flashing failed.": "펌웨어 설치에 실패했습니다.",
  "Scanning for your glasses...": "안경을 검색하는 중...",
  "This connects to your glasses, asks for confirmation on the lens, checks the battery, then downloads and reflashes the official firmware \u2014 removing Faceclaw's custom features.": "안경에 연결하고 렌즈에서 확인한 뒤 배터리를 점검합니다. 그런 다음 공식 펌웨어를 내려받아 다시 설치하고 Faceclaw 맞춤 기능을 제거합니다.",
  "This connects to your glasses, asks for confirmation on the lens, checks the battery, then downloads, verifies, and flashes Faceclaw's custom firmware.": "안경에 연결하고 렌즈에서 확인한 뒤 배터리를 점검합니다. 그런 다음 Faceclaw 맞춤 펌웨어를 내려받아 확인하고 설치합니다.",
  " Then watch the lens for the confirmation.": " 그런 다음 렌즈에서 확인 요청을 기다리세요.",
  "Connected. Pairing with both lenses \u2014 if your phone asks to pair, accept it (once per lens).{0}": "연결했습니다. 양쪽 렌즈를 페어링합니다. 휴대폰에 요청이 뜨면 각 렌즈당 한 번씩 승인하세요.{0}",
  "The glasses' battery is too low to flash safely ({0}). Charge both lenses to at least {1}%, then tap Retry to check again. You won't need to confirm on the lens a second time.": "안경 배터리가 부족해 안전하게 설치할 수 없습니다({0}). 양쪽 렌즈를 {1}% 이상 충전한 다음 다시 시도를 탭하세요. 렌즈에서 다시 확인할 필요는 없습니다.",
  "{0} prepared and verified ({1} bytes), saved to {2}": "{0} 준비 및 확인 완료({1}바이트), 저장 위치: {2}",
  "Applying patches ({0}/{1})...": "패치를 적용하는 중({0}/{1})...",
  "Starting. Keep both lenses powered on and nearby \u2014 each lens takes a few minutes, and the glasses will reboot when each lens finishes. Do not close the app during flashing.": "설치를 시작합니다. 양쪽 렌즈를 켜고 가까이에 두세요. 렌즈마다 몇 분 걸리며, 각 렌즈의 설치가 끝나면 안경이 재시작합니다. 설치 중 앱을 닫지 마세요.",
  "Connecting to the {0} lens...": "{0} 렌즈에 연결하는 중...",
  "Flashing the {0} lens. Keep the glasses on and nearby.": "{0} 렌즈에 설치 중입니다. 안경을 켜고 가까이에 두세요.",
  "{0} lens: part {1}/{2}, block {3}/{4}": "{0} 렌즈: 부분 {1}/{2}, 블록 {3}/{4}",
  "left": "왼쪽",
  "right": "오른쪽",
  "No right-arm address configured.": "오른쪽 안경 다리 주소가 설정되지 않았습니다.",
  "Your glasses are in silent mode, so they cannot show the confirmation prompt. Long-press both touchpads on the glasses to leave silent mode, then try again.": "안경이 무음 모드라 확인 창을 표시할 수 없습니다. 안경의 양쪽 터치패드를 길게 눌러 무음 모드를 해제한 뒤 다시 시도하세요.",
  "Left lens done. Both lenses reboot briefly; reconnecting for the right lens.": "왼쪽 렌즈 설치가 끝났습니다. 양쪽 렌즈가 잠시 재시작합니다. 오른쪽 렌즈에 다시 연결하는 중입니다.",
  "Both lenses flashed. The glasses are rebooting into the custom firmware.": "양쪽 렌즈에 설치했습니다. 안경이 맞춤 펌웨어로 재시작하는 중입니다.",
  "Both lens addresses are required to flash.": "펌웨어를 설치하려면 양쪽 렌즈 주소가 필요합니다.",
  "Cancelled after the left lens.": "왼쪽 렌즈 설치 후 취소했습니다.",
  "The glasses aren't accepting this phone. Put them in pairing mode: on the charger, hold the button about 5 seconds until the light blinks blue. Then retry.": "안경이 이 휴대폰을 받아들이지 않습니다. 안경을 충전기에 올리고 표시등이 파란색으로 깜박일 때까지 버튼을 약 5초간 길게 눌러 페어링 모드로 전환한 뒤 다시 시도하세요.",
  "Android application context unavailable": "Android 앱에 접근할 수 없습니다.",

  // ---- Glasses pairing ----
  "Pairing is only available on Android.": "페어링은 Android에서만 할 수 있습니다.",
  "Bluetooth is off. Turn it on, then tap Scan.": "Bluetooth가 꺼져 있습니다. 켠 다음 검색을 탭하세요.",
  "Could not start the Bluetooth scan. Check that Bluetooth is on.": "Bluetooth 검색을 시작하지 못했습니다. Bluetooth가 켜져 있는지 확인하세요.",
  "Pair Your Glasses": "내 안경 페어링",
  "Pause scan": "검색 일시 정지",
  "Scan again": "다시 검색",
  "Scan paused. Tap Scan again to look for glasses.": "검색을 일시 정지했습니다. 다시 검색을 탭하여 안경을 찾으세요.",
  "Listening for glasses\u2026": "안경을 찾는 중...",
  "No ring heard yet. Tap the ring to wake it if you have one.": "아직 링을 찾지 못했습니다. 링이 있다면 탭해서 깨우세요.",
  "Scan paused.": "검색을 일시 정지했습니다.",
  "Scanning\u2026": "검색 중...",
  "G1 glasses": "G1 안경",
  "G2 glasses": "G2 안경",
  "Put the glasses in their case with the lid open": "안경을 케이스에 넣고 뚜껑을 여세요",
  "Wear the glasses or take them out of the case": "안경을 착용하거나 케이스에서 꺼내세요",
  " and your R1 ring": " 및 R1 링",
  "Select your {0}{1} below. {2}, and keep them near your phone. If they are not detected, make sure no other apps are connected.": "아래에서 {0}{1}을 선택하세요. {2}. 기기를 휴대폰 가까이에 두세요. 기기를 찾지 못하면 다른 앱에 연결되지 않았는지 확인하세요.",
  "Select your G2 or G1 glasses or RayNeo iO, and your R1 ring if you have one, below. Wear the glasses or take them out of the case (a G1 pairs only in its case, with the lid open), and keep the glasses and phone nearby. If your glasses are not detected, make sure no other apps are connected.": "아래에서 G2, G1 또는 RayNeo iO를 선택하세요. R1 링이 있으면 함께 선택하세요. 안경을 착용하거나 케이스에서 꺼내세요(G1은 케이스에 넣고 뚜껑을 열어야 페어링할 수 있습니다). 안경을 휴대폰 가까이에 두세요. 안경을 찾지 못하면 다른 앱에 연결되지 않았는지 확인하세요.",
  "Scan failed: {0}": "검색 실패: {0}",
  "in their case with the lid open": "안경을 케이스에 넣고 뚜껑을 여세요",
  "out of the case": "안경을 케이스에서 꺼내세요",
  "No glasses heard yet. Make sure they are {0} and not connected to another app. On Android 11 and older, Location must also be switched on for Bluetooth scanning to return results.": "아직 안경을 찾지 못했습니다. {0}. 다른 앱에 연결되지 않았는지 확인하세요. Android 11 이하에서는 Bluetooth 검색을 하려면 위치를 켜야 합니다.",
  "RayNeo iO \u00b7 {0} \u00b7 {1}": "RayNeo iO / {0} / {1}",
  " \u00b7 {0}": " / {0}",
  "unknown": "알 수 없음",
  "{0} \u00b7 serial {1}\nLeft {2} \u00b7 Right {3}": "{0} / 일련번호 {1}\n왼쪽 {2} / 오른쪽 {3}",
  "Ring {0} \u00b7 {1}": "링 {0} / {1}",
  "{0}: {1}. Both arms must be heard before pairing.": "{0}: {1}. 페어링하려면 양쪽 안경 다리를 찾아야 합니다.",
  " \u00b7 serial unknown, cannot match arms": " / 일련번호를 알 수 없어 양쪽을 맞출 수 없습니다",
  "Yours": "내 기기",
  "Closest": "가장 가까움",
  "Only the left arm has been seen \u2014 waiting for the right": "왼쪽 다리만 찾았습니다. 오른쪽을 기다리는 중",
  "Only the right arm has been seen \u2014 waiting for the left": "오른쪽 다리만 찾았습니다. 왼쪽을 기다리는 중",
  "Runs Even's firmware. Faceclaw will install its own, with the glasses in the case": "Even 펌웨어를 사용 중입니다. 안경을 케이스에 넣은 상태에서 Faceclaw 펌웨어를 설치합니다",
  "In safe mode: the firmware restarted repeatedly. Faceclaw can install it again, with the glasses in the case": "펌웨어가 반복해서 재시작되어 안전 모드입니다. 안경을 케이스에 넣고 펌웨어를 다시 설치할 수 있습니다",
  "Left + right arms found. To pair, keep them in the case with the lid open": "양쪽 다리를 찾았습니다. 페어링하려면 케이스에 넣고 뚜껑을 열어 두세요",
  "Left + right arms found \u00b7 serials match": "양쪽 다리를 찾았습니다. 일련번호가 일치합니다",
  "Paired with this phone": "이 휴대폰과 페어링됨",
  "Needs the Faceclaw custom firmware. First time: put it in pairing mode (on the charger, hold the button ~5 s until the light blinks blue).": "Faceclaw 맞춤 펌웨어가 필요합니다. 처음에는 충전기에 올리고 표시등이 파란색으로 깜박일 때까지 버튼을 약 5초간 길게 눌러 페어링 모드로 전환하세요.",
  "Grey": "회색",
  "Brown": "갈색",
  "Frame {0}": "프레임 {0}",
  " \u00b7 ": " / ",

  // ---- Speaker and conversation dialogs ----
  "Sky": "하늘색",
  "Amber": "황갈색",
  "Red": "빨간색",
  "Purple": "보라색",
  "Yellow": "노란색",
  "Teal": "청록색",
  "Pink": "분홍색",
  "Gray": "회색",
  "Speaker management is only available on Android.": "화자 관리는 Android에서만 할 수 있습니다.",
  "No speakers yet \u2014 voices are enrolled automatically while Captions + Save captions run in the Microphones app on the glasses.": "아직 화자가 없습니다. 안경의 마이크 앱에서 자막을 켜고 저장하면 음성을 자동 등록합니다.",
  "Rename speaker": "화자 이름 변경",
  "Rename": "이름 변경",
  "Set tag": "태그 설정",
  "A short label like \"work\", \"family\", or \"neighbor\".": "\"직장\", \"가족\", \"이웃\"처럼 짧은 이름을 붙이세요.",
  "Set color": "색상 설정",
  "Merge into...": "다른 화자에 합치기...",
  "Merge speakers": "화자 합치기",
  "Merge": "합치기",
  "Delete speaker": "화자 삭제",
  "Delete": "삭제",
  "View insights": "대화 요약 보기",
  "Set as my voice": "내 목소리로 설정",
  "View conversations": "대화 보기",
  "Last heard {0}": "마지막으로 들은 시각: {0}",
  "{0} lines": "{0}줄",
  "Last heard {0}.": "마지막으로 들은 시각: {0}.",
  "Last conversation: {0}": "마지막 대화: {0}",
  "• {0}": "- {0}",
  "Action items:\n{0}": "할 일:\n{0}",
  "Facts:\n{0}": "기억할 내용:\n{0}",
  "No conversation insights yet \u2014 they are generated on-device when a captioned conversation with this person ends (requires the downloaded assistant model).": "아직 대화 요약이 없습니다. 이 사람과 자막을 사용한 대화가 끝나면 기기에서 요약을 만듭니다(내려받은 어시스턴트 모델 필요).",
  "{0}'s lines and voice-print will move to the speaker you pick.": "{0} 화자의 발화와 음성 특징을 선택한 화자에게 옮깁니다.",
  "Merge {0} into {1}? This cannot be undone.": "{0} 화자를 {1} 화자에 합칠까요? 되돌릴 수 없습니다.",
  "Delete {0}? Their transcript lines stay but lose the speaker label.": "{0} 화자를 삭제할까요? 대화 기록은 남지만 화자 이름이 사라집니다.",
  "Conversation": "대화",
  "Conversation review is only available on Android.": "대화 기록은 Android에서만 볼 수 있습니다.",
  "no recording": "녹음 없음",
  "This conversation is no longer in the store.": "이 대화는 저장소에 없습니다.",
  "No transcript lines were saved for this conversation.": "이 대화에 저장된 기록이 없습니다.",
  "This conversation has no speakers to split.": "이 대화에는 분리할 화자가 없습니다.",
  "Split speaker": "화자 분리",
  "Move one speaker's lines in this conversation to a new profile.": "이 대화에서 한 화자의 발화를 새 프로필로 옮깁니다.",
  "Split": "분리",
  "Delete this conversation, its transcript, and its recording link? This cannot be undone.": "이 대화, 대화 기록, 녹음 링크를 삭제할까요? 되돌릴 수 없습니다.",
  "Reassign speaker": "화자 변경",
  "Whose line is this?": "누가 한 말인가요?",
  "Unknown": "알 수 없음",
  "Playback failed: {0}": "재생 실패: {0}",
  "Could not open the recording: {0}": "녹음을 열지 못했습니다: {0}",
  "Re-diarizing\u2026 {0}%": "화자를 다시 구분하는 중... {0}%",
  "Re-diarization done: {0} voices, {1} lines reassigned, {2} new speakers.": "화자 구분 완료: 목소리 {0}개, 재지정 발화 {1}줄, 새 화자 {2}명.",
  "Move {0}'s lines in this conversation to a new speaker?": "이 대화의 {0} 발화를 새 화자에게 옮길까요?",
  "Delete failed: {0}": "삭제 실패: {0}",
  "Reassign failed: {0}": "화자 변경 실패: {0}",
  "Could not read saved conversations.": "저장된 대화를 읽지 못했습니다.",
  "No conversations match this search.": "검색 조건에 맞는 대화가 없습니다.",
  "No conversations yet \u2014 enable Captions + Save captions in the Microphones app on the glasses.": "아직 대화가 없습니다. 안경의 마이크 앱에서 자막과 자막 저장을 켜세요.",
  "Re-diarize": "화자 다시 구분",
  "Split speaker...": "화자 분리...",
  "Search (e.g. lunch past 2 days, angry)": "검색(예: lunch past 2 days, angry)",
  "my voice": "내 목소리",

  // ---- Keyboard pairing and input tokens ----
  "keyboard": "키보드",
  "Glasses not connected": "안경 연결 안 됨",
  "Not set up": "설정 안 됨",
  "Scanning...": "검색 중...",
  "Pairing with {0}...": "{0} 페어링 중...",
  "Setting up {0}...": "{0} 설정 중...",
  "Connected: {0}": "연결됨: {0}",
  "Waiting for {0}": "{0} 대기 중",
  "{0} (disconnected)": "{0} (연결 해제)",
  "Forget {0}": "{0} 등록 해제",
  "Type {0} on the keyboard,": "키보드에서 {0} 입력 후",
  "Does the keyboard show {0}?": "키보드에 {0} 코드가 표시되나요?",
  "Show {0} other device": "기타 기기 {0}개 보기",
  "Show {0} other devices": "기타 기기 {0}개 보기",
  "Reconnect {0}": "{0} 다시 연결",
  "Code on keyboard": "키보드에 표시된 코드",
  "Scanning": "검색 중",
  "Offline": "오프라인",
  "Connect G2 glasses to pair one.": "G2 안경을 연결하세요.",
  "then press Enter.": "Enter를 누르세요.",
  "Yes, pair": "예, 페어링",
  "Enter the code the keyboard shows.": "키보드에 보이는 코드를 입력하세요.",
  "Pair with this code": "이 코드로 페어링",
  "Cancel pairing": "페어링 취소",
  "No keyboards found.": "키보드를 찾지 못했습니다.",
  "Put it in pairing mode.": "키보드를 페어링 모드로 전환하세요.",
  "Forget this keyboard": "이 키보드 등록 해제",
  "Pair a different keyboard": "다른 키보드 페어링",
  "Reconnect now": "지금 다시 연결",
  "Stop reconnecting": "다시 연결 중지",
  "Put the keyboard in pairing mode,": "키보드를 페어링 모드로 전환한 뒤",
  "then scan.": "검색하세요.",
  "Scan for keyboards": "키보드 검색",
  "Invalid keyboard address": "잘못된 키보드 주소입니다.",
  "No remembered keyboard": "등록된 키보드가 없습니다.",
  "No pairing comparison is pending": "확인할 페어링 코드가 없습니다.",
  "No pairing code is pending": "입력할 페어링 코드가 없습니다.",
  "Connect to G2 glasses running Faceclaw firmware first": "Faceclaw 펌웨어가 설치된 G2 안경을 먼저 연결하세요.",
  "Another keyboard operation is in progress": "다른 키보드 작업이 진행 중입니다.",
  "The glasses are still closing the previous keyboard link; try again in a moment": "이전 키보드 연결을 해제하는 중입니다. 잠시 후 다시 시도하세요.",
  "The glasses' radio is busy (usually the ring reconnecting). Wait a few seconds and try again.": "안경이 통신 중입니다(대개 링 다시 연결 중). 몇 초 뒤 다시 시도하세요.",
  "The glasses have no room for another connection or pairing.": "안경에 추가 연결이나 페어링을 위한 공간이 없습니다.",
  "Provide input": "조작 입력",
  "Text to foreground window": "앞 창에 텍스트 입력",
  "Text to voice assistant": "음성 어시스턴트에 입력",
  "Token name": "토큰 이름",
  "Revoke token": "토큰 폐기",
  "Revoke": "폐기",
  "Create input token": "입력 토큰 만들기",
  "Generate token": "토큰 생성",
  "Save your token now": "지금 토큰을 저장하세요",
  "Copy token to phone clipboard": "휴대폰 클립보드에 복사",
  "Show token (only available now)": "토큰 보기(지금만 가능)",
  "Localhost + Tailscale (auto)": "Localhost + Tailscale(자동)",
  "Localhost / USB only": "Localhost / USB만",
  "Listening interfaces": "수신 인터페이스",
  "Create token": "토큰 만들기",
  "Connection information": "연결 정보",
  "Could not update token.": "토큰을 변경하지 못했습니다.",
  "Revoke {0}?": "{0} 토큰을 폐기할까요?",
  "Token copied. Save it in the calling app or FACECLAW_TOKEN. The secret cannot be shown again after leaving this menu.": "토큰을 복사했습니다. 호출하는 앱이나 FACECLAW_TOKEN에 저장하세요. 이 메뉴를 닫으면 토큰을 다시 볼 수 없습니다.",
  "Copied": "복사됨",
  "Input token": "입력 토큰",
  "{0}\n\nAndroid USB: adb forward tcp:8791 tcp:8791\n\niOS USB: iproxy 8791 8791\n\nTailscale: use --host with the displayed tunnel IP. Listening interfaces lets you select a tunnel if auto detection fails. Wi-Fi/LAN addresses are never selected.\n\nUse scripts/faceclaw-input.cjs with FACECLAW_TOKEN set. Tokens grant only the selected permissions. Revoking a token takes effect on the next request. Text is blocked while the glasses are locked.": "{0}\n\nAndroid USB: adb forward tcp:8791 tcp:8791\n\niOS USB: iproxy 8791 8791\n\nTailscale: --host에 표시된 터널 IP를 지정하세요. 자동 감지가 실패하면 수신 인터페이스에서 터널을 선택하세요. Wi-Fi/LAN 주소는 선택되지 않습니다.\n\nFACECLAW_TOKEN을 설정한 뒤 scripts/faceclaw-input.cjs를 실행하세요. 선택한 권한만 토큰에 부여됩니다. 폐기는 다음 요청부터 적용됩니다. 안경이 잠겨 있으면 텍스트 입력이 차단됩니다.",
  "Input API": "입력 API",
  "Enter a token name (1–80 characters).": "토큰 이름을 1~80자로 입력하세요.",
  "Select at least one permission.": "권한을 하나 이상 선택하세요.",
  "Revoke a token before creating more (maximum 32).": "새 토큰을 만들려면 기존 토큰을 폐기하세요(최대 32개).",
  "Secure random token generation failed.": "보안 토큰을 만들지 못했습니다.",
  "No tokens; listener stopped.": "토큰이 없어 수신을 중지했습니다.",
  "no addresses": "주소 없음",
  "Listening on {0}.": "수신 주소: {0}.",
  "\nSelected tunnel not found; localhost only. Enable Tailscale or select its tunnel interface.": "\n선택한 터널을 찾지 못해 localhost에서만 수신합니다. Tailscale을 켜거나 터널 인터페이스를 선택하세요.",

  // ---- Privacy, bridge, Nightscout, and Apple Watch help ----
  "No Faceclaw statistics": "Faceclaw 통계 없음",
  "Version, devices, and connection reliability statistics": "버전, 기기, 연결 안정성",
  "More detailed usage data": "자세한 사용 통계",
  "{0} Optional statistics Faceclaw may send its developers once a day, to help fix problems and improve the app. None: no Faceclaw statistics are stored or sent. Minimal: the app version, which devices are paired and in use, and how reliable the connection to them is. Full: also settings chosen from fixed options, and which kinds of API key are set (never the keys themselves).": "{0} 문제 해결과 개선을 위해 개발자에게 통계를 하루 한 번 보낼 수 있습니다. 없음: 저장/전송 안 함. 최소: 앱 버전, 사용 기기, 연결 안정성. 전체: 고정 설정값, API 키 종류 추가(키 제외).",
  "With TestFlight, crash/usage reports continue even with None. See Privacy policy for details.": "TestFlight는 없음이어도 오류/사용을 보고합니다(개인정보 처리방침 참고).",
  "Google ML Kit diagnostics for translation and QR scanning are separate from this setting. See Privacy policy for details.": "Google ML Kit 번역/QR 진단은 별개입니다(개인정보 처리방침 참고).",
  " On iOS, App Transport Security blocks connections without TLS to most addresses, so use a wss:// address unless the app was built with an exception for your host.": " iOS는 대부분의 호스트에 TLS 없는 연결을 차단합니다. 빌드할 때 호스트를 예외로 지정하지 않았다면 wss:// 주소를 사용하세요.",
  "Hostname or IP address (e.g. a Tailscale address) of the machine running the agent bridge, dialed without TLS on the Bridge port. A full wss:// (or ws://) address is used as written instead, for a bridge behind a TLS proxy such as `tailscale serve`.{0}": "에이전트 브리지의 호스트 이름 또는 IP(예: Tailscale)입니다. 브리지 포트에 TLS 없이 연결합니다. tailscale serve 같은 TLS 프록시 뒤에 있다면 wss:// 또는 ws:// 전체 주소를 그대로 사용합니다.{0}",
  "{0} ({1}; 0 = off)": "{0} ({1}; 0 = 꺼짐)",
  "{0} Enter 0 to disable.": "{0} 끄려면 0을 입력하세요.",
  "Max cannula age": "캐뉼라 사용 시간 한도",
  "h": "시간",
  "Warn when time since the last site change exceeds this many hours.": "주입 부위를 바꾼 뒤 이 시간이 지나면 경고합니다.",
  "Cartridge low threshold": "카트리지 잔량 기준",
  "Warn when the pump reservoir falls below this many units.": "펌프 잔량이 이 단위 수보다 적으면 경고합니다.",
  "Battery voltage threshold": "배터리 전압 기준",
  "Warn when pump battery voltage falls below this value.": "펌프 배터리 전압이 이 값보다 낮으면 경고합니다.",
  "Max time since last loop": "루프 실행 간격 한도",
  "min": "분",
  "Warn when time since the last loop exceeds this many minutes.": "마지막 루프 실행 후 이 시간이 지나면 경고합니다.",
  "Faceclaw Statistics": "Faceclaw 통계",
  "TestFlight reports are separate. ": "TestFlight 보고서는 별개입니다. ",
  "Google ML Kit diagnostics are separate. ": "Google ML Kit 진단은 별개입니다. ",
  "{0}Choose Faceclaw statistics below. Details and controls: Settings > Privacy.": "{0}아래에서 Faceclaw 통계를 선택하세요. 자세한 내용과 설정은 설정 > 개인정보에서 볼 수 있습니다.",
  "This build of Faceclaw was made without its watch app. See apple-watch/README.md.": "이 Faceclaw 빌드에는 워치 앱이 없습니다. apple-watch/README.md를 보세요.",
  "Opens {0}. {1}": "{0}을 엽니다. {1}",
  "Couldn't open {0}. Open it from the Home Screen. {1}": "{0}을 열지 못했습니다. 홈 화면에서 직접 여세요. {1}",
  "the Watch app": "Watch 앱",
  "Scroll down to Available Apps and tap Install next to Faceclaw.": "사용 가능한 앱까지 아래로 스크롤한 다음 Faceclaw 옆의 설치를 탭하세요.",
  "On Faceclaw's page, the button that installs the Apple Watch app is under Information.": "Faceclaw 페이지의 정보에서 Apple Watch 앱 설치 버튼을 찾을 수 있습니다.",
  "Install watch app": "워치 앱 설치",
  "Opens {0} on your iPhone. {1}": "iPhone에서 {0}을 엽니다. {1}",
  "Unlock your iPhone and open Faceclaw to go on to {0}. {1}": "iPhone 잠금을 해제하고 Faceclaw를 열면 {0}으로 이동합니다. {1}",
  "Couldn't open {0} on your iPhone. Open it from the Home Screen. {1}": "iPhone에서 {0}을 열지 못했습니다. 홈 화면에서 직접 여세요. {1}",
  "The left and right temples report different serial numbers (left {0}, right {1}).": "양쪽 안경 다리의 일련번호가 다릅니다(왼쪽 {0}, 오른쪽 {1}).",
  " They are not even the same model: {0} and {1}.": " 모델도 다릅니다: {0}, {1}.",
  " These are arms from two different pairs \u2014 check the serial printed inside each temple and pair a matched set.": " 안경 다리가 서로 다른 안경에서 왔습니다. 각 안경 다리 안쪽의 일련번호를 확인해 일치하는 두 다리를 페어링하세요.",
  "{0} advertised address {1} differs from its radio address {2}.": "{0} 광고 주소 {1}이 무선 주소 {2}과 다릅니다.",
  "Left arm: {0}.": "왼쪽 다리: {0}.",
  "Right arm: {0}.": "오른쪽 다리: {0}.",
  "Left arm's": "왼쪽 다리의",
  "Right arm's": "오른쪽 다리의",
  "The ring's": "링의",
  "{0} \u00b7 serial \u2026{1}": "{0} / 일련번호 끝 {1}",
  "It advertises {0} but was heard as {1}.": "광고 주소는 {0}이지만 감지된 주소는 {1}입니다.",
  "no serial in the advertisement (it may still be arriving)": "광고에서 일련번호를 아직 받지 못했습니다",
  "advertisement carried no name-consistent MAC window": "광고에 이름과 일치하는 MAC 주소가 없습니다",
  "no manufacturer data (serial unknown)": "제조사 데이터가 없어 일련번호를 알 수 없습니다",
  "could not extract a serial from the manufacturer data": "제조사 데이터에서 일련번호를 읽지 못했습니다",

  // ---- On-glasses prompt, status, and conversation labels ----
  "No, cancel": "아니요, 취소",
  "Yes, flash": "예, 설치",
  "My app": "내 앱",
  "Page {0}/{1}": "페이지 {0}/{1}",
  "Keep Faceclaw open on the iPhone while flashing.": "설치 중에는 iPhone에서 Faceclaw를 열어 두세요.",
  "Prepared firmware failed SHA-256 verification. Prepare the firmware again before flashing.": "준비한 펌웨어의 SHA-256 검증에 실패했습니다. 설치하기 전에 펌웨어를 다시 준비하세요.",
  "Flashing was interrupted because Faceclaw left the foreground. Keep both lenses charged, return to Faceclaw, and retry both lenses.": "Faceclaw가 백그라운드로 이동해 설치를 중단했습니다. 양쪽 렌즈를 충전한 상태에서 Faceclaw로 돌아와 양쪽 모두 다시 시도하세요.",
  "Cancelled. Retry with both lenses powered on to complete installation.": "취소했습니다. 설치를 완료하려면 양쪽 렌즈를 켜고 다시 시도하세요.",
  "happy": "기쁨",
  "excited": "들뜸",
  "calm": "차분함",
  "relieved": "안도",
  "confident": "자신감",
  "surprised": "놀람",
  "confused": "혼란",
  "bored": "지루함",
  "anxious": "불안",
  "embarrassed": "당황",
  "frustrated": "답답함",
  "sad": "슬픔",
  "angry": "화남",
  "disgusted": "불쾌함",

  // ---- Conversation and known platform errors ----
  "Applying diarization failed: {0}": "화자 구분 결과를 적용하지 못했습니다: {0}",
  "Re-diarization failed to start: {0}": "화자 구분을 시작하지 못했습니다: {0}",
  "This conversation has no saved recording to re-analyze.": "이 대화에는 다시 분석할 녹음이 없습니다.",
  "Download the re-diarization and speaker voice models first (Microphones > Voice & speakers).": "먼저 마이크 > 음성 및 화자에서 화자 구분 모델과 화자 음성 모델을 내려받으세요.",
  "No Android activity is available": "Android 화면에 접근할 수 없습니다.",
  "No Android application context is available": "Android 앱에 접근할 수 없습니다.",

  // ---- Firmware download and keyboard errors ----
  "Patched firmware failed verification.\nexpected {0}\ngot      {1}": "패치한 펌웨어를 확인하지 못했습니다.\n예상: {0}\n실제: {1}",
  "Downloaded stock firmware failed verification.\nexpected {0}\ngot      {1}": "내려받은 기본 펌웨어를 확인하지 못했습니다.\n예상: {0}\n실제: {1}",
  "Could not reach Even's firmware CDN: {0}": "Even 펌웨어 CDN에 연결하지 못했습니다: {0}",
  "Firmware download failed (HTTP {0}).": "펌웨어 다운로드에 실패했습니다(HTTP {0}).",
  "The firmware was verified, but its EvenHub fonts could not be extracted: {0}": "펌웨어는 확인했지만 EvenHub 글꼴을 추출하지 못했습니다: {0}",
  "Could not reach Even's firmware server: {0}": "Even 펌웨어 서버에 연결하지 못했습니다: {0}",
  "The firmware download failed (HTTP {0}).": "펌웨어 다운로드에 실패했습니다(HTTP {0}).",
  "Even's firmware download failed verification.\nexpected {0}\ngot      {1}": "내려받은 Even 펌웨어를 확인하지 못했습니다.\n예상: {0}\n실제: {1}",
  "Could not download RayNeo's firmware: {0}": "RayNeo 펌웨어를 내려받지 못했습니다: {0}",
  "The download of RayNeo's firmware failed (HTTP {0}).": "RayNeo 펌웨어 다운로드에 실패했습니다(HTTP {0}).",
  "The glasses aren't ready for keyboard commands": "안경이 아직 키보드 명령을 받을 수 없습니다.",
  "The keyboard didn't answer": "키보드에서 응답이 없습니다.",
  "Pairing with the keyboard failed": "키보드와 페어링하지 못했습니다.",
  "Invalid BLE address": "잘못된 BLE 주소입니다.",
  "Invalid pairing passkey": "잘못된 페어링 코드입니다.",
  "Keyboard client closed": "키보드 연결이 종료됐습니다.",
  "The glasses' battery is at {0}%. Charge them to at least {1}% first.": "안경 배터리가 {0}%입니다. 먼저 {1}% 이상 충전하세요.",
  "The glasses have no room for the update.": "안경에 업데이트를 설치할 공간이 없습니다.",
  "The glasses are busy. Wait a moment and retry.": "안경에서 다른 작업이 진행 중입니다. 잠시 기다린 뒤 다시 시도하세요.",
  "The glasses refused to start the update.": "안경이 업데이트를 시작하지 않았습니다.",
  "The install failed.": "설치에 실패했습니다.",
  "The glasses' answer couldn't be read.": "안경의 응답을 읽지 못했습니다.",
  "Faceclaw supports the RayNeo iO only on Android so far.": "Faceclaw는 현재 Android에서만 RayNeo iO를 지원합니다.",

  // ---- Bluetooth errors (native/ios-bluetooth.ts, native/device-discovery*.ts) ----
  "Bluetooth is unavailable on this device. Use the physical iPhone.": "이 기기에서는 Bluetooth를 사용할 수 없습니다. 실제 iPhone에서 실행하세요.",
  "Allow Faceclaw to use Bluetooth in iPhone Settings.": "iPhone 설정에서 Faceclaw의 Bluetooth 사용을 허용하세요.",
  "Turn on Bluetooth, then try again.": "Bluetooth를 켠 다음 다시 시도하세요.",
  "Waiting for Bluetooth permission timed out. Try again after allowing Bluetooth.": "Bluetooth 권한을 기다리다 시간이 초과됐습니다. Bluetooth를 허용한 뒤 다시 시도하세요.",
  "Bluetooth scan cancelled": "Bluetooth 검색을 취소했습니다.",
  "Bluetooth scan cancelled.": "Bluetooth 검색을 취소했습니다.",
  "Bluetooth connection cancelled": "Bluetooth 연결을 취소했습니다.",
  "{0} advertises as {1}, not {2}. Check Configure devices.": "{0} 주소의 기기가 {1} 역할로 광고하지만 설정된 역할은 {2}입니다. 기기 설정을 확인하세요.",
  "Could not find the {0} arm. Wake the glasses, disconnect other apps, and scan again.": "{0} 안경 다리를 찾지 못했습니다. 안경을 깨우고 다른 앱의 연결을 해제한 뒤 다시 검색하세요.",
  " and ": " 및 ",
  "ring": "링",
  "Bluetooth is unavailable. Turn it on, then tap Scan.": "Bluetooth를 사용할 수 없습니다. 켠 다음 검색을 탭하세요.",
  "Bluetooth is unavailable.": "Bluetooth를 사용할 수 없습니다.",
  "Bluetooth scan failed: {0} ({1})": "Bluetooth 검색 실패: {0} ({1})",
  "Bluetooth is off or BLE scanning is unavailable.": "Bluetooth가 꺼져 있거나 BLE 검색을 사용할 수 없습니다.",
  "No matching devices found.": "일치하는 기기를 찾지 못했습니다.",

  // ---- Disconnect Other Apps (onboarding-unpair-view-model.ts, native/even-app-conflict.ts) ----
  "Your glasses can only be connected to one app or phone at a time. If they're connected to another app or another phone, disconnect them there before continuing. If nothing else is connected, you can continue.":
    "안경은 한 번에 하나의 앱이나 휴대폰에만 연결할 수 있습니다. 다른 앱이나 다른 휴대폰에 연결되어 있다면 계속하기 전에 그곳에서 연결을 해제하세요. 다른 곳에 연결되어 있지 않다면 계속할 수 있습니다.",
  "Your glasses can only be connected to one app or phone at a time. If they're connected to another app (such as Even Realities or MentraOS) or another phone, disconnect them there before continuing. If nothing else is connected, you can continue.":
    "안경은 한 번에 하나의 앱이나 휴대폰에만 연결할 수 있습니다. 다른 앱(Even Realities, MentraOS 등)이나 다른 휴대폰에 연결되어 있다면 계속하기 전에 그곳에서 연결을 해제하세요. 다른 곳에 연결되어 있지 않다면 계속할 수 있습니다.",
  "If your R1 ring is connected to the Even Realities app, go to Home, select the ring, open the Connection submenu, and press Disconnect":
    "R1 링이 Even Realities 앱에 연결되어 있다면 홈에서 링을 선택하고 연결 하위 메뉴를 열어 연결 해제를 누르세요",
  "If you use the Even Realities app, go to Home, select your glasses, open the Connection submenu, and press Disconnect":
    "Even Realities 앱을 사용한다면 홈에서 안경을 선택하고 연결 하위 메뉴를 열어 연결 해제를 누르세요",
  ". Then go back to Home and disconnect your R1 ring the same way": ". 그런 다음 홈으로 돌아가 같은 방법으로 R1 링의 연결도 해제하세요",
  " (or disable the Even app's \"nearby devices\" permission).": " (또는 Even 앱의 \"근처 기기\" 권한을 끄세요).",
  "Even app not installed": "Even 앱 미설치",
  "Unable to open Even app settings": "Even 앱 설정을 열 수 없음",
  "The official Even Realities app isn't installed on this phone. If your glasses are connected to another app or phone, disconnect them there. Otherwise, you can continue.":
    "이 휴대폰에는 Even Realities 공식 앱이 설치되어 있지 않습니다. 안경이 다른 앱이나 휴대폰에 연결되어 있다면 그곳에서 연결을 해제하세요. 그렇지 않다면 계속할 수 있습니다.",
  "Open your phone's settings manually to manage the Even app, or disconnect your glasses from within the app that's connected to them.":
    "휴대폰 설정을 직접 열어 Even 앱을 관리하거나, 안경이 연결된 앱에서 안경의 연결을 해제하세요.",

  // ---- Configure Devices (config-view-model.ts) ----
  "Scan for glasses to pick yours by model and serial, load the addresses of devices paired with this phone, or enter them by hand, then Continue.":
    "안경 찾기로 모델과 일련번호를 보고 내 안경을 고르거나, 페어링된 기기 불러오기로 이 휴대폰에 페어링된 기기의 주소를 불러오거나, 주소를 직접 입력한 다음 계속을 탭하세요.",
  "Edit addresses manually, scan for glasses, or load them from paired devices.": "주소를 직접 수정하거나, 안경 찾기 또는 페어링된 기기 불러오기로 주소를 가져올 수 있습니다.",
  "Scan for glasses to pick yours by model and serial, or enter the addresses by hand, then Continue.":
    "안경 찾기로 모델과 일련번호를 보고 내 안경을 고르거나 주소를 직접 입력한 다음 계속을 탭하세요.",
  "Edit addresses manually or scan for glasses.": "주소를 직접 수정하거나 안경 찾기로 가져올 수 있습니다.",
  "Serial {0}": "일련번호 {0}",
  "Left {0}": "왼쪽 {0}",
  "Right {0}": "오른쪽 {0}",
  "Ring {0}": "링 {0}",
  "paired {0}": "{0} 페어링",
  "Loaded paired devices.": "페어링된 기기를 불러왔습니다.",
  "Right arm MAC address is invalid.": "오른쪽 안경다리 MAC 주소가 올바르지 않습니다.",
  "Left arm MAC address is invalid.": "왼쪽 안경다리 MAC 주소가 올바르지 않습니다.",
  "Ring MAC address is invalid.": "링 MAC 주소가 올바르지 않습니다.",
  "Each device must have a different MAC address.": "기기마다 MAC 주소가 달라야 합니다.",
  "Saved. Continuing...": "저장했습니다. 계속하는 중...",
  "Saved device addresses.": "기기 주소를 저장했습니다.",
  "Discovery is only available on Android.": "기기 검색은 Android에서만 할 수 있습니다.",

  // ---- Dashboard (Glanceboard) app: entry page and its settings ----
  "Your Glanceboard is a display for things you want to look at quickly. Starting from the screen being off, you can show the glanceboard with a tap or long-press-and-hold. It will close automatically.":
    "대시보드는 빠르게 확인할 정보를 모아 보여 주는 화면입니다. 화면이 꺼진 상태에서 탭하거나 길게 누르고 있으면 대시보드가 나타나고, 잠시 뒤 자동으로 닫힙니다.",
  "Select Contents": "내용 선택",
  "Empty": "비어 있음",
  "System card": "시스템 카드",
  "Glanceboard settings": "대시보드 설정",
  "{0} settings": "{0} 설정",
  "Enable Glanceboard": "대시보드 사용",
  "Layout": "배치",
  "Trigger": "표시 방법",
  "Show on tap": "탭하면 표시",
  "Show on long press": "길게 누르면 표시",
  "Show on head tilt": "고개를 들면 표시",
  "Head tilt timeout": "고개 들기 표시 시간",
  "Head tilt angle": "고개 들기 각도",
  "Glasses default": "안경 기본값",
  "Show lines": "구분선 표시",
  "Cards": "카드",
  "{0} s": "{0}초",
  "{0} min": "{0}분",

  // ---- iOS connection details ----
  "Preview only. Configure devices, then connect.": "미리보기 전용입니다. 기기를 설정한 뒤 연결하세요.",

  // ---- Notification filter, the phone's touchpad, voice provider ----
  "No notification sources discovered yet.": "아직 찾은 알림 출처가 없습니다.",
  "On = show popups on glasses": "켜짐 = 안경에 팝업 표시",
  "Display off": "화면 꺼짐",
  "Glasses disconnected": "안경 연결 안 됨",
  "Silent mode": "무음 모드",
  "On-device (Apple)": "기기 내장(Apple)",

  // ---- Nightscout ----
  "Nightscout needs configuration.": "Nightscout 설정이 필요합니다.",
  "Long-press for the menu, then pick Settings to set the site URL and API token.":
    "길게 눌러 메뉴를 열고 설정을 골라 사이트 URL과 API 토큰을 입력하세요.",
  "No Nightscout data available.": "Nightscout 데이터가 없습니다.",
  "Refresh": "새로 고침",
  "Nightscout settings": "Nightscout 설정",

  // ---- Dashboard slot picker and font pickers ----
  "Top left": "왼쪽 위",
  "Top right": "오른쪽 위",
  "Middle left": "왼쪽 가운데",
  "Middle right": "오른쪽 가운데",
  "Bottom left": "왼쪽 아래",
  "Bottom right": "오른쪽 아래",
  "Glanceboard font": "대시보드 글꼴",
  "UI font": "UI 글꼴",
  "Terminal font": "터미널 글꼴",
  "Font Face": "글꼴 종류",
  "Weight": "굵기",
  "Size": "크기",
  "Same as UI font": "UI 글꼴과 같음",
  "Line height: {0}px": "줄 높이: {0}px",

  // ---- Voice, assistant and keyboard dialogs (ui/shell/input-dialog.ts) ----
  "Starting microphone...": "마이크를 켜는 중...",
  "Sending...": "보내는 중...",
  "Send, continue, or discard?": "보내기, 계속, 버리기 중 선택",
  "Continue (Needs LLM API key)": "계속(LLM API 키 필요)",
  "Finishing transcription...": "음성 인식을 마무리하는 중...",
  "Continuation cancelled": "계속하기 취소됨",
  "Refinement cancelled": "다듬기 취소됨",
  "Listening...": "듣는 중...",
  "No follow-up heard": "추가로 들린 말 없음",
  "Refining...": "다듬는 중...",
  "Say more, or describe an edit...": "더 말하거나 고칠 내용을 말하세요...",
  "(no speech detected)": "(인식된 말 없음)",
  "Thinking...": "생각하는 중...",
  "(no reply)": "(응답 없음)",
  "Cancelled": "취소됨",
  "Follow-up": "이어서 묻기",
  "Type on the phone": "휴대폰에서 입력하세요",
  "(nothing typed yet)": "(아직 입력한 내용 없음)",

  // ---- Voice capture statuses the dialog shows (native/voice-control*.ts, the STT clients, VoiceCaptureSession.kt) ----
  "Waiting for microphone permission...": "마이크 권한을 기다리는 중...",
  "Allow microphone access in the prompt on your phone.": "휴대폰에 뜬 요청에서 마이크 접근을 허용하세요.",
  "Microphone access denied.": "마이크 접근이 거부되었습니다.",
  "Enable the microphone for Faceclaw in the phone's app settings, then try again.":
    "휴대폰의 앱 설정에서 Faceclaw의 마이크를 켠 뒤 다시 시도하세요.",
  "Voice input couldn't start.": "음성 입력을 시작하지 못했습니다.",
  "Opening the recording...": "녹음을 여는 중...",
  "Voice control stopped.": "음성 제어가 멈췄습니다.",
  "Waiting for the glasses...": "안경을 기다리는 중...",
  "Connecting to ElevenLabs...": "ElevenLabs에 연결하는 중...",
  "Connecting to OpenAI...": "OpenAI에 연결하는 중...",
  "Connecting to Soniox...": "Soniox에 연결하는 중...",
  "Connecting to Whisper server...": "Whisper 서버에 연결하는 중...",
  "Listening (ElevenLabs)...": "듣는 중(ElevenLabs)...",
  "Listening (OpenAI)...": "듣는 중(OpenAI)...",
  "Listening (Soniox)...": "듣는 중(Soniox)...",
  "Listening (on-device)...": "듣는 중(기기 내장)...",
  "Listening (Whisper server)...": "듣는 중(Whisper 서버)...",
  "Listening (cloud)...": "듣는 중(클라우드)...",
  "On-device transcription failed.": "기기 내장 음성 인식에 실패했습니다.",
  "Whisper server URL is not a valid http(s) address.": "Whisper 서버 URL이 올바른 http(s) 주소가 아닙니다.",
  "Whisper server lists no models; set the model in Settings > Voice.":
    "Whisper 서버에 모델 목록이 없습니다. 설정 > 음성에서 모델을 지정하세요.",
  "Voice control is already listening.": "음성 제어가 이미 듣고 있습니다.",
  "Voice control needs an active G2 connection.": "음성 제어에는 G2 연결이 필요합니다.",
  "Could not start G2 microphone input.": "G2 마이크 입력을 시작하지 못했습니다.",
  "Voice model not downloaded (see Settings > Voice).": "음성 모델을 내려받지 않았습니다(설정 > 음성 참고).",
  "Loading transcription model...": "음성 인식 모델을 불러오는 중...",
  "Could not start the phone microphone.": "휴대폰 마이크를 켜지 못했습니다.",
  "The phone microphone stopped.": "휴대폰 마이크가 멈췄습니다.",
  "Could not start the glasses microphone array.": "안경 마이크 배열을 켜지 못했습니다.",
  "Waiting for the glasses microphones...": "안경 마이크 배열을 기다리는 중...",
  "Waiting for the glasses microphone...": "안경 마이크를 기다리는 중...",
  "Replay finished.": "재생이 끝났습니다.",
  "Waiting for the glasses microphone\u2026": "안경 마이크를 기다리는 중...",
  "Voice input ready.": "음성 입력 준비가 되었습니다.",
  "Open Faceclaw on the phone once to allow Speech Recognition.": "휴대폰에서 Faceclaw를 한 번 열어 음성 인식을 허용하세요.",
  "Allow Speech Recognition for Faceclaw in iPhone Settings.": "iPhone 설정에서 Faceclaw의 음성 인식을 허용하세요.",
  "Open Faceclaw on the phone to allow microphone access.": "휴대폰에서 Faceclaw를 열어 마이크 접근을 허용하세요.",
  "Allow Microphone access for Faceclaw in iPhone Settings.": "iPhone 설정에서 Faceclaw의 마이크 접근을 허용하세요.",
  "No microphone audio received. Reconnect the glasses and try again.":
    "마이크 오디오가 들어오지 않았습니다. 안경을 다시 연결한 뒤 다시 시도하세요.",
  "Paused while Faceclaw is in the background.": "Faceclaw가 백그라운드에 있는 동안 일시 정지했습니다.",
  "Phone voice input stopped.": "휴대폰 음성 입력이 멈췄습니다.",
  "Recognizing\u2026": "인식하는 중...",
  "Glasses disconnected. Start voice input again after reconnecting.":
    "안경 연결이 해제되었습니다. 다시 연결한 뒤 음성 입력을 다시 시작하세요.",
  "Glasses disconnected. Transcription resumes when they reconnect.":
    "안경 연결이 해제되었습니다. 다시 연결되면 음성 인식이 이어집니다.",
  "Ready to send": "보낼 준비 됨",
  "Listening on phone\u2026 {0}s": "휴대폰에서 듣는 중... {0}초",
  "Listening on glasses\u2026 {0}s": "안경에서 듣는 중... {0}초",

  // ---- One part per area (ko-parts/) ----
  ...commonKo,
  ...aiChatKo,
  ...assistantKo,
  ...blocksKo,
  ...calculatorKo,
  ...calendarKo,
  ...compassKo,
  ...developerKo,
  ...evenhubKo,
  ...filesKo,
  ...flappyKo,
  ...freecellKo,
  ...g2Ko,
  ...glanceboardKo,
  ...healthKo,
  ...launcherKo,
  ...microphonesKo,
  ...minesweeperKo,
  ...musicKo,
  ...nativeKo,
  ...navigateKo,
  ...nightscoutKo,
  ...onboardingKo,
  ...phoneUiKo,
  ...pinballKo,
  ...promptsKo,
  ...rayneoKo,
  ...remoteKo,
  ...roamKo,
  ...t3codeKo,
  ...teleprompterKo,
  ...terminalKo,
  ...timerKo,
  ...transcribeKo,
  ...translateKo,
  ...uiKo,
  ...utilKo,
  ...weatherKo,
};

/** Places whose wording differs from the same English source elsewhere. */
export type TrContext = "nav";

/**
 * Korean for a source whose wording depends on where it is drawn; the
 * English source is the same everywhere. Navigate's saved destination is the
 * nav app's 집, while the phone's Home tab stays 홈.
 */
const CONTEXT_TABLE: Record<TrContext, Record<string, string>> = {
  nav: { Home: "집" },
};

/** Gesture glyphs (ui/gestures.ts) spelled out in Korean hints, where words read better than the glyphs. */
const GESTURE_WORDS: Record<string, string> = {
  "\u25cf": "탭",
  "\u25cf\u25cf": "더블탭",
  "\u2014": "길게",
  "\u25cf\u2014": "탭 후 길게",
  "\u25b2\u25bc": "스크롤",
  "\u25b2": "위로",
  "\u25bc": "아래로",
};
/** gestureHints' separator between hints (ui/gestures.ts). */
const HINT_SEPARATOR = "   ";

export function uiLanguage(): UiLanguage {
  return getStringSetting(UI_LANGUAGE_KEY, DEFAULT_UI_LANGUAGE) === "en" ? "en" : "ko";
}

export function setUiLanguage(language: UiLanguage): void {
  setStringSetting(UI_LANGUAGE_KEY, language);
}

/**
 * English source to the active language. Unknown strings and English mode
 * pass through. An optional context picks wording for that place first.
 */
export function tr(source: string, options?: { context?: TrContext }): string {
  if (uiLanguage() !== "ko") return source;
  const scoped = options?.context ? CONTEXT_TABLE[options.context][source] : undefined;
  return scoped ?? TABLE[source] ?? source;
}

/**
 * tr() for a source with numbered slots: the active language's template with
 * each "{n}" replaced by values[n]. trFormat("Edit {0}", "Hermes URL") is
 * "Edit Hermes URL" in English and "Hermes URL 편집" in Korean.
 */
export function trFormat(source: string, ...values: (string | number)[]): string {
  return tr(source).replace(/\{(\d+)\}/g, (slot, index: string) => {
    const value = values[Number(index)];
    return value === undefined ? slot : String(value);
  });
}

/** Weekday syllables, Sunday first, as Date.getDay() counts. */
const KOREAN_WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** A date in Korean: "12월 4일 (금)" short (the status bar), "12월 4일 금요일" long (the Glanceboard). */
export function koreanDate(date: Date, style: "short" | "long"): string {
  const weekday = KOREAN_WEEKDAYS[date.getDay()];
  const day = `${date.getMonth() + 1}월 ${date.getDate()}일`;
  return style === "short" ? `${day} (${weekday})` : `${day} ${weekday}요일`;
}

/**
 * A gestureHints() line (e.g. "<double-click glyph> back") in the active language:
 * in Korean each glyph becomes its word and each action is translated
 * ("더블탭 뒤로   길게 시스템 메뉴"). Any other text goes through tr().
 */
export function trHints(hints: string): string {
  if (uiLanguage() !== "ko") return hints;
  return hints.split(HINT_SEPARATOR).map((hint) => {
    const space = hint.indexOf(" ");
    const glyph = space < 0 ? "" : hint.slice(0, space);
    const word = GESTURE_WORDS[glyph];
    if (!word) return tr(hint);
    return `${word} ${tr(hint.slice(space + 1))}`;
  }).join(HINT_SEPARATOR);
}
