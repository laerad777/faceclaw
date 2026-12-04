/**
 * Spoken language told to cloud speech-to-text (ElevenLabs, OpenAI Whisper,
 * Soniox, a Whisper server) when a window has not chosen its own. ISO 639-1.
 * Unset reads as Korean. On-device engines ignore it: Moonshine and Whisper
 * base.en are English-only, and Apple's recognizer uses the iPhone's speech
 * language. Codes overlap app/apps/translate/translate-settings.ts.
 *
 * Read straight from the settings store so the phone hosts' controllers (and
 * a host test) can use it without the dashboard settings module; the Settings
 * row for it is ui/dashboard/fork-settings.ts.
 */
import { getStringSetting } from "../native/settings-store";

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

export const DEFAULT_SPEECH_LANGUAGE: SpeechLanguage = "ko";

export const SPEECH_LANGUAGE_CODES = Object.keys(SPEECH_LANGUAGES) as SpeechLanguage[];

/** ISO 639-1 code for cloud transcription, or "" to let the provider detect one. Unknown stored values read as Korean. */
export function resolveSpeechLanguage(): SpeechLanguage {
  const stored = getStringSetting(SPEECH_LANGUAGE_KEY, DEFAULT_SPEECH_LANGUAGE);
  return (SPEECH_LANGUAGE_CODES as readonly string[]).includes(stored) ? stored as SpeechLanguage : DEFAULT_SPEECH_LANGUAGE;
}
