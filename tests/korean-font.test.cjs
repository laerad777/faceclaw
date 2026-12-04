const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
// This checkout's drawing code with the native boundary replaced (scripts/render-fork-preview.cjs),
// plus a host port of the native font renderer so TtfFont loads real files.
const preview = require('../scripts/render-fork-preview.cjs');
const { fontRenderer, hasCodePoint } = require('./helpers/ttf-raster.cjs');
const lvgl = require('./helpers/lvgl-font.cjs');

const APP = path.join(preview.REPO_ROOT, 'app');
const KOREAN_REGULAR = path.join(APP, 'fonts/noto-sans-kr/NotoSansKR-Regular.ttf');
const KOREAN_BOLD = path.join(APP, 'fonts/noto-sans-kr/NotoSansKR-Bold.ttf');
const LVGL_FONT = path.join(APP, 'fonts/source-han-sans/SourceHanSansSC-Light-20.lvgl.bin');
const ttf = (file) => path.join(APP, 'fonts/ttf', file);
const HAN = '한'.codePointAt(0);

function env(koreanTtf) {
  const settings = koreanTtf === undefined ? [] : [['display.koreanTtf', koreanTtf]];
  const e = preview.createEnv(preview.REPO_ROOT, { settings, overrides: { 'native/font-renderer': { fontRenderer } } });
  return { ...e, TtfFont: e.load('app/graphics/ttf-font.ts').TtfFont, hangul: e.load('app/graphics/hangul-glyphs.ts'),
    korean: e.load('app/graphics/hangul-ttf.ts'), bdf: e.load('app/graphics/bdffont.ts') };
}

/** A bundled Terminus face under the atlas key bdffont.ts's getTerminusFont gives it. */
const terminus = (bdf, file, atlasKey) => bdf.BdfFont.parse(fs.readFileSync(path.join(APP, 'fonts/terminus', file), 'utf8'), { atlasKey });
const ink = (glyph) => glyph.coverage.reduce((sum, level) => sum + level, 0);

test('the coverage table matches both bundled Korean TTFs and covers KS X 1001 and every syllable the LVGL font maps', () => {
  const { korean } = env();
  const decoder = new TextDecoder('euc-kr');
  const ksx = new Set();
  for (let lead = 0xb0; lead <= 0xc8; lead++) {
    for (let trail = 0xa1; trail <= 0xfe; trail++) ksx.add(decoder.decode(new Uint8Array([lead, trail])).codePointAt(0));
  }
  let covered = 0;
  for (let cp = 0x3130; cp <= 0xd7a3; cp++) {
    if (cp > 0x318f && cp < 0xac00) continue;
    const listed = korean.koreanFontCovers(cp);
    assert.equal(hasCodePoint(KOREAN_REGULAR, cp), listed, `Regular U+${cp.toString(16)}`);
    assert.equal(hasCodePoint(KOREAN_BOLD, cp), listed, `Bold U+${cp.toString(16)}`);
    if (ksx.has(cp) || lvgl.lvglGlyph(LVGL_FONT, cp).length > 0) assert.ok(listed, `U+${cp.toString(16)} missing`);
    if (listed) covered++;
  }
  assert.equal(covered, 2780 + 94);
});

test('Hangul draws from the Korean TTF by default, past the LVGL font\'s 20px', () => {
  const { TtfFont, hangul } = env();
  const size = 40;
  const host = TtfFont.load(ttf('Roboto-Light.ttf'), size);
  const glyph = host.getGlyph(HAN);
  const direct = TtfFont.load(KOREAN_REGULAR, size).getGlyph(HAN);
  assert.deepEqual(glyph.coverage, direct.coverage);
  assert.equal(glyph.advance, direct.advance);
  const capped = hangul.hangulGlyph(HAN, size);
  assert.ok(capped.bbxHeight <= 20, 'the LVGL path stays at its bundled size');
  assert.ok(glyph.bbxHeight >= 32, `${glyph.bbxHeight}px tall at a 40px em`);
  // Baseline-relative: the syllable sits on the host's baseline though the two faces' ascents differ.
  assert.notEqual(host.ascent, TtfFont.load(KOREAN_REGULAR, size).ascent);
  assert.ok(glyph.bbxY <= 0 && glyph.bbxY >= -0.15 * size, `bottom ${glyph.bbxY}px from the baseline`);
});

test('bold faces draw bold Hangul, every other face regular', () => {
  const { TtfFont, bdf } = env();
  const size = 24;
  const bold = TtfFont.load(ttf('Roboto-Bold.ttf'), size).getGlyph(HAN);
  const regular = TtfFont.load(ttf('Roboto-Regular.ttf'), size).getGlyph(HAN);
  const light = TtfFont.load(ttf('Inter_18pt-Light.ttf'), size).getGlyph(HAN);
  assert.deepEqual(bold.coverage, TtfFont.load(KOREAN_BOLD, size).getGlyph(HAN).coverage);
  assert.deepEqual(regular.coverage, light.coverage);
  assert.ok(ink(bold) > ink(regular) * 1.3, `bold ink ${ink(bold)} vs regular ${ink(regular)}`);
  // Terminus bold (EvenHub picks fonts by weight) too, at an em of its line height.
  const terminusBold = terminus(bdf, 'ter-u24b.bdf', 'terminus24b').getGlyph(HAN);
  const terminusNormal = terminus(bdf, 'ter-u24n.bdf', 'terminus24').getGlyph(HAN);
  assert.ok(ink(terminusBold) > ink(terminusNormal) * 1.3);
});

test('turned off, Hangul is the LVGL glyphs exactly as before', () => {
  const { TtfFont, hangul, bdf } = env(false);
  const size = 16;
  const glyph = TtfFont.load(ttf('Roboto-Light.ttf'), size).getGlyph(HAN);
  assert.deepEqual(glyph, hangul.hangulGlyph(HAN, size));
  assert.deepEqual(terminus(bdf, 'ter-u16n.bdf', 'terminus16').getGlyph(HAN), hangul.hangulGlyph(HAN, 16));
});

test('a syllable neither Korean font maps falls through to the face; the Korean TTFs render their own glyphs', () => {
  const { TtfFont, korean } = env();
  const rare = '펲'.codePointAt(0);
  assert.equal(korean.koreanFontCovers(rare), false);
  assert.equal(lvgl.lvglGlyph(LVGL_FONT, rare).length, 0);
  const host = TtfFont.load(ttf('Roboto-Light.ttf'), 16);
  const native = Buffer.from(fontRenderer.renderGlyphCell(ttf('Roboto-Light.ttf'), 16, rare, 1));
  assert.equal(host.getGlyph(rare).advance, native.readUInt16LE(0) / 64, 'the host face\'s own render');
  const own = TtfFont.load(KOREAN_BOLD, 16);
  assert.equal(korean.isKoreanFont(own), true);
  assert.ok(ink(own.getGlyph(HAN)) > 0);
});

test('the Korean font row in Settings > Input & language stores the key the font module reads', () => {
  const e = env();
  const { koreanFontSetting } = e.load('app/ui/dashboard/fork-settings.ts');
  assert.equal(koreanFontSetting.get(), true);
  koreanFontSetting.set(false);
  assert.equal(e.store.get(e.korean.KOREAN_TTF_KEY), false);
  assert.equal(e.load('app/i18n/ko.ts').tr('Korean font'), '한글 글꼴');
});
