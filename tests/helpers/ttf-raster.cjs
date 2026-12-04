// A host stand-in for the native font renderer (app/native/font-renderer.ts:
// Android Paint / iOS Core Text) for TrueType-outline fonts, for host tests and
// scripts/render-korean-font-preview.cjs: the same metrics string and
// renderGlyphCell packet FontFileRenderer.kt documents, rasterized here with
// exact horizontal area coverage over 16 sub-scanlines per pixel. Unhinted,
// no kerning (measureTextExact sums advances), no system fallback (a missing
// code point draws .notdef), so it approximates the phone's raster rather
// than reproducing it bit for bit.
const fs = require('node:fs');

const SUBSCANLINES = 16;
/** Line segments per quadratic curve when flattening outlines. */
const CURVE_STEPS = 8;
const MAX_COVERAGE = 255;
/** renderGlyphCell's packet header: advance, bearingX, inkTop, width, height (u16/s16 each). */
const CELL_HEADER_BYTES = 10;
/** Advances are 26.6 fixed point in the packet. */
const ADVANCE_FIXED_ONE = 64;

// Composite glyph component flags (OpenType glyf table).
const ARG_1_AND_2_ARE_WORDS = 0x0001;
const WE_HAVE_A_SCALE = 0x0008;
const MORE_COMPONENTS = 0x0020;
const WE_HAVE_AN_X_AND_Y_SCALE = 0x0040;
const WE_HAVE_A_TWO_BY_TWO = 0x0080;
// Simple glyph point flags.
const ON_CURVE = 0x01;
const X_SHORT = 0x02;
const Y_SHORT = 0x04;
const REPEAT = 0x08;
const X_SAME_OR_POSITIVE = 0x10;
const Y_SAME_OR_POSITIVE = 0x20;

const fonts = new Map();

function parse(path) {
  const data = fs.readFileSync(path);
  const u16 = (o) => data.readUInt16BE(o);
  const i16 = (o) => data.readInt16BE(o);
  const u32 = (o) => data.readUInt32BE(o);
  const tables = {};
  for (let i = 0; i < u16(4); i++) {
    const record = 12 + i * 16;
    tables[data.toString('latin1', record, record + 4)] = u32(record + 8);
  }
  for (const tag of ['head', 'hhea', 'hmtx', 'maxp', 'loca', 'glyf', 'cmap']) {
    if (tables[tag] === undefined) throw new Error(`${path}: no ${tag} table (TrueType outlines only)`);
  }
  const unitsPerEm = u16(tables.head + 18);
  const longLoca = i16(tables.head + 50) === 1;
  const ascender = i16(tables.hhea + 4);
  const descender = i16(tables.hhea + 6);
  const lineGap = i16(tables.hhea + 8);
  const numberOfHMetrics = u16(tables.hhea + 34);
  const numGlyphs = u16(tables.maxp + 4);
  const advance = (gid) => u16(tables.hmtx + 4 * Math.min(gid, numberOfHMetrics - 1));
  const glyphRange = (gid) => longLoca
    ? [u32(tables.loca + gid * 4), u32(tables.loca + gid * 4 + 4)]
    : [u16(tables.loca + gid * 2) * 2, u16(tables.loca + gid * 2 + 2) * 2];
  return { u16, i16, u32, tables, unitsPerEm, ascender, descender, lineGap, numGlyphs, advance, glyphRange,
    cmap: parseCmap(data, tables.cmap, u16, u32) };
}

/** Code point -> glyph id from the best Unicode subtable (format 12, else 4). */
function parseCmap(data, base, u16, u32) {
  const map = new Map();
  let format4 = null;
  let format12 = null;
  for (let i = 0; i < u16(base + 2); i++) {
    const record = base + 4 + i * 8;
    const platform = u16(record);
    const encoding = u16(record + 2);
    const offset = base + u32(record + 4);
    const unicode = platform === 0 || (platform === 3 && (encoding === 1 || encoding === 10));
    if (!unicode) continue;
    if (u16(offset) === 12) format12 = offset;
    if (u16(offset) === 4) format4 = offset;
  }
  if (format12 !== null) {
    for (let g = 0; g < u32(format12 + 12); g++) {
      const group = format12 + 16 + g * 12;
      for (let cp = u32(group), gid = u32(group + 8); cp <= u32(group + 4); cp++, gid++) map.set(cp, gid);
    }
  } else if (format4 !== null) {
    const segments = u16(format4 + 6) / 2;
    const ends = format4 + 14;
    const starts = ends + segments * 2 + 2;
    const deltas = starts + segments * 2;
    const rangeOffsets = deltas + segments * 2;
    for (let s = 0; s < segments; s++) {
      const delta = u16(deltas + s * 2);
      const rangeOffset = u16(rangeOffsets + s * 2);
      for (let cp = u16(starts + s * 2); cp <= u16(ends + s * 2) && cp !== 0xffff; cp++) {
        let gid;
        if (rangeOffset === 0) gid = (cp + delta) & 0xffff;
        else {
          const at = rangeOffsets + s * 2 + rangeOffset + (cp - u16(starts + s * 2)) * 2;
          gid = u16(at);
          if (gid !== 0) gid = (gid + delta) & 0xffff;
        }
        if (gid !== 0) map.set(cp, gid);
      }
    }
  }
  return map;
}

