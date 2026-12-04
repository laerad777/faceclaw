#!/usr/bin/env node
// Before/after renders of the Korean font (app/graphics/hangul-ttf.ts) in
// docs/fork-preview/, 1:1 with the glasses' 576x288 window: the compact HUD's
// Glanceboard and Navigate with the fonts the app gives them, and a specimen
// of the HUD's copy at the sizes and weights it calls for. "Before" is the
// Korean font setting off (Hangul from the Source Han Sans LVGL font, light
// only and at most 20px); "after" is its default, on.
//
// Both draw through the app's own TtfFont/BdfFont code; the native font
// renderer is replaced by tests/helpers/ttf-raster.cjs (unhinted, no
// kerning), so Latin and Hangul strokes approximate the phone's raster
// rather than reproduce it.
//
// Usage: node scripts/render-korean-font-preview.cjs [--out <dir>]
const fs = require('node:fs');
const path = require('node:path');
const preview = require('./render-fork-preview.cjs');
const { fontRenderer } = require('../tests/helpers/ttf-raster.cjs');

const TTF_DIR = path.join(preview.REPO_ROOT, 'app/fonts/ttf');
/** The default UI face and size (graphics/ui-fonts.ts defaultUiFont). */
const UI_FACE = 'Roboto-Light.ttf';
const UI_SIZE = 16;
/** ui-fonts.ts LARGE_MIN_LINE_HEIGHT: the large role grows the UI face's size until its line is this tall. */
const LARGE_MIN_LINE_HEIGHT = 26;
/** Specimen layout: left inset, gap between rows, and the size/weight label's tone and inset from the right. */
const SPECIMEN_X = 14;
const SPECIMEN_ROW_GAP = 6;
const LABEL_TONE = 110;
const TEXT_TONE = 255;
const KOREAN_TTF_KEY = 'display.koreanTtf';

/** The HUD's copy (approved compact HUD, PR #4) at the face, size and weight it would use. */
const SPECIMEN = [
  ['Roboto-Light.ttf', 16, '한눈보드   안경 88% | 링 74% | 9:41'],
  ['Roboto-Bold.ttf', 20, '새 알림 3건 | 전체 12건'],
  ['Roboto-Regular.ttf', 24, '12월 4일 금요일 9:41'],
  ['Roboto-Bold.ttf', 32, '180 m 우회전'],
  ['Roboto-Bold.ttf', 40, '다음 일정 주간 회의'],
  ['Roboto-Light.ttf', 16, '다음 안내: 350 m 좌회전 | 더블탭 뒤로'],
];

function createEnv(koreanTtf) {
  const env = preview.createEnv(preview.REPO_ROOT, {
    settings: [[KOREAN_TTF_KEY, koreanTtf]],
    overrides: { 'native/font-renderer': { fontRenderer } },
  });
  const { TtfFont } = env.load('app/graphics/ttf-font.ts');
  const ttf = (file, size) => TtfFont.load(path.join(TTF_DIR, file), size);
  let largeSize = UI_SIZE;
  while (ttf(UI_FACE, largeSize).lineHeight < LARGE_MIN_LINE_HEIGHT) largeSize++;
  return { ...env, ttf, ui: ttf(UI_FACE, UI_SIZE), uiLarge: ttf(UI_FACE, largeSize) };
}

function blank(env) {
  const { GrayImage } = env.load('app/graphics/image.ts');
  return new GrayImage(preview.WINDOW_WIDTH, preview.WINDOW_HEIGHT, 0);
}

function framed(image) {
  image.drawRect(0, 0, image.width, image.height, preview.WINDOW_BORDER);
  return image;
}

/** Glanceboard: the UI face for both roles (glance-font.ts follows the Display UI font). */
function renderGlance(env) {
  const image = blank(env);
  const { paintGlanceHud } = env.load('app/ui/fork-hud/glance-hud.ts');
  const { glanceHudState } = env.load('app/ui/fork-hud/glance-hud-data.ts');
  paintGlanceHud(image, { small: env.ui, large: env.uiLarge }, glanceHudState());
  return framed(image);
}

/** Navigate: the UI face and Terminus 24 (navigate-app.worker.ts smallFont / mediumFont). */
function renderNavigate(env) {
  const image = blank(env);
  const { paintNavigateHud } = env.load('app/ui/fork-hud/navigate-hud.ts');
  const { BdfFont } = env.load('app/graphics/bdffont.ts');
  const terminus24 = BdfFont.parse(
    fs.readFileSync(path.join(preview.REPO_ROOT, 'app/fonts/terminus/ter-u24n.bdf'), 'utf8'), { atlasKey: 'terminus24' });
  paintNavigateHud(image, { small: env.ui, large: terminus24 }, {
    kind: 'guiding', maneuverType: 'turn', modifier: 'right', distance: '180 m', road: '테헤란로 진입',
    next: { maneuverType: 'turn', modifier: 'left', distance: '350 m' }, remaining: '2.4 km', remainingSec: 480,
    arrival: '9:49', status: '9:41',
  });
  return framed(image);
}

/** The HUD's copy, one row per face/size/weight, labelled on the right. */
function renderSpecimen(env) {
  const image = blank(env);
  const label = env.ttf('Roboto-Light.ttf', 12);
  let y = SPECIMEN_ROW_GAP;
  for (const [face, size, text] of SPECIMEN) {
    const font = env.ttf(face, size);
    font.drawText(image, SPECIMEN_X, y, text, TEXT_TONE);
    const tag = `${face.replace(/^Roboto-|\.ttf$/g, '')} ${size}`;
    label.drawText(image, image.width - SPECIMEN_X - Math.ceil(label.measureText(tag)), y, tag, LABEL_TONE);
    y += font.lineHeight + SPECIMEN_ROW_GAP;
  }
  return framed(image);
}

function main() {
  const args = process.argv.slice(2);
  const outIndex = args.indexOf('--out');
  const out = path.resolve(preview.REPO_ROOT, outIndex >= 0 ? args[outIndex + 1] : 'docs/fork-preview');
  fs.mkdirSync(out, { recursive: true });
  for (const [suffix, koreanTtf] of [['before', false], ['after', true]]) {
    const env = createEnv(koreanTtf);
    for (const [name, render] of [['glanceboard', renderGlance], ['navigate', renderNavigate], ['specimen', renderSpecimen]]) {
      const file = path.join(out, `korean-font-${name}-${suffix}.png`);
      const image = render(env);
      preview.writePng(file, image);
      console.log(`${path.relative(preview.REPO_ROOT, file)} ${image.width}x${image.height}`);
    }
  }
}

if (require.main === module) main();
