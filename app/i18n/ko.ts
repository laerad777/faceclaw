/**
 * Korean copy for this fork, kept in one table so upstream string edits do
 * not have to be re-translated in place: call sites keep their English
 * source and pass it through tr() where it is drawn. A string missing from
 * the table stays English.
 *
 * Hangul here is limited to the KS X 1001 syllables the bundled Source Han
 * Sans SC Light face maps (graphics/hangul-glyphs.ts draws every Hangul code
 * point from it): no conjoining or compatibility jamo, and no middle dot,
 * ellipsis, em dash or curly quotes. tests/fork-tuning.test.cjs checks this.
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
  "Glanceboard": "한눈보드",
  "Navigate": "내비",
  "Music": "음악",
  "Terminal": "터미널",
  "Settings": "설정",
  "Timers": "타이머",
  "Calculator": "계산기",
  "Files": "파일",
  "Calendar": "달력",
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
  "Focus app switcher": "앱 전환으로",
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
  "stop": "정지",
  "Back": "뒤로",
  "Cancel": "취소",
  "Close": "닫기",
  "Done": "완료",
  "Yes": "예",
  "No": "아니요",
  "OK": "확인",
  "Send": "보내기",
  "Send to Assistant": "비서로 보내기",
  "Type Into App": "앱에 입력",
  "Discard": "버리기",
  "Assistant": "AI 비서",
  "(no tools registered)": "(등록된 도구 없음)",

  // ---- Settings sections ----
  "Display": "화면",
  "Voice": "소리/음성",
  "Input & language": "입력/언어",
  "Advanced": "고급",
  "Show advanced settings": "고급 설정 보기",
  "Customization": "꾸미기",
  "API Keys": "API 키",
  "Phone display": "폰 화면",
  "Watch": "시계",
  "Keyboard": "키보드",
  "Privacy": "개인정보",
  "About": "정보",
  "Quit": "종료",

  // ---- Settings rows ----
  "Display language": "표시 언어",
  "Display mode": "화면 모드",
  "Auto minimum": "자동 최소",
  "Auto maximum": "자동 최대",
  "Auto light curve": "자동 밝기 곡선",
  "Screen timeout": "화면 꺼짐",
  "Enable lock screen": "잠금 화면",
  "Wake into last app": "마지막 앱으로 깨우기",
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
  "Speech language": "음성 언어",
  "Wakeword Action (\"Hey Even\")": "호출어 동작",
  "Transcription Provider": "음성 인식 엔진",
  "Whisper server URL": "Whisper 서버 URL",
  "Whisper server model": "Whisper 서버 모델",
  "Whisper language": "Whisper 언어",
  "Whisper server key": "Whisper 서버 키",
  "Save Recording": "녹음 저장",
  "Assistant backend": "비서 백엔드",
  "Assistant model": "비서 모델",
  "On-phone model": "폰 내장 모델",
  "Send to assistant without confirming": "확인 없이 비서로 보내기",
  "Allow proactive agent actions": "에이전트 선제 동작 허용",
  "Bridge host": "브리지 호스트",
  "Bridge port": "브리지 포트",
  "Bridge token": "브리지 토큰",
  "Rotation": "회전",
  "Preview color": "미리보기 색",
  "Preview scaling": "미리보기 배율",
  "Touch mirror": "미러 터치",
  "Phone input style": "입력 방식",
  "Watch remote control": "시계 리모컨",
  "Watch can unlock glasses": "시계로 안경 잠금 해제",
  "Clockwise crown = next": "크라운 시계 방향 = 다음",
  "Vibrate on input": "입력 시 진동",
  "Sound effects": "효과음",
  "Mirror assistant to watch": "비서 응답을 시계에 표시",
  "Ring connection": "링 연결",
  "Firmware debug flags": "펌웨어 디버그 표시",
  "Suspend EvenHub when screen off": "화면 꺼지면 EvenHub 중지",
  "Use microphone control": "마이크 제어 사용",
  "Show BLE bandwidth usage": "BLE 대역폭 표시",
  "Faceclaw statistics": "Faceclaw 통계",
  "Privacy policy": "개인정보 처리방침",
  "License": "라이선스",
  "Acknowledgements": "감사의 글",
  "Disconnect from glasses": "안경 연결 끊기",
  "Disconnect": "연결 끊기",
  "Bluetooth keyboard": "블루투스 키보드",
  "Keybindings": "단축키",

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
  "Bottom": "아래",
  "Top": "위",
  "Popup": "팝업",
  "Tall": "세로 확장",
  "Full Screen": "전체 화면",
  "Band \u00b7 Top": "띠 위",
  "Band \u00b7 High": "띠 높게",
  "Band \u00b7 Middle": "띠 가운데",
  "Band \u00b7 Low": "띠 낮게",
  "Band \u00b7 Bottom": "띠 아래",
  "With app switcher": "앱 전환과 함께",
  "In app switcher": "앱 전환 안에",
  "All around": "전체",
  "Status line": "상태 줄",
  "None": "없음",
  "Icon": "아이콘",
  "Percentage": "퍼센트",
  "Stacked": "겹쳐 보기",
  "Stacked percentage": "겹친 퍼센트",
  "Dense": "촘촘하게",
  "24-hour": "24시간",
  "12-hour": "12시간",
  "Celsius": "섭씨",
  "Fahrenheit": "화씨",
  "Kilometers": "킬로미터",
  "Miles": "마일",
  "Ring": "링",
  "Auto-Rotate": "자동 회전",
  "Always Portrait": "항상 세로",
  "Always Landscape": "항상 가로",
  "White": "흰색",
  "Green": "초록",
  "Scaled": "확대",
  "Raw": "원본",
  "Minimal": "최소",
  "Full": "전체",
  "Voice Input": "음성 입력",
  "Turn Screen On": "화면 켜기",
  "Ignore": "무시",
  "On-phone": "폰 내장",
  "My own agent (bridge)": "내 에이전트 (브리지)",
  "Only via glasses": "안경을 통해서만",
  "Via glasses + health sync": "안경 + 건강 동기화",
  "Direct to phone": "폰에 직접",
  "Auto-detect": "자동 감지",
  "Korean": "한국어",
  "Japanese": "일본어",
  "Chinese": "중국어",
  "Spanish": "스페인어",
  "French": "프랑스어",
  "German": "독일어",
  "(not set)": "(미설정)",
  "(none)": "(없음)",

  // ---- Settings descriptions (primary sections) ----
  "The language of the glasses menus and the phone app. English shows the original text.":
    "안경 메뉴와 폰 앱의 언어입니다. English는 원문을 보여 줍니다.",
  "Auto uses Faceclaw's ambient-light curve; numbers set a fixed level. 2 is the dimmest level.":
    "자동은 주변 밝기에 맞춥니다. 숫자는 고정 밝기이며 2가 가장 어둡습니다.",
  "Lowest brightness Auto will select. Screen fades can still reach 2.":
    "자동이 고르는 가장 낮은 밝기입니다.",
  "Highest brightness Auto will select. A value below the minimum uses the minimum.":
    "자동이 고르는 가장 높은 밝기입니다.",
  "How long the display stays on after the last input before turning itself off. \"Never\" keeps it on until turned off manually.":
    "마지막 입력 뒤 화면이 켜져 있는 시간입니다. 안 함은 직접 끌 때까지 켜 둡니다.",
  "Lock the glasses after they are taken off while the phone is locked. Unlocking the phone unlocks the glasses.":
    "폰이 잠긴 채 안경을 벗으면 안경도 잠급니다. 폰을 열면 함께 풀립니다.",
  "Waking the display with a double tap returns to the app you were using. Off: wake into the app switcher.":
    "두 번 탭해 깨우면 쓰던 앱으로 돌아갑니다. 끄면 앱 전환에서 시작합니다.",
  "Pop up new phone notifications on the glasses. A timed popup closes once left untouched that long; the notification stays on the phone and in the status bar.":
    "새 폰 알림을 안경에 띄웁니다. 시간이 지나면 팝업은 닫히고 알림은 폰과 상태 표시줄에 남습니다.",
  "What saying \"Hey Even\" does: start voice input, just turn the screen on, or nothing.":
    "호출어를 말하면 음성 입력을 시작하거나 화면만 켜거나 아무것도 하지 않습니다.",
  "Language cloud transcription expects (ElevenLabs, OpenAI Whisper, Soniox, and a Whisper server). Korean when unset. Auto-detect can miss short speech. On-device engines do not use this: Moonshine and on-device Whisper are English-only, and Apple's recognizer uses the iPhone's speech language.":
    "클라우드 음성 인식 언어입니다. 비우면 한국어입니다. 자동 감지는 짧은 말을 놓칠 수 있습니다. 기기 안 엔진은 이 설정을 쓰지 않습니다.",
  "Show this app in the launcher, sidebar and watch remote. Off also stops its background work until you turn it back on.":
    "이 앱을 런처와 사이드바, 시계 리모컨에 보입니다. 끄면 다시 켤 때까지 배경 작업도 멈춥니다.",
  "Which device the touchpad on the phone's main screen imitates. Ring (the default): vertical swipes scroll; tap, double-tap and hold are the ring's click, double-click and long-press. Watch: swipes navigate, tap selects, double-tap or two fingers goes back, a hold opens the menu.":
    "폰 화면 터치패드가 흉내 낼 기기입니다. 링이 기본입니다. 위아래는 스크롤, 탭은 클릭, 두 번 탭은 더블클릭, 길게 누르기는 길게 누르기입니다. 시계는 밀기로 이동하고 탭으로 고릅니다.",
  "Who answers assistant queries: an LLM called from the phone (a cloud API with your key, or the downloaded on-phone model), or your own long-running agent (e.g. OpenClaw) reached through the faceclaw-agent-bridge plugin.":
    "비서 질문에 답할 곳입니다. 폰에서 부르는 LLM 또는 브리지로 연결한 내 에이전트입니다.",
  "Show the advanced sections: customization, API keys, phone display, watch, keyboard, developer, privacy and about.":
    "꾸미기, API 키, 폰 화면, 시계, 키보드, 개발자, 개인정보, 정보 항목을 보입니다.",
  "Close the Bluetooth connection to the glasses and return them to standby.":
    "안경과의 블루투스 연결을 끊고 대기 상태로 돌립니다.",

  // ---- Phone app ----
  "Pair glasses": "안경 연결",
  "Pair Glasses": "안경 연결",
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
  "Open phone settings": "폰 설정 열기",
  "Allow unrestricted background usage": "백그라운드 사용 제한 해제",
  "Android will slow Faceclaw to a crawl when the phone screen is off unless it is exempt from battery optimization.":
    "배터리 최적화에서 빼지 않으면 폰 화면이 꺼졌을 때 Faceclaw가 매우 느려집니다.",
  "Prepare G2 fonts": "G2 글꼴 준비",
  "Submit": "보내기",
  "Connect": "연결",
  "Disconnecting...": "연결 끊는 중",
  "Connected": "연결됨",
  "Charging": "충전 중",
  "Disconnecting": "끊는 중",
  "Reconnecting": "다시 연결 중",
  "Connecting": "연결 중",
  "Failed": "실패",
  "Preview": "미리보기",
  "Disconnected": "연결 안 됨",
  "Connection status": "연결 상태",
  "Installed": "설치됨",
  "Install": "설치",
  "Battery": "배터리",
  "Apple Watch app": "애플 워치 앱",
  "Language": "언어",
  "Apps on the glasses": "안경에 보일 앱",
  "Optional": "선택",
  "Glasses": "안경",
  "Ring (optional)": "링 (선택)",
  "Selected": "선택됨",
  "Enter addresses manually": "주소 직접 입력",
  "Your Devices": "내 기기",
  "Which devices do you have?": "어떤 기기를 쓰시나요?",
  "Accessories": "액세서리",
  "Even R1 ring": "Even R1 링",
  "Install on Apple Watch": "애플 워치에 설치",
  "Next": "다음",
  "Configure Devices": "기기 설정",
  "Configure the MAC addresses for the G2 headset arms and optional R1 ring. This page does not test a connection.":
    "G2 안경 양쪽과 R1 링의 MAC 주소를 정합니다. 이 화면은 연결을 시험하지 않습니다.",
  "Right arm MAC": "오른쪽 MAC",
  "Left arm MAC": "왼쪽 MAC",
  "R1 ring MAC (optional)": "R1 링 MAC (선택)",
  "Load paired devices": "페어링된 기기 불러오기",
  "Scan for glasses": "안경 찾기",
  "Privacy Policy": "개인정보 처리방침",
  "License (GPLv3)": "라이선스 (GPLv3)",
  "Ask about conversations": "대화에 대해 묻기",
  "Ask AI": "AI에게 묻기",
  "Speakers": "화자",
  "Delete conversation": "대화 삭제",
  "Keyboard input": "키보드 입력",
  "Shown on the glasses only. Tap to type.": "안경에만 보입니다. 탭해서 입력하세요.",
  "Type a message": "메시지 입력",
  "Skip": "건너뛰기",
  "Continue": "계속",
  "Disconnect Other Apps": "다른 앱 연결 끊기",
  "Agree": "동의",
  "Before You Continue": "시작하기 전에",
  "Custom Firmware Required": "커스텀 펌웨어 필요",
  "Flash Firmware": "펌웨어 설치",
  "Like the watch remote: swipes navigate, tap selects, double-tap or two fingers goes back, a hold opens the menu.":
    "시계 리모컨처럼 밀어서 이동, 탭으로 선택, 두 번 탭이나 두 손가락으로 뒤로, 길게 눌러 메뉴를 엽니다.",
  "Like the R1's touch strip: vertical swipes scroll; tap, double-tap and hold are click, double-click and long-press.":
    "R1 링처럼 위아래로 밀어 스크롤하고 탭, 두 번 탭, 길게 누르기가 클릭, 더블클릭, 길게 누르기입니다.",
  "More settings are in the Settings app on the glasses: double-tap the ring in the launcher for the quick menu and pick Open all settings, or hold the ring for the system menu and pick Settings. Hidden apps are switched back on in Settings > Apps.":
    "나머지 설정은 안경의 설정 앱에 있습니다. 런처에서 링을 두 번 탭해 빠른 메뉴의 전체 설정 열기를 고르거나, 링을 길게 눌러 시스템 메뉴에서 설정을 고르세요. 숨긴 앱은 설정의 앱 항목에서 다시 켤 수 있습니다.",
  "Configure devices": "기기 설정",
  "Connection details": "연결 정보",
  // ---- Compact HUD (ui/fork-hud/) ----
  "double-tap back": "더블탭 뒤로",
  "Launcher | 7 core apps": "런처 | 핵심 7개",
  "swipe to move": "스와이프 이동",
  "tap to open": "탭 열기",
  "hold to talk": "길게 말하기",
  "Description": "설명",
  "Shown": "노출",
  "Hidden": "숨김",
  "Ask by voice; the answer shows on the glasses": "음성으로 묻고 안경에서 답을 봅니다",
  "Your phone's notifications at a glance": "폰 알림을 한눈에 봅니다",
  "Time, next event and batteries": "시각, 다음 일정, 배터리를 봅니다",
  "Turn-by-turn directions, one glance at a time": "다음 회전을 한눈에 안내합니다",
  "Control what the phone is playing": "폰에서 재생 중인 음악을 제어합니다",
  "Your terminal sessions": "터미널 세션을 봅니다",
  "Open Even Hub apps": "Even Hub 앱을 엽니다",
  "R1 quick menu": "R1 빠른 메뉴",
  "swipe to choose": "스와이프 선택",
  "tap to change": "탭 변경",
  "Switch language": "언어 전환",
  "Listening sensitivity": "듣기 감도",
  "Screen brightness": "화면 밝기",
  "Open all settings": "전체 설정 열기",
  "AI chat": "AI 대화",
  "swipe to scroll": "스와이프 스크롤",
  "tap for menu": "탭 메뉴",
  "Speech": "음성",
  "Listening": "듣는 중",
  "Waiting": "대기 중",
  "Chat": "대화",
  "You said": "내 발화",
  "AI answer": "AI 답변",
  "Answers": "응답",
  "Hold to talk to your assistant.": "길게 눌러 비서에게 말하세요.",
  "Notification summary": "알림 요약",
  "swipe to select": "스와이프 선택",
  "tap for details": "탭 상세",
  "All": "전체",
  "Auto-open off": "자동진입 꺼짐",
  "New notifications": "새 알림",
  "swipe to switch widgets": "스와이프 위젯 전환",
  "Temperature": "기온",
  "Next event": "다음 일정",
  "No upcoming events": "예정된 일정 없음",
  "Glasses battery": "안경 배터리",
  "Ring battery": "링 배터리",
  "tap for the map": "탭 지도",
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
  "Remaining": "남은거리",
  "Next turn": "다음 안내",
  "Compact HUD": "간결 HUD",
  "One-glance layouts for the launcher, AI Chat, Notifications, Glanceboard and Navigate, with an R1 quick menu on a double-tap in the launcher. Off restores the original screens.":
    "런처, AI 대화, 알림, 한눈보드, 내비를 한눈에 보는 화면으로 바꾸고 런처에서 링을 두 번 탭하면 빠른 메뉴를 엽니다. 끄면 원래 화면으로 돌아갑니다.",
  "Korean font": "한글 글꼴",
  "Draws Korean in Noto Sans KR at any size, bold in bold faces. Off uses the glasses font: light only, at most 20 px. Applies after Faceclaw restarts.":
    "한글을 Noto Sans KR로 크기 제한 없이 그리고, 굵은 글꼴에서는 굵게 그립니다. 끄면 안경 글꼴(가는 굵기, 최대 20px)을 씁니다. 앱을 다시 시작하면 적용됩니다.",
  "How readily voice input hears you start speaking. Higher catches quieter speech; lower ignores more background noise.":
    "음성 입력이 말을 시작한 것을 알아듣는 정도입니다. 높이면 작은 목소리도 듣고, 낮추면 주변 소음을 더 무시합니다.",

  // ---- iPhone design A (phone-ui/fork-shell/) ----
  "Home": "홈",
  "Ring controls": "링 조작",
  "Assist": "비서",
  "Launcher": "런처",
  "On the glasses now": "지금 안경에 표시 중",
  "Speak": "말하기",
  "Type text": "글자 입력",
  "Move": "이동",
  "Open": "열기",
  "Menu": "메뉴",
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
  "Save": "저장",
  "Phone": "폰",
  "About this app": "앱 정보",
  "Normal": "보통",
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
