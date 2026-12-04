/**
 * Hangul for every UI face. The bundled TTFs (Roboto, Inter, Montserrat) and
 * the Terminus bitmaps carry no Hangul, so a Korean label would come out as
 * tofu or as whatever system font the platform's renderer happens to fall
 * back to. Instead, Hangul code points draw from the Source Han Sans SC Light
 * LVGL font Faceclaw already bundles (the G2's CJK partition font, read by
 * native/lvgl-font like graphics/evenhub-font.ts does), box-filtered down to
 * the face's size so the syllables sit on its baseline at a matching height.
 *
 * installHangulGlyphs() hooks the source into BdfFont and TtfFont; ui-fonts.ts
 * calls it, so every isolate that resolves a UI font gets it. The bundled
 * Noto Sans KR TTFs (graphics/hangul-ttf.ts: any size, regular and bold) come
 * first; these LVGL glyphs draw what they don't. A code point neither maps
 * falls through to the face's own lookup.
 */
import { knownFolders } from "@nativescript/core";
import { BdfFont, type Glyph } from "./bdffont";
import type { GlyphFont } from "./image";
import { TtfFont } from "./ttf-font";
import { isKoreanFont, koreanTtfGlyph } from "./hangul-ttf";
import { lvglGlyph } from "../native/lvgl-font";

/** Same bundled file as graphics/evenhub-font.ts's CJK_ASSET_PATH. */
const HANGUL_ASSET_PATH = "fonts/source-han-sans/SourceHanSansSC-Light-20.lvgl.bin";
/** The LVGL font's em size in pixels (the file is rendered at 20px). */
const SOURCE_EM_PX = 20;
/** Source Han Sans's Hangul advance, 920/1000 em (18.375px at 20px in the LVGL descriptors). */
const HANGUL_ADVANCE_EM = 0.91875;
/** Samples per output pixel along each axis when scaling a glyph down. */
const SUPERSAMPLE = 4;
/** Highest 4bpp coverage level. */
const MAX_LEVEL = 15;

const HANGUL_RANGES: ReadonlyArray<readonly [number, number]> = [
  [0x1100, 0x11ff], // Hangul Jamo
  [0x3130, 0x318f], // Hangul Compatibility Jamo
  [0xa960, 0xa97f], // Hangul Jamo Extended-A
  [0xac00, 0xd7a3], // Hangul Syllables
  [0xd7b0, 0xd7ff], // Hangul Jamo Extended-B
];

export function isHangulCodePoint(codePoint: number): boolean {
  for (const [start, end] of HANGUL_RANGES) {
    if (codePoint >= start && codePoint <= end) return true;
  }
  return false;
}

type SourceGlyph = { boxW: number; boxH: number; ofsX: number; ofsY: number; bitmap: Uint8Array };

let assetPath: string | null = null;
const sourceGlyphs = new Map<number, SourceGlyph | null>();
/** Scaled glyphs per em size, then code point; null = the font has none. */
const scaledGlyphs = new Map<number, Map<number, Glyph | null>>();

function sourceGlyph(codePoint: number): SourceGlyph | null {
  let glyph = sourceGlyphs.get(codePoint);
  if (glyph !== undefined) return glyph;
  assetPath ??= knownFolders.currentApp().getFile(HANGUL_ASSET_PATH).path;
  const bytes = lvglGlyph(assetPath, codePoint);
  glyph = null;
  if (bytes.length >= 8) {
    const u16 = (offset: number) => bytes[offset]! | (bytes[offset + 1]! << 8);
    const i16 = (offset: number) => (u16(offset) << 16) >> 16;
    glyph = { boxW: u16(0), boxH: u16(2), ofsX: i16(4), ofsY: i16(6), bitmap: bytes.subarray(8) };
  }
  sourceGlyphs.set(codePoint, glyph);
  return glyph;
}

