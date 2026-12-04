/**
 * AI Chat in the compact Korean HUD (ui/fork-hud/hud.ts): the wearer's
 * question, then the answer in two lead lines (the first bold), and under a
 * rule the mic: lit with an input-level mark and the words heard so far while
 * listening, dim otherwise. Scrolling pages through the answers (the app
 * keeps the offset; 0 is the latest).
 */
import type { GrayImage } from "../../graphics/image";
import { wrapText } from "../../graphics/textwrap";
import type { AssistantTranscriptEntry } from "../../assistant/session";
import { tr } from "../../i18n/ko";
import { HUD_SIZE_BODY, HUD_SIZE_LEAD, hudFont } from "./hud-fonts";
import { drawHudIcon, HUD_ROW_ICON_INK_PX, hudIconSizeForInk } from "./hud-icons";
import { drawHudChrome, HUD_HI, HUD_LO, HUD_MID, HUD_RULE, HUD_X0, hudFit, hudRight, hudText, type HudStatus } from "./hud";
import { forkHudEnabled } from "./hud-mode";
import { hudStatus } from "./hud-status";

/** Baselines: the question, the answer's two lines. */
const QUESTION_BASELINE = 70;
const ANSWER_BASELINES = [114, 144] as const;
/** The dock: its rule's row, the mic (the ring menu's row size, its centre row), the level mark and the heard words' baseline and x. */
const DOCK_RULE_Y = 184;
const MIC_SIZE = hudIconSizeForInk("mic", HUD_ROW_ICON_INK_PX);
const MIC_CENTER_Y = 213;
const DOCK_BASELINE = 220;
const HEARD_X = 82;
/**
 * The listening mark: bars BAR_WIDTH wide every BAR_PITCH from LEVEL_X,
 * centred on LEVEL_CENTER_Y. It marks that the mic is open; no level is
 * measured, so the heights are fixed.
 */
const LEVEL_X = 46;
const BAR_PITCH = 5;
const BAR_WIDTH = 2;
const LEVEL_CENTER_Y = 213;
const LEVEL_BAR_HEIGHTS = [4, 10, 14, 8, 12, 6] as const;

export type AiChatHudState = {
  transcript: readonly AssistantTranscriptEntry[];
  /** Answers back from the latest (0 = latest), clamped here. */
  answerOffset: number;
  /** The mic is open (recording or recognizing). */
  listening: boolean;
  /** Speech recognized so far while listening, else "". */
  draftText: string;
  status: HudStatus;
};

/** The answer to show and the words that asked it. */
function pickAnswer(transcript: readonly AssistantTranscriptEntry[], offset: number) {
  const answers: number[] = [];
  transcript.forEach((entry, index) => { if (entry.role === "assistant" && entry.text) answers.push(index); });
  const lastAsked = (end: number) => transcript.slice(0, end).reverse().find((entry) => entry.role === "user" && entry.text)?.text ?? "";
  if (answers.length === 0) return { answer: null, asked: lastAsked(transcript.length) };
  const answerIndex = answers[answers.length - 1 - Math.min(Math.max(0, offset), answers.length - 1)]!;
  return { answer: transcript[answerIndex]!.text, asked: lastAsked(answerIndex) };
}

/** The highest answer offset there is to page back to. */
export function maxAnswerOffset(transcript: readonly AssistantTranscriptEntry[]): number {
  return Math.max(0, transcript.filter((entry) => entry.role === "assistant" && entry.text).length - 1);
}

/** The answer's two lines: the first wrapped in the bold face, the rest in the regular one, cut with "..." if longer. */
function answerLines(answer: string, width: number): [string, string] {
  const first = wrapText(hudFont(HUD_SIZE_LEAD, true), answer, width)[0] ?? "";
  const rest = answer.slice(first.length).trim();
  const lines = wrapText(hudFont(HUD_SIZE_LEAD), rest, width);
  const second = lines.length > 1 ? hudFit(`${lines[0]}...`, HUD_SIZE_LEAD, width) : lines[0] ?? "";
  return [first, second];
}

export function paintAiChatHud(image: GrayImage, state: AiChatHudState): void {
  drawHudChrome(image, { title: "AI chat", status: state.status, hints: [["hold", "Talk"], ["double", "Back"]] });
  const right = hudRight(image);
  const width = right - HUD_X0;
  const { answer, asked } = pickAnswer(state.transcript, state.answerOffset);
  if (asked) hudText(image, HUD_X0, QUESTION_BASELINE, hudFit(asked, HUD_SIZE_BODY, width), HUD_SIZE_BODY, HUD_MID);
  if (answer) {
    const [first, second] = answerLines(answer, width);
    hudText(image, HUD_X0, ANSWER_BASELINES[0], first, HUD_SIZE_LEAD, HUD_HI, true);
    hudText(image, HUD_X0, ANSWER_BASELINES[1], second, HUD_SIZE_LEAD, HUD_HI);
  } else {
    hudText(image, HUD_X0, ANSWER_BASELINES[0], hudFit(tr("Hold to talk to your assistant."), HUD_SIZE_LEAD, width), HUD_SIZE_LEAD, HUD_MID);
  }

  image.fillRect(HUD_X0, DOCK_RULE_Y, width, HUD_RULE, HUD_LO);
  drawHudIcon(image, "mic", HUD_X0, MIC_CENTER_Y - Math.round(MIC_SIZE / 2), MIC_SIZE, state.listening ? HUD_HI : HUD_LO);
  if (!state.listening) return;
  LEVEL_BAR_HEIGHTS.forEach((height, index) => {
    image.fillRect(LEVEL_X + index * BAR_PITCH, LEVEL_CENTER_Y - Math.floor(height / 2), BAR_WIDTH, height, HUD_MID);
  });
  if (state.draftText) hudText(image, HEARD_X, DOCK_BASELINE, hudFit(state.draftText, HUD_SIZE_BODY, right - HEARD_X), HUD_SIZE_BODY, HUD_MID);
}

/** AI Chat's paint in the compact HUD, now. */
export function paintAiChatScreen(
  image: GrayImage, transcript: readonly AssistantTranscriptEntry[], answerOffset: number, listening: boolean, draftText: string,
): void {
  paintAiChatHud(image, { transcript, answerOffset, listening, draftText, status: hudStatus() });
}

export { forkHudEnabled };
