/**
 * The fork's own settings rows, as ConfigSettingEnums so the glasses Settings
 * app lists them with enumSettingMenuItem like every other setting: the UI
 * language (app/i18n/ko.ts) and the speech language for cloud transcription
 * (ui/speech-language.ts). Both read and write the same keys those modules
 * read directly. Kept out of analytics' fixed-choice report.
 */
import { ConfigSettingEnum } from "../dashboard-settings";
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
