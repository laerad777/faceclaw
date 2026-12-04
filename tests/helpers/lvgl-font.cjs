// A JS port of LvglFontFile.getMetrics/getGlyph (native/kotlin/shared/.../graphics/LvglFontFile.kt),
// for host tests and scripts/render-fork-preview.cjs: the native boundary app/native/lvgl-font.ts
// calls on Android and iOS. Same packed formats; keep in sync with the Kotlin reader.
const fs = require('node:fs');

const MAPPED_BASE = 0x80100000;
const fonts = new Map();

function parse(path) {
  const bytes = fs.readFileSync(path);
  const u8 = (o) => bytes[o];
  const u16 = (o) => bytes[o] | (bytes[o + 1] << 8);
  const i16 = (o) => { const v = u16(o); return v & 0x8000 ? v - 0x10000 : v; };
  const u32 = (o) => (u16(o) | (u16(o + 2) << 16)) >>> 0;
  const pointer = (p) => (p >>> 0) - MAPPED_BASE;
  if (bytes.toString('latin1', 0, 4) !== 'ZZZZ') throw new Error('missing ZZZZ font header');
  const lineHeight = u16(0x38);
  const baseline = lineHeight - u16(0x3a);
  const descriptor = pointer(u32(0x34));
  const glyphBitmaps = pointer(u32(descriptor));
  const glyphDescriptors = pointer(u32(descriptor + 4));
  const cmaps = pointer(u32(descriptor + 8));
  const cmapCount = u16(descriptor + 18) & 0x1ff;
  const glyphs = new Map();
  for (let i = 0; i < cmapCount; i++) {
    const address = cmaps + i * 20;
    const start = u32(address);
    const length = u16(address + 4);
    const glyphIdStart = u16(address + 6);
    const listPointer = u32(address + 8);
    const offsetsPointer = u32(address + 12);
    const listLength = u16(address + 16);
    const type = u8(address + 18);
    if (type === 2) {
      for (let r = 0; r < length; r++) glyphs.set(start + r, glyphIdStart + r);
    } else if (type === 0) {
      const offsets = pointer(offsetsPointer);
      for (let r = 0; r < length; r++) {
        const offset = u8(offsets + r);
        if (r !== 0 && offset === 0) continue;
        glyphs.set(start + r, glyphIdStart + offset);
      }
    } else if (type === 3 || type === 1) {
      const list = pointer(listPointer);
      const offsets = offsetsPointer === 0 ? -1 : pointer(offsetsPointer);
      for (let index = 0; index < listLength; index++) {
        let offset = index;
        if (offsets >= 0) {
          offset = type === 1 ? u16(offsets + index * 2) : u8(offsets + index);
          if (index !== 0 && offset === 0) continue;
        }
        glyphs.set(start + u16(list + index * 2), glyphIdStart + offset);
      }
    } else {
      throw new Error(`unknown cmap type ${type}`);
    }
  }
  return { bytes, u16, i16, u32, lineHeight, baseline, glyphBitmaps, glyphDescriptors, glyphs };
}

function font(path) {
  let parsed = fonts.get(path);
  if (!parsed) fonts.set(path, parsed = parse(path));
  return parsed;
}

/** [lineHeight, baseline], like LvglFontFile.getMetrics. */
function lvglMetrics(path) {
  const f = font(path);
  return new Uint8Array([f.lineHeight, f.baseline]);
}

/** u16 boxW, u16 boxH, i16 ofsX, i16 ofsY, then 4bpp rows (stride floor(boxW/2)+1); empty when unmapped. */
function lvglGlyph(path, codePoint) {
  const f = font(path);
  const id = f.glyphs.get(codePoint);
  if (!id || id <= 0) return new Uint8Array(0);
  const d = f.glyphDescriptors + id * 16;
  const bitmapIndex = f.u32(d);
  const boxW = f.u16(d + 8);
  const boxH = f.u16(d + 10);
  const stride = (boxW >> 1) + 1;
  const length = boxW > 0 && boxH > 0 ? stride * boxH : 0;
  const out = new Uint8Array(8 + length);
  out.set(f.bytes.subarray(d + 8, d + 16), 0);
  out.set(f.bytes.subarray(f.glyphBitmaps + bitmapIndex, f.glyphBitmaps + bitmapIndex + length), 8);
  return out;
}

/** LVGL's advance (adv_w, 1/16 px) for a mapped code point, or null. Not part of the native API. */
function lvglAdvance(path, codePoint) {
  const f = font(path);
  const id = f.glyphs.get(codePoint);
  return id ? f.u32(f.glyphDescriptors + id * 16 + 4) / 16 : null;
}

module.exports = { lvglMetrics, lvglGlyph, lvglAdvance };