function font(path) {
  let parsed = fonts.get(path);
  if (!parsed) fonts.set(path, parsed = parse(path));
  return parsed;
}

/** The glyph's contours in font units, each a list of {x, y, on}. */
function outline(f, gid, depth = 0) {
  const [start, end] = f.glyphRange(gid);
  if (end <= start) return [];
  const at = f.tables.glyf + start;
  const contourCount = f.i16(at);
  if (contourCount < 0) {
    const contours = [];
    let offset = at + 10;
    let flags;
    do {
      flags = f.u16(offset);
      const component = f.u16(offset + 2);
      offset += 4;
      let dx;
      let dy;
      if (flags & ARG_1_AND_2_ARE_WORDS) { dx = f.i16(offset); dy = f.i16(offset + 2); offset += 4; }
      else { dx = (f.u16(offset) >> 8) << 24 >> 24; dy = (f.u16(offset) & 0xff) << 24 >> 24; offset += 2; }
      const f2dot14 = (o) => f.i16(o) / 16384;
      let [a, b, c, d] = [1, 0, 0, 1];
      if (flags & WE_HAVE_A_SCALE) { a = d = f2dot14(offset); offset += 2; }
      else if (flags & WE_HAVE_AN_X_AND_Y_SCALE) { a = f2dot14(offset); d = f2dot14(offset + 2); offset += 4; }
      else if (flags & WE_HAVE_A_TWO_BY_TWO) {
        a = f2dot14(offset); b = f2dot14(offset + 2); c = f2dot14(offset + 4); d = f2dot14(offset + 6); offset += 8;
      }
      if (depth < 8) {
        for (const contour of outline(f, component, depth + 1)) {
          contours.push(contour.map((p) => ({ x: a * p.x + c * p.y + dx, y: b * p.x + d * p.y + dy, on: p.on })));
        }
      }
    } while (flags & MORE_COMPONENTS);
    return contours;
  }
  const endPoints = [];
  for (let i = 0; i < contourCount; i++) endPoints.push(f.u16(at + 10 + i * 2));
  const pointCount = contourCount ? endPoints[contourCount - 1] + 1 : 0;
  let offset = at + 10 + contourCount * 2;
  offset += 2 + f.u16(offset);
  const flags = [];
  while (flags.length < pointCount) {
    const flag = f.u16(offset) >> 8;
    offset += 1;
    flags.push(flag);
    if (flag & REPEAT) {
      const count = f.u16(offset) >> 8;
      offset += 1;
      for (let r = 0; r < count; r++) flags.push(flag);
    }
  }
  const coordinates = (short, same) => {
    const values = [];
    let value = 0;
    for (const flag of flags) {
      if (flag & short) { const delta = f.u16(offset) >> 8; offset += 1; value += flag & same ? delta : -delta; }
      else if (!(flag & same)) { value += f.i16(offset); offset += 2; }
      values.push(value);
    }
    return values;
  };
  const xs = coordinates(X_SHORT, X_SAME_OR_POSITIVE);
  const ys = coordinates(Y_SHORT, Y_SAME_OR_POSITIVE);
  const contours = [];
  let first = 0;
  for (const last of endPoints) {
    const contour = [];
    for (let i = first; i <= last; i++) contour.push({ x: xs[i], y: ys[i], on: (flags[i] & ON_CURVE) !== 0 });
    contours.push(contour);
    first = last + 1;
  }
  return contours;
}

/** A contour with the implied on-curve midpoints between off-curve points made explicit, starting on-curve. */
function explicitPoints(contour) {
  const points = [];
  for (let i = 0; i < contour.length; i++) {
    const p = contour[i];
    const q = contour[(i + 1) % contour.length];
    points.push(p);
    if (!p.on && !q.on) points.push({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, on: true });
  }
  const start = points.findIndex((p) => p.on);
  return start < 0 ? [] : [...points.slice(start), ...points.slice(0, start)];
}

/** Contours flattened to line segments [x0, y0, x1, y1] in pixels, y down, origin at the pen on the baseline. */
function segments(contours, scale) {
  const lines = [];
  for (const contour of contours) {
    const points = explicitPoints(contour).map((p) => ({ x: p.x * scale, y: -p.y * scale, on: p.on }));
    if (points.length < 2) continue;
    let current = points[0];
    for (let i = 1; i <= points.length;) {
      const p = points[i % points.length];
      if (p.on) {
        lines.push([current.x, current.y, p.x, p.y]);
        current = p;
        i += 1;
        continue;
      }
      const end = points[(i + 1) % points.length];
      let [x, y] = [current.x, current.y];
      for (let step = 1; step <= CURVE_STEPS; step++) {
        const t = step / CURVE_STEPS;
        const u = 1 - t;
        const nx = u * u * current.x + 2 * u * t * p.x + t * t * end.x;
        const ny = u * u * current.y + 2 * u * t * p.y + t * t * end.y;
        lines.push([x, y, nx, ny]);
        [x, y] = [nx, ny];
      }
      current = end;
      i += 2;
    }
  }
  return lines;
}

