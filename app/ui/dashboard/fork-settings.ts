/**
 * The fork's own settings rows, as ConfigSettingEnums so the glasses Settings
 * app lists them with enumSettingMenuItem like every other setting: the UI
 * language (app/i18n/ko.ts), the speech language for cloud transcription
 * (ui/speech-language.ts), the listening sensitivity (ui/listen-sensitivity.ts),
 * the compact HUD (ui/fork-hud/hud.ts) and the Korean font
 * (graphics/hangul-ttf.ts). Each reads and writes the key its
 * module reads directly. Kept out of analytics' fixed-choice report.
 */
import { ConfigSettingBoolean, ConfigSettingEnum } from "../dashboard-settings";
import { FORK_HUD_KEY } from "../fork-hud/hud";
import { KOREAN_TTF_DEFAULT, KOREAN_TTF_KEY } from "../../graphics/hangul-ttf";
import { formatListenSensitivity, LISTEN_SENSITIVITY_KEY } from "../listen-sensitivity";
import { DEFAULT_UI_LANGUAGE, UI_LANGUAGE_KEY, UI_LANGUAGE_NAMES, type UiLanguage } from "../../i18n/ko";
import {
  DEFAULT_SPEECH_LANGUAGE,
  SPEECH_LANGUAGE_CODES,
  SPEECH_LANGUAGE_KEY,
  SPEECH_LANGUAGES,
  type SpeechLanguage,
} from "../speech-language";

export const uiLanguageSetting = new ConfigSettingEnum<UiLanguage>({
  id: "ui-language",
  label: "Display language",
  storageKey: UI_LANGUAGE_KEY,
  defaultValue: DEFAULT_UI_LANGUAGE,
  values: ["ko", "en"],
  // Each language named in itself.
  formatValue: (value) => UI_LANGUAGE_NAMES[value],
  description: "The language of the glasses menus and the phone app. English shows the original text.",
  reportInAnalytics: false,
});

export const speechLanguageSetting = new ConfigSettingEnum<SpeechLanguage>({
  id: "speech-language",
  label: "Speech language",
  storageKey: SPEECH_LANGUAGE_KEY,
  defaultValue: DEFAULT_SPEECH_LANGUAGE,
  values: SPEECH_LANGUAGE_CODES,
  formatValue: (value) => SPEECH_LANGUAGES[value],
  description:
    "Language cloud transcription expects (ElevenLabs, OpenAI Whisper, Soniox, and a Whisper server). Korean when unset. Auto-detect can miss short speech. On-device engines do not use this: Moonshine and on-device Whisper are English-only, and Apple's recognizer uses the iPhone's speech language.",
  reportInAnalytics: false,
});

export const listenSensitivitySetting = new ConfigSettingEnum<"-2" | "-1" | "0" | "1" | "2">({
  id: "listen-sensitivity",
  label: "Listening sensitivity",
  storageKey: LISTEN_SENSITIVITY_KEY,
  defaultValue: "0",
  values: ["-2", "-1", "0", "1", "2"],
  formatValue: (value) => formatListenSensitivity(Number(value)),
  description: "How readily voice input hears you start speaking. Higher catches quieter speech; lower ignores more background noise.",
  reportInAnalytics: false,
});

export const compactHudSetting = new ConfigSettingBoolean({
  id: "compact-hud",
  label: "Compact HUD",
  storageKey: FORK_HUD_KEY,
  defaultValue: true,
  description: "One-glance layouts for the launcher, AI Chat, Notifications, Glanceboard and Navigate, with an R1 quick menu on a double-tap in the launcher. Off restores the original screens.",
  reportInAnalytics: false,
});

export const koreanFontSetting = new ConfigSettingBoolean({
  id: "korean-font",
  label: "Korean font",
  storageKey: KOREAN_TTF_KEY,
  defaultValue: KOREAN_TTF_DEFAULT,
  description: "Draws Korean in Noto Sans KR at any size, bold in bold faces. Off uses the glasses font: light only, at most 20 px. Applies after Faceclaw restarts.",
  reportInAnalytics: false,
});
