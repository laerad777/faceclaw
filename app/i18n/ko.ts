/**
 * Korean copy for this fork, kept in one table so upstream string edits do
 * not have to be re-translated in place. A string missing from the table
 * stays English. Hangul here is limited to syllables the bundled Source Han
 * Sans SC Light face maps (KS X 1001); no conjoining jamo, and no middle
 * dot, ellipsis, em dash, or curly quotes (those glyphs are absent).
 *
 * uiLanguage "en" returns the source unchanged. The unset language is Korean.
 */
import { getStringSetting, setStringSetting } from "../native/settings-store";

export const UI_LANGUAGE_KEY = "ui.language";
export type UiLanguage = "ko" | "en";

const TABLE: Record<string, string> = {
  "Settings": "설정",
  "Display mode": "화면 모드",
  "Brightness": "밝기",
  "Auto": "자동",
  "Phone input style": "입력 방식",
  "Watch": "시계",
  "Ring": "링",
  "Apple Watch app": "애플 워치 앱",
  "Installed": "설치됨",
  "Install": "설치",
  "Battery": "배터리",
  "More settings are in the Settings app on the glasses.": "나머지 설정은 안경의 설정 앱에 있습니다.",
  "Speech language": "음성 언어",
  "Auto-detect": "자동 감지",
  "Korean": "한국어",
  "English": "영어",
  "Japanese": "일본어",
  "Chinese": "중국어",
  "Spanish": "스페인어",
  "French": "프랑스어",
  "German": "독일어",
  "Voice": "음성",
  "Apps": "앱",
  "Assistant": "비서",
  "API Keys": "API 키",
  "Phone display": "폰 화면",
  "Display": "화면",
  "Customization": "꾸미기",
  "Notifications": "알림",
  "Keyboard": "키보드",
  "Developer": "개발",
  "Privacy": "개인정보",
  "About": "정보",
  "AI Chat": "음성 비서",
  "Glanceboard": "글랜스보드",
  "Navigate": "길안내",
  "Music": "음악",
  "Terminal": "터미널",
  "EvenHub": "이븐허브",
  "Timers": "타이머",
  "Calculator": "계산기",
  "Files": "파일",
  "Calendar": "달력",
  "Weather": "날씨",
  "Compass": "나침반",
  "Translate": "통역",
  "Transcribe": "받아쓰기",
  "Close window": "창 닫기",
  "Focus app switcher": "앱 전환으로",
  "Voice input": "음성 입력",
  "Debug": "디버그",
  "Send": "보내기",
  "Send to Assistant": "비서로 보내기",
  "Type Into App": "앱에 입력",
  "Pair glasses": "안경 연결",
  "Permissions": "권한",
  "Conversations": "대화",
  "Take screenshot": "화면 캡처",
  "Record screen": "화면 녹화",
  "Glasses": "안경",
  "Watch remote control": "시계 리모컨",
  "Language cloud transcription expects (ElevenLabs, OpenAI Whisper, Soniox, and a Whisper server). Korean when unset. Auto-detect can miss short speech. On-device engines do not use this: Moonshine and on-device Whisper are English-only, and Apple's recognizer uses the iPhone's speech language.":
    "클라우드 음성 인식 언어입니다. 비우면 한국어입니다. 자동 감지는 짧은 말을 놓칠 수 있습니다. 기기 안 엔진은 이 설정을 쓰지 않습니다.",
  "Show this app in the launcher, sidebar and watch remote. Off also stops its background work until you turn it back on.":
    "이 앱을 런처와 사이드바, 시계 리모컨에 보입니다. 끄면 다시 켤 때까지 배경 작업도 멈춥니다.",
  "Which device the touchpad on the phone's main screen imitates. Ring (the default): vertical swipes scroll; tap, double-tap and hold are the ring's click, double-click and long-press. Watch: swipes navigate, tap selects, double-tap or two fingers goes back, a hold opens the menu.":
    "폰 화면 터치패드가 흉내 낼 기기입니다. 링이 기본입니다. 위아래는 스크롤, 탭은 클릭, 두 번 탭은 더블클릭, 길게 누르기는 길게 누르기입니다. 시계는 밀기로 이동하고 탭으로 고릅니다.",
};

let languageReader: () => UiLanguage = () => "ko";

/** Point the table at the settings store once the app is up. Tests leave the Korean default. */
export function bindUiLanguage(reader: () => UiLanguage): void {
  languageReader = reader;
}

export function uiLanguage(): UiLanguage {
  return languageReader() === "en" ? "en" : "ko";
}

export function setUiLanguage(language: UiLanguage): void {
  setStringSetting(UI_LANGUAGE_KEY, language);
}

/** English source to the active language. Unknown strings and English mode pass through. */
export function tr(source: string): string {
  if (uiLanguage() !== "ko") return source;
  return TABLE[source] ?? source;
}

/** Titles and labels that may carry a trailing marker such as " *". */
export function trLabel(source: string): string {
  const mark = source.endsWith(" *") ? " *" : "";
  const core = mark ? source.slice(0, -2) : source;
  return tr(core) + mark;
}