/** Nonzero-winding coverage (0..1) of `lines` over the pixel box [left, top, width, height]. */
function rasterize(lines, left, top, width, height) {
  const coverage = new Float64Array(width * height);
  for (let row = 0; row < height; row++) {
    for (let sub = 0; sub < SUBSCANLINES; sub++) {
      const y = top + row + (sub + 0.5) / SUBSCANLINES;
      const crossings = [];
      for (const [x0, y0, x1, y1] of lines) {
        if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
          crossings.push([x0 + ((y - y0) / (y1 - y0)) * (x1 - x0), y1 > y0 ? 1 : -1]);
        }
      }
      crossings.sort((a, b) => a[0] - b[0]);
      let winding = 0;
      for (let i = 0; i < crossings.length - 1; i++) {
        winding += crossings[i][1];
        if (winding === 0) continue;
        addSpan(coverage, row * width, crossings[i][0] - left, crossings[i + 1][0] - left, width);
      }
    }
  }
  for (let i = 0; i < coverage.length; i++) coverage[i] /= SUBSCANLINES;
  return coverage;
}

/** Add one sub-scanline's span [from, to) in pixel x to a row, with fractional end pixels. */
function addSpan(coverage, rowStart, from, to, width) {
  from = Math.max(0, from);
  to = Math.min(width, to);
  if (to <= from) return;
  const first = Math.floor(from);
  const last = Math.floor(to);
  if (first === last) { coverage[rowStart + first] += to - from; return; }
  coverage[rowStart + first] += first + 1 - from;
  for (let x = first + 1; x < last; x++) coverage[rowStart + x] += 1;
  if (last < width) coverage[rowStart + last] += to - last;
}

function metricsAt(f, size) {
  const scale = size / f.unitsPerEm;
  return { scale, ascent: Math.ceil(f.ascender * scale), descent: Math.ceil(-f.descender * scale), lineGap: Math.max(0, Math.ceil(f.lineGap * scale)) };
}

const fontRenderer = {
  canLoadFont: (path) => { try { font(path); return true; } catch { return false; } },
  getFontName: () => '',
  getFontMetrics(path, size) {
    const { ascent, descent, lineGap } = metricsAt(font(path), size);
    return `${ascent} ${descent} ${lineGap}`;
  },
  measureTextExact(path, text, size) {
    const f = font(path);
    let width = 0;
    for (const char of text) width += f.advance(f.cmap.get(char.codePointAt(0)) ?? 0);
    return width * (size / f.unitsPerEm);
  },
  renderGlyphCell(path, size, codePoint, gamma) {
    const f = font(path);
    const { scale, ascent } = metricsAt(f, size);
    const gid = f.cmap.get(codePoint) ?? 0;
    const out = Buffer.alloc(CELL_HEADER_BYTES);
    out.writeUInt16LE(Math.min(0xffff, Math.round(f.advance(gid) * scale * ADVANCE_FIXED_ONE)), 0);
    const lines = segments(outline(f, gid), scale);
    if (lines.length === 0) return new Uint8Array(out);
    const xs = lines.flatMap(([x0, , x1]) => [x0, x1]);
    const ys = lines.flatMap(([, y0, , y1]) => [y0, y1]);
    const left = Math.floor(Math.min(...xs));
    const top = Math.floor(Math.min(...ys));
    const width = Math.ceil(Math.max(...xs)) - left;
    const height = Math.ceil(Math.max(...ys)) - top;
    const coverage = rasterize(lines, left, top, width, height);
    const bytes = Uint8Array.from(coverage, (c) => Math.round(Math.min(1, c) ** gamma * MAX_COVERAGE));
    let [x0, y0, x1, y1] = [width, height, -1, -1];
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      if (bytes[y * width + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    }
    if (x1 < x0) return new Uint8Array(out);
    const w = x1 - x0 + 1;
    const h = y1 - y0 + 1;
    const cell = Buffer.alloc(CELL_HEADER_BYTES + w * h);
    out.copy(cell, 0, 0, 2);
    cell.writeInt16LE(left + x0, 2);
    cell.writeInt16LE(ascent + top + y0, 4);
    cell.writeUInt16LE(w, 6);
    cell.writeUInt16LE(h, 8);
    for (let y = 0; y < h; y++) cell.set(bytes.subarray((y0 + y) * width + x0, (y0 + y) * width + x0 + w), CELL_HEADER_BYTES + y * w);
    return new Uint8Array(cell);
  },
};

/** Whether the font maps `codePoint` (its cmap, not a fallback). */
function hasCodePoint(path, codePoint) {
  return font(path).cmap.has(codePoint);
}

module.exports = { fontRenderer, hasCodePoint };
