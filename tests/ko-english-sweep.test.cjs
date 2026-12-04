// The static sweep for English copy (scripts/english-copy-scan.cjs) against
// each area's recorded remainder (tests/english-copy-baseline/<area>.json):
// new English the Korean UI would show fails here, and so does a remainder
// entry that is gone, so each area's list only shrinks. The areas this fork
// has translated through keep no remainder at all. Then the screens the iOS
// sweep found English on, in Korean and in the original English.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { scan, readBaseline, baselineKey } = require('../scripts/english-copy-scan.cjs');
const { loader } = require('./helpers/load-typescript.cjs');
const { i18n } = require('./helpers/i18n.cjs');

const BASELINE_DIR = path.join(__dirname, 'english-copy-baseline');

/** Areas with no English left: the shell, HUD, menus, settings, the phone pages and these apps. */
const TRANSLATED_AREAS = ['ui', 'phone-ui', 'developer', 'ai-chat', 'glanceboard', 'launcher', 'onboarding', 'settings', 'notifications', 'ios-native'];

const { findings, staleExceptions } = scan();

test('no English copy beyond each area\'s recorded remainder, and no remainder entry that is gone', () => {
  const baseline = readBaseline();
  const found = new Map();
  for (const finding of findings) {
    if (!found.has(finding.area)) found.set(finding.area, new Map());
    found.get(finding.area).set(baselineKey(finding), finding);
  }
  const added = [];
  const gone = [];
  for (const area of new Set([...found.keys(), ...baseline.keys()])) {
    const recorded = new Set((baseline.get(area) ?? []).map(([file, text]) => `${file}\t${text}`));
    for (const [key, finding] of found.get(area) ?? []) {
      if (!recorded.has(key)) added.push(`${finding.file}:${finding.line} ${JSON.stringify(finding.text)} (${finding.where})`);
    }
    for (const key of recorded) if (!found.get(area)?.has(key)) gone.push(`${area}: ${key.replace('\t', ' ')}`);
  }
  assert.deepEqual(added, [], 'English shown without tr()/trFormat() or a Korean table key (see scripts/english-copy-scan.cjs)');
  assert.deepEqual(gone, [], `translated: remove these from ${path.relative(path.join(__dirname, '..'), BASELINE_DIR)}/`);
});

test('the translated areas keep no remainder', () => {
  const files = fs.readdirSync(BASELINE_DIR);
  assert.deepEqual(TRANSLATED_AREAS.filter((area) => files.includes(`${area}.json`)), []);
  assert.deepEqual(findings.filter((finding) => TRANSLATED_AREAS.includes(finding.area)).map((finding) => `${finding.file}:${finding.line}`), []);
});

test('every exception the sweep allows still matches something', () => {
  assert.deepEqual(staleExceptions.map((rule) => `${rule.file} ${rule.where ?? ''}`), []);
});

test('the iOS sweep\'s English, the debug test titles and the AI Chat menu, read in Korean and as the original English', () => {
  const ko = i18n('ko'), en = i18n('en');
  const sources = ['Sessions', 'Resource usage \u2014 last minute', 'now', 'nominal', 'footprint', 'resident', 'Input events',
    'Dither test', 'Buzzer demo', 'Accelerometer demo', 'Light sensor', 'Ring status', 'Mouse cursor', 'BLE bandwidth', 'Unicode test'];
  for (const source of sources) {
    assert.match(ko.tr(source).replace(/^BLE /, ''), /^[^A-Za-z]*[\uac00-\ud7a3][^A-Za-z]*$/, source);
    assert.equal(en.tr(source), source);
  }
  assert.equal(ko.trFormat('CPU {0}  {1} threads', '0.0%', 47), 'CPU 0.0%  스레드 47개');
  assert.equal(ko.trFormat('Memory 0\u2013{0}', '448M'), '메모리 0-448M');
  assert.equal(ko.trFormat('CPU 0\u2013{0}% (one core)', 125), 'CPU 0-125%(코어 1개 기준)');
  const label = (language) => loader({ global: { isIOS: false } }, {
    '../i18n/ko': i18n(language),
    '../native/local-llm': { LOCAL_MODEL: { id: 'q', label: 'Qwen' }, isLocalModelReady: () => true, isLocalModelSupported: () => true },
    '../native/openai-chat': { isVeniceApiBaseUrl: () => false },
  })('app/assistant/models.ts').assistantModelLabel;
  assert.deepEqual(['openai-compatible', 'qwen', 'auto'].map(label('ko')), ['OpenAI 호환', 'Qwen(휴대폰 내장)', '자동']);
  assert.deepEqual(['openai-compatible', 'qwen', 'auto'].map(label('en')), ['OpenAI-compatible', 'Qwen (on-phone)', 'Auto']);
});

test('the iPhone resource sample\'s status reads in Korean, and as the original English', () => {
  const status = (language) => loader({ FaceclawResourceUsage: { sample: () => JSON.stringify({
    atMs: 1, footprintKb: 85 * 1024, footprintPeakKb: 96 * 1024, availableKb: 2048 * 1024, thermalState: 0, lowPower: true,
  }) } }, { '../i18n/ko': i18n(language) })('app/native/resource-usage.ios.ts').sampleResourceUsage().status;
  assert.equal(status('ko'), '한도 2.1G · 최고 96M · 발열 정상 · 저전력 모드');
  assert.equal(status('en'), 'limit 2.1G · peak 96M · thermal nominal · Low Power Mode');
});

test('the resource usage page paints in Korean inside the window, and as the original English', () => {
  const preview = require('../scripts/render-fork-preview.cjs');
  const view = { width: 576, height: 288, padding: { left: 8, right: 8, top: 8, bottom: 8 } };
  const paint = (language) => {
    const env = preview.createEnv(preview.REPO_ROOT, { language, overrides: {
      'native/resource-usage': {
        MEMORY_SERIES: ['footprint', 'resident', 'malloc'],
        formatMb: (mb) => `${mb}M`,
        sampleResourceUsage: () => ({ atMs: 1000, cpuMs: 0, threads: 47, memoryMb: [85, 378, 22], status: '' }),
      },
    } });
    const { GrayImage } = env.load('app/graphics/image.ts');
    const { ResourceUsageLayer } = env.load('app/apps/developer/resource-usage.ts');
    const rows = [];
    const drawText = GrayImage.prototype.drawText;
    GrayImage.prototype.drawText = function(font, x, y, value, level) {
      if (value) rows.push({ value, right: x + font.measureText(value) });
      return drawText.call(this, font, x, y, value, level);
    };
    const layer = new ResourceUsageLayer('developer', () => {});
    try {
      layer.paint({ stack: { getBaseSize: () => view } });
    } finally {
      GrayImage.prototype.drawText = drawText;
      layer.onRemoved();
    }
    return rows;
  };
  const ko = paint('ko'), en = paint('en');
  const text = (rows) => rows.map(({ value }) => value);
  assert.deepEqual(text(ko).filter((value) => /[A-Za-z]{2}/.test(value.replace(/CPU|malloc/g, ''))), [], text(ko).join('|'));
  assert.ok(text(ko).includes('리소스 사용량 - 최근 1분') && text(ko).includes('지금'), text(ko).join('|'));
  for (const row of ko) assert.ok(row.right <= view.width - view.padding.right, row.value);
  assert.ok(text(en).includes('Resource usage \u2014 last minute') && text(en).includes('now') && text(en).includes('CPU 0\u2013125% (one core)'), text(en).join('|'));
});
