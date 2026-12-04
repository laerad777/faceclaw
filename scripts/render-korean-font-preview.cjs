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

const TTF_DIR = path.join(preview.REPO_ROOT, 'app/fonts/ttf');
/** Specimen layout: left inset, gap between rows, and the size/weight label's tone and inset from the right. */
const SPECIMEN_X = 14;
const SPECIMEN_ROW_GAP = 6;
const LABEL_TONE = 110;
const TEXT_TONE = 255;
const KOREAN_TTF_KEY = 'display.koreanTtf';

/** The HUD's copy (the final HUD design) at the face, size and weight it uses. */
const SPECIMEN = [
  ['Roboto-Regular.ttf', 14, '한눈보드   88   74   09:41'],
  ['Roboto-Bold.ttf', 20, '새 알림 3   팀 주간 미팅'],
  ['Roboto-Regular.ttf', 18, '12월 4일 목요일   테헤란로 진입'],
  ['Roboto-Bold.ttf', 20, '180 m 우회전'],
  ['Roboto-Bold.ttf', 40, '다음 일정 주간 회의'],
  ['Roboto-Regular.ttf', 16, '이동   열기   뒤로'],
];

function createEnv(koreanTtf) {
  const env = preview.createEnv(preview.REPO_ROOT, { settings: [[KOREAN_TTF_KEY, koreanTtf]] });
  const { TtfFont } = env.load('app/graphics/ttf-font.ts');
  const ttf = (file, size) => TtfFont.load(path.join(TTF_DIR, file), size);
  return { ...env, ttf };
}

function blank(env) {
  const { GrayImage } = env.load('app/graphics/image.ts');
  return new GrayImage(preview.WINDOW_WIDTH, preview.WINDOW_HEIGHT, 0);
}

function framed(image) {
  image.drawRect(0, 0, image.width, image.height, preview.WINDOW_BORDER);
  return image;
}

/** Glanceboard and Navigate as the compact HUD draws them (its own Roboto faces). */
function renderGlance(env) {
  return framed(preview.renderGlance(env).image);
}

function renderNavigate(env) {
  return framed(preview.renderNavigate(env).image);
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
