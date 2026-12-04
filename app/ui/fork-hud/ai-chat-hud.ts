/**
 * AI Chat in the compact Korean HUD (ui/fork-hud/hud.ts): one answer at a
 * time at the top, behind a 2px bar, with the role line, its first lines
 * brightest and the rest a level down; under a rule, a fixed voice dock with
 * whether the mic is listening, which answer this is, and the wearer's own
 * words on one line. Scrolling pages through the answers (the app keeps the
 * offset; 0 is the latest).
 */
import type { GrayImage, UiFont } from "../../graphics/image";
import { truncateText, wrapText } from "../../graphics/textwrap";
import type { AssistantTranscriptEntry } from "../../assistant/session";
import { tr } from "../../i18n/ko";
import { formatClockTime } from "../clock-format";
import { resolveSpeechLanguage, SPEECH_LANGUAGES } from "../speech-language";
import { drawHudChrome, drawHudLine, drawHudRight, HUD_L1, HUD_L2, HUD_L3, HUD_RULE, HUD_SEPARATOR, forkHudEnabled, hudCount } from "./hud";

/** The answer's accent bar, and the text's inset from it. */
const ACCENT_WIDTH = 2;
const ACCENT_TEXT_X = 10;
/** Lines of the answer drawn brightest; the rest are a level down. */
const LEAD_LINES = 2;
/** Gaps: between the role line and the answer, before the answer's later lines, above and inside the dock. */
const ROLE_GAP = 4;
const CONTINUATION_GAP = 4;
const DOCK_PADDING = 8;
/** The wearer's line, inset under the dock's status. */
const UTTERANCE_INDENT = 10;

export type AiChatHudState = {
  transcript: readonly AssistantTranscriptEntry[];
  /** Answers back from the latest (0 = latest), clamped here. */
  answerOffset: number;
  /** The mic is open (recording or recognizing). */
  listening: boolean;
  /** Speech recognized so far while listening, else "". */
  draftText: string;
  /** The speech language's name in the UI language, e.g. "한국어". */
  languageName: string;
  /** Title-bar status (ui/fork-hud/hud-status.ts). */
  status: string;
};

/** The answer to show and the words that asked it, with the answer's position (1-based) and count. */
function pickAnswer(transcript: readonly AssistantTranscriptEntry[], offset: number) {
  const answers: number[] = [];
  transcript.forEach((entry, index) => { if (entry.role === "assistant" && entry.text) answers.push(index); });
  if (answers.length === 0) {
    const asked = [...transcript].reverse().find((entry) => entry.role === "user" && entry.text);
    return { answer: null, asked: asked?.text ?? "", position: 0, count: 0 };
  }
  const position = answers.length - Math.min(Math.max(0, offset), answers.length - 1);
  const answerIndex = answers[position - 1]!;
  const asked = transcript.slice(0, answerIndex).reverse().find((entry) => entry.role === "user" && entry.text);
  return { answer: transcript[answerIndex]!.text, asked: asked?.text ?? "", position, count: answers.length };
}

/** The highest answer offset there is to page back to. */
export function maxAnswerOffset(transcript: readonly AssistantTranscriptEntry[]): number {
  return Math.max(0, transcript.filter((entry) => entry.role === "assistant" && entry.text).length - 1);
}

export function paintAiChatHud(image: GrayImage, font: UiFont, state: AiChatHudState): void {
  const frame = drawHudChrome(image, font, {
    title: "AI chat",
    status: state.status,
    hints: ["swipe to scroll", "tap for menu", "hold to talk"],
  });
  const step = font.lineHeight + 2;
  const width = frame.right - frame.left;
  const { answer, asked, position, count } = pickAnswer(state.transcript, state.answerOffset);

  // The dock is placed first, from the bottom, so the answer above never moves it.
  const dockRule = frame.bottom - DOCK_PADDING - 2 * step - DOCK_PADDING;
  const dockY = dockRule + HUD_RULE + DOCK_PADDING;
  image.fillRect(frame.left, dockRule, width, HUD_RULE, HUD_L1);
  const mic = `${tr(state.listening ? "Listening" : "Waiting")} (${state.languageName})`;
  const countLeft = count > 0
    ? drawHudRight(image, font, frame.right, dockY, `${tr("Chat")} ${position}/${count}`, HUD_L1)
    : frame.right;
  drawHudLine(image, font, frame.left, dockY, truncateText(font, mic, countLeft - frame.left - 2 * ACCENT_TEXT_X),
    state.listening ? HUD_L3 : HUD_L2, state.listening ? "dot" : "ring");
  const said = state.listening && state.draftText ? state.draftText : asked;
  if (said) {
    const line = `${tr("You said")}: "${said}"`;
    image.drawText(font, frame.left + UTTERANCE_INDENT, dockY + step, truncateText(font, line, width - UTTERANCE_INDENT), HUD_L2);
  }

  // The answer: accent bar, role line, then its lines down to the dock.
  const textX = frame.left + ACCENT_WIDTH + ACCENT_TEXT_X;
  const textWidth = frame.right - textX;
  const top = frame.top + DOCK_PADDING;
  const roleLine = count > 0 ? [tr("AI answer"), hudCount("Answers", count)].join(HUD_SEPARATOR) : tr("AI answer");
  drawHudLine(image, font, textX, top, roleLine, HUD_L2, "focus", HUD_L3);
  const bodyTop = top + step + ROLE_GAP;
  const room = Math.max(1, Math.floor((dockRule - DOCK_PADDING - bodyTop - CONTINUATION_GAP) / step));
  const lines = wrapText(font, answer ?? tr("Hold to talk to your assistant."), textWidth);
  const shown = lines.slice(0, room);
  if (lines.length > room && shown.length > 0) shown[shown.length - 1] = truncateText(font, `${shown[shown.length - 1]}...`, textWidth);
  let y = bodyTop;
  shown.forEach((line, index) => {
    if (index === LEAD_LINES) y += CONTINUATION_GAP;
    image.drawText(font, textX, y, line, index < LEAD_LINES && answer ? HUD_L3 : HUD_L2);
    y += step;
  });
  image.fillRect(frame.left, top, ACCENT_WIDTH, Math.max(step, y - top), HUD_L3);
}

/** AI Chat's paint in the compact HUD: the speech language and clock in the title bar. */
export function paintAiChatScreen(
  image: GrayImage, font: UiFont, transcript: readonly AssistantTranscriptEntry[],
  answerOffset: number, listening: boolean, draftText: string,
): void {
  const languageName = tr(SPEECH_LANGUAGES[resolveSpeechLanguage()]);
  paintAiChatHud(image, font, {
    transcript, answerOffset, listening, draftText, languageName,
    status: [`${tr("Speech")} ${languageName}`, formatClockTime(new Date())].join(HUD_SEPARATOR),
  });
}

export { forkHudEnabled };
