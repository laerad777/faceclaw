/**
 * Spoken language told to cloud speech-to-text (ElevenLabs, OpenAI Whisper,
 * Soniox, a Whisper server) when a window has not chosen its own. ISO 639-1.
 * Unset reads as Korean. On-device engines ignore it: Moonshine and Whisper
 * base.en are English-only, and Apple's recognizer uses the iPhone's speech
 * language. Codes overlap app/apps/translate/translate-settings.ts.
 *
 * Read straight from the settings store so a host test can load this file
 * without the dashboard settings module.
 */
import { getStringSetting, setStringSetting } from "../native/settings-store";

export const SPEECH_LANGUAGE_KEY = "voice.speechLanguage";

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

const CODES = Object.keys(SPEECH_LANGUAGES) as SpeechLanguage[];

export const speechLanguageSetting = {
  id: "speech-language",
  label: "Speech language",
  storageKey: SPEECH_LANGUAGE_KEY,
  defaultValue: "ko" as SpeechLanguage,
  get values(): readonly SpeechLanguage[] { return CODES; },
  displayValue(value?: SpeechLanguage): string {
    return SPEECH_LANGUAGES[value ?? this.get()];
  },
  get(): SpeechLanguage {
    const stored = getStringSetting(SPEECH_LANGUAGE_KEY, "ko");
    return (CODES as readonly string[]).includes(stored) ? stored as SpeechLanguage : "ko";
  },
  set(value: SpeechLanguage): SpeechLanguage {
    const stored = (CODES as readonly string[]).includes(value) ? value : "ko";
    setStringSetting(SPEECH_LANGUAGE_KEY, stored);
    return stored;
  },
  isDisabled(): boolean { return false; },
  description:
    "Language cloud transcription expects (ElevenLabs, OpenAI Whisper, Soniox, and a Whisper server). Korean when unset. Auto-detect can miss short speech. On-device engines do not use this: Moonshine and on-device Whisper are English-only, and Apple's recognizer uses the iPhone's speech language.",
};

/** ISO 639-1 code for cloud transcription, or "" to let the provider detect one. */
export function resolveSpeechLanguage(): SpeechLanguage {
  return speechLanguageSetting.get();
}
