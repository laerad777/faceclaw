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
 * The language is the "ui.language" setting: "ko" (also when unset) or
 * "en", which returns every source unchanged. It is read through the
 * settings store on each call, so a change applies on the next paint in
 * every isolate (app workers included).
 */
import { getStringSetting, setStringSetting } from "../native/settings-store";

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

  // ---- iPhone design A (phone-ui/fork-shell/) ----
  "Home": "홈",
  "Controls": "조작",
  "Launcher": "런처",
  "On the glasses now": "지금 안경에 표시 중",
  "Speak": "말하기",
  "Type text": "글자 입력",
  "Quick menu": "빠른 메뉴",
  "Differs by app": "앱마다 다른 것",
  "Swipe": "밀기",
  "Short press": "짧게",
  "Double press": "두 번",
  "Long press": "길게",
  "My agent": "내 에이전트",
  "Connection": "연결",
  "Status": "상태",
  "Address": "주소",
  "Port": "포트",
  "Token": "토큰",
  "Entered": "입력됨",
  "Not connected": "연결 안 됨",
  "Sending": "보내기",
  "Send without confirming": "확인 없이 보내기",
  "Tell me first": "먼저 알려주기",
  "Screen off time": "꺼짐 시간",
  "Mic sensitivity": "마이크 감도",
  "New notifications": "새 알림",
  "Save": "저장",
  "About this app": "앱 정보",
  "5 seconds": "5초",
  "15 seconds": "15초",
  "30 seconds": "30초",
  "1 minute": "1분",
  "3 minutes": "3분",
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

/** English source to the active language. Unknown strings and English mode pass through. */
export function tr(source: string): string {
  if (uiLanguage() !== "ko") return source;
  return TABLE[source] ?? source;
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