/** The source's 4bpp level at (col, row) of its box (stride floor(boxW/2)+1, high nibble first). */
function sourceLevel(glyph: SourceGlyph, col: number, row: number): number {
  if (col < 0 || row < 0 || col >= glyph.boxW || row >= glyph.boxH) return 0;
  const byte = glyph.bitmap[row * ((glyph.boxW >> 1) + 1) + (col >> 1)] ?? 0;
  return col % 2 === 0 ? byte >> 4 : byte & 0x0f;
}

/**
 * The Hangul glyph for `codePoint` at a face whose em is `emPx`, in the
 * baseline-relative Glyph form rasterizeGlyph draws (coverage glyph), or
 * undefined when the code point is not Hangul or the font lacks it. Never
 * scaled up: past 20px the syllables stay at the bundled size.
 */
export function hangulGlyph(codePoint: number, emPx: number): Glyph | undefined {
  if (!isHangulCodePoint(codePoint)) return undefined;
  const scale = Math.min(1, emPx / SOURCE_EM_PX);
  let bySize = scaledGlyphs.get(scale);
  if (!bySize) scaledGlyphs.set(scale, bySize = new Map());
  let glyph = bySize.get(codePoint);
  if (glyph === undefined) {
    const source = sourceGlyph(codePoint);
    glyph = source ? scaleGlyph(codePoint, source, scale) : null;
    bySize.set(codePoint, glyph);
  }
  return glyph ?? undefined;
}

function scaleGlyph(codePoint: number, source: SourceGlyph, scale: number): Glyph {
  const advance = SOURCE_EM_PX * HANGUL_ADVANCE_EM * scale;
  const base: Glyph = {
    encoding: codePoint, dwidthX: Math.round(advance), advance,
    bbxWidth: 0, bbxHeight: 0, bbxX: 0, bbxY: 0, bitmapRows: [],
  };
  if (source.boxW <= 0 || source.boxH <= 0) return base;
  // Source box in pen/baseline coordinates (y down): x from ofsX, top at -(boxH + ofsY).
  const sourceTop = -(source.boxH + source.ofsY);
  const left = Math.floor(source.ofsX * scale);
  const right = Math.ceil((source.ofsX + source.boxW) * scale);
  const top = Math.floor(sourceTop * scale);
  const bottom = Math.ceil((sourceTop + source.boxH) * scale);
  const width = right - left;
  const height = bottom - top;
  const coverage = new Uint8Array(width * height);
  const samples = SUPERSAMPLE * SUPERSAMPLE;
  let inked = false;
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      let sum = 0;
      for (let sy = 0; sy < SUPERSAMPLE; sy++) {
        const y = (top + row + (sy + 0.5) / SUPERSAMPLE) / scale;
        const sourceRow = Math.floor(y - sourceTop);
        for (let sx = 0; sx < SUPERSAMPLE; sx++) {
          const x = (left + col + (sx + 0.5) / SUPERSAMPLE) / scale;
          sum += sourceLevel(source, Math.floor(x - source.ofsX), sourceRow);
        }
      }
      const level = Math.min(MAX_LEVEL, Math.round(sum / samples));
      coverage[row * width + col] = level;
      if (level) inked = true;
    }
  }
  if (!inked) return base;
  return { ...base, bbxWidth: width, bbxHeight: height, bbxX: left, bbxY: -bottom, coverage };
}

/**
 * The Hangul a host face draws: the Korean TTF's, else the LVGL font's. The
 * Korean TTFs themselves render their own glyphs natively.
 */
function supplementalHangul(codePoint: number, emPx: number, host?: GlyphFont): Glyph | undefined {
  if (isKoreanFont(host)) return undefined;
  return koreanTtfGlyph(codePoint, emPx, host) ?? hangulGlyph(codePoint, emPx);
}

/** Route Hangul in every BdfFont and TtfFont through supplementalHangul. Idempotent. */
export function installHangulGlyphs(): void {
  BdfFont.supplementalGlyph = supplementalHangul;
  TtfFont.supplementalGlyph = supplementalHangul;
}
