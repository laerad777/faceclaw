/**
 * Hangul from the bundled Noto Sans KR TTFs (app/fonts/noto-sans-kr/, built
 * by scripts/update-korean-font.cjs), drawn through TtfFont and the native
 * font renderer like any UI face. Unlike the Source Han Sans LVGL font
 * (graphics/hangul-glyphs.ts), it renders at any size and in two weights:
 * a bold host face (Roboto-Bold, Inter Bold, Terminus bold...) draws its
 * Hangul from NotoSansKR-Bold, every other face from NotoSansKR-Regular.
 *
 * hangul-glyphs.ts puts this ahead of the LVGL glyphs; a code point the
 * subset lacks, a platform without a native renderer (host tests), or the
 * setting turned off falls through to them. The subset covers KS X 1001's
 * syllables and compatibility jamo plus every syllable the LVGL font maps
 * (korean-font-coverage.ts), so it never draws fewer syllables than they do.
 *
 * Hangul is outside the texture atlas's ASCII table (graphics/glyph-wire.ts),
 * so its rasters are always baked and never shared across isolates by atlasKey.
 */
import { knownFolders } from "@nativescript/core";
import type { Glyph } from "./bdffont";
import type { GlyphFont } from "./image";
import { TtfFont } from "./ttf-font";
import { getBooleanSetting } from "../native/settings-store";
import { KOREAN_FONT_JAMO_FIRST, KOREAN_FONT_JAMO_LAST, KOREAN_FONT_SYLLABLES_BASE64 } from "./korean-font-coverage";

export type HangulWeight = "regular" | "bold";

/** The bundled faces, under the app folder. Keep in sync with scripts/update-korean-font.cjs (WEIGHTS). */
export const KOREAN_FONT_FILES: Readonly<Record<HangulWeight, string>> = {
  regular: "fonts/noto-sans-kr/NotoSansKR-Regular.ttf",
  bold: "fonts/noto-sans-kr/NotoSansKR-Bold.ttf",
};

/** Settings > Input & language > Korean font (ui/dashboard/fork-settings.ts). */
export const KOREAN_TTF_KEY = "display.koreanTtf";
/** On: the compact HUD's large and bold Hangul need it; off restores the LVGL glyphs. */
export const KOREAN_TTF_DEFAULT = true;

const SYLLABLE_FIRST = 0xac00;
const SYLLABLE_LAST = 0xd7a3;
const BASE64_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const BITS_PER_BASE64_CHAR = 6;

/** Bold UI faces by file name (TTF) or atlas key (Terminus bold from bdffont's getTerminusFont). */
const BOLD_TTF_NAME = /(semi|demi|extra|ultra)?bold|black|heavy/i;
const BOLD_TERMINUS_KEY = /^terminus\d+b$/;

let syllableBits: Uint8Array | null = null;
let enabled: boolean | null = null;
const fontPaths = new Map<HangulWeight, string>();

/** The coverage table's bitmap, decoded once (no atob in every isolate). */
function coverageBits(): Uint8Array {
  if (syllableBits) return syllableBits;
  const text = KOREAN_FONT_SYLLABLES_BASE64.replace(/=+$/, "");
  const bits = new Uint8Array(Math.floor((text.length * BITS_PER_BASE64_CHAR) / 8));
  let buffer = 0;
  let buffered = 0;
  let out = 0;
  for (const char of text) {
    buffer = ((buffer << BITS_PER_BASE64_CHAR) | BASE64_ALPHABET.indexOf(char)) & 0xffff;
    buffered += BITS_PER_BASE64_CHAR;
    if (buffered >= 8) {
      buffered -= 8;
      bits[out++] = (buffer >> buffered) & 0xff;
    }
  }
  return (syllableBits = bits);
}

/** Whether the bundled Korean TTFs have a glyph for `codePoint`. */
export function koreanFontCovers(codePoint: number): boolean {
  if (codePoint >= KOREAN_FONT_JAMO_FIRST && codePoint <= KOREAN_FONT_JAMO_LAST) return true;
  if (codePoint < SYLLABLE_FIRST || codePoint > SYLLABLE_LAST) return false;
  const index = codePoint - SYLLABLE_FIRST;
  return ((coverageBits()[index >> 3] ?? 0) & (1 << (index & 7))) !== 0;
}

/**
 * Whether Hangul draws from the TTFs. Read once per isolate: TtfFont memoizes
 * its glyphs for good, so a change applies from the next app start.
 */
export function koreanTtfEnabled(): boolean {
  return (enabled ??= getBooleanSetting(KOREAN_TTF_KEY, KOREAN_TTF_DEFAULT));
}

/** The Hangul weight for a host face: bold for bold faces, else regular. */
export function hangulWeightFor(host: GlyphFont | undefined): HangulWeight {
  if (host instanceof TtfFont) return BOLD_TTF_NAME.test(host.path.slice(host.path.lastIndexOf("/") + 1)) ? "bold" : "regular";
  return host?.atlasKey && BOLD_TERMINUS_KEY.test(host.atlasKey) ? "bold" : "regular";
}

function fontPath(weight: HangulWeight): string {
  let path = fontPaths.get(weight);
  if (!path) fontPaths.set(weight, path = knownFolders.currentApp().getFile(KOREAN_FONT_FILES[weight]).path);
  return path;
}

/** Whether `host` is one of the bundled Korean faces (whose own glyphs render natively). */
export function isKoreanFont(host: GlyphFont | undefined): boolean {
  return host instanceof TtfFont && (host.path === fontPath("regular") || host.path === fontPath("bold"));
}

/**
 * The Hangul glyph for `codePoint` in a host face whose em is `emPx`, from
 * the weight matching `host`, or undefined when the setting is off, the
 * subset lacks it, or the TTF cannot load. Baseline-relative, so it sits on
 * the host's baseline.
 */
export function koreanTtfGlyph(codePoint: number, emPx: number, host?: GlyphFont): Glyph | undefined {
  if (!koreanFontCovers(codePoint) || !koreanTtfEnabled()) return undefined;
  return TtfFont.load(fontPath(hangulWeightFor(host)), emPx)?.getGlyph(codePoint);
}
