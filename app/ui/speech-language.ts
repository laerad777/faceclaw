/**
 * Spoken language told to cloud speech-to-text (ElevenLabs, OpenAI Whisper,
 * Soniox, a Whisper server) when a window has not chosen its own. ISO 639-1.
 * Unset reads as Korean. On-device engines ignore it: Moonshine and Whisper
 * base.en are English-only, and Apple's recognizer uses the iPhone's speech
 * language. Codes overlap app/apps/translate/translate-settings.ts.
 */
import { ConfigSettingEnum } from "./dashboard-settings";

export const SPEECH_LANGUAGES = {
  "": "Auto-detect",
  ko: "Korean",
  en: "English",
  ja: "Japanese",
  zh: "Chinese",
  es: "Spanish",
  fr: "French",
  de: "German",
} as const;

export type SpeechLanguage = keyof typeof SPEECH_LANGUAGES;

export const speechLanguageSetting = new ConfigSettingEnum<SpeechLanguage>({
  id: "speech-language",
  label: "Speech language",
  storageKey: "voice.speechLanguage",
  defaultValue: "ko",
  values: Object.keys(SPEECH_LANGUAGES) as SpeechLanguage[],
  formatValue: (value) => SPEECH_LANGUAGES[value],
  description:
    "Language cloud transcription expects (ElevenLabs, OpenAI Whisper, Soniox, and a Whisper server). Korean when unset. Auto-detect can miss short speech. On-device engines do not use this: Moonshine and on-device Whisper are English-only, and Apple's recognizer uses the iPhone's speech language.",
});

/** ISO 639-1 code for cloud transcription, or "" to let the provider detect one. */
export function resolveSpeechLanguage(): SpeechLanguage {
  return speechLanguageSetting.get();
}
