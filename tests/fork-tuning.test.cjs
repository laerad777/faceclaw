const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
// The preview renderer's environment: this checkout's drawing code with the
// native boundary replaced (see scripts/render-fork-preview.cjs), Korean by default.
const preview = require('../scripts/render-fork-preview.cjs');

function load(file, dependencies) {
  const context = {
    exports: {},
    console,
    require: (name) => {
      assert.ok(name in dependencies, `unexpected import ${name} from ${file}`);
      return dependencies[name];
    },
  };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText, context);
  return context.exports;
}

function settingsStore(initial = new Map()) {
  return {
    onSettingsStoreChanged() {},
    getStringSetting: (key, fallback) => initial.get(key) ?? fallback,
    setStringSetting: (key, value) => initial.set(key, value),
    getBooleanSetting: (key, fallback) => initial.get(key) ?? fallback,
    setBooleanSetting: (key, value) => initial.set(key, value),
  };
}

test('speech language defaults to Korean and is a stored choice', () => {
  const store = new Map();
  const { resolveSpeechLanguage, SPEECH_LANGUAGES } = load('app/ui/speech-language.ts', {
    '../native/settings-store': settingsStore(store),
  });
  assert.equal(resolveSpeechLanguage(), 'ko');
  assert.equal(SPEECH_LANGUAGES.ko, 'Korean');
  assert.equal(SPEECH_LANGUAGES[''], 'Auto-detect');
  store.set('voice.speechLanguage', '');
  assert.equal(resolveSpeechLanguage(), '', 'Auto-detect is a choice of its own');
  store.set('voice.speechLanguage', 'xx');
  assert.equal(resolveSpeechLanguage(), 'ko', 'an unknown stored code reads as Korean');
});

test('the glasses Settings rows for the display and speech languages store the keys the app reads', () => {
  const env = preview.createEnv(preview.REPO_ROOT);
  const { uiLanguageSetting, speechLanguageSetting } = env.load('app/ui/dashboard/fork-settings.ts');
  const { tr, uiLanguage } = env.load('app/i18n/ko.ts');
  assert.equal(uiLanguageSetting.get(), 'ko');
  assert.deepEqual([...uiLanguageSetting.values].map((value) => uiLanguageSetting.displayValue(value)), ['한국어', 'English']);
  uiLanguageSetting.set('en');
  assert.equal(uiLanguage(), 'en');
  assert.equal(tr('Settings'), 'Settings', 'English shows the source');
  uiLanguageSetting.set('ko');
  assert.equal(tr('Settings'), '설정');
  assert.equal(speechLanguageSetting.get(), 'ko');
  speechLanguageSetting.set('en');
  assert.equal(env.store.get('voice.speechLanguage'), 'en');
  assert.equal(env.load('app/ui/speech-language.ts').resolveSpeechLanguage(), 'en');
});

test('unset launcher visibility offers only the daily apps, and a stored set replaces it', () => {
  const store = new Map();
  const api = load('app/apps/launcher/app-visibility.ts', {
    '../../native/settings-store': settingsStore(store),
    '../app-definition': {},
  });
  assert.deepEqual([...api.CORE_APP_IDS], ['ai-chat', 'notifications', 'glanceboard', 'navigate', 'music', 'terminal', 'evenhub']);
  const apps = [
    { appId: 'launcher', showInLauncher: false },
    { appId: 'ai-chat' },
    { appId: 'blocks' },
    { appId: 'nightscout' },
    { appId: 'navigate', isSupported: () => false },
    { appId: 'music' },
  ];
  assert.deepEqual(api.visibleLauncherApps(apps).map((app) => app.appId), ['ai-chat', 'music']);
  api.setAppShown('blocks', true);
  assert.deepEqual(JSON.parse(store.get('launcher.visibleApps')), [
    'ai-chat', 'blocks', 'evenhub', 'glanceboard', 'music', 'navigate', 'notifications', 'terminal',
  ]);
  assert.deepEqual(api.visibleLauncherApps(apps).map((app) => app.appId), ['ai-chat', 'blocks', 'music']);
  api.setAppShown('ai-chat', false);
  assert.equal(api.visibleLauncherApps(apps).some((app) => app.appId === 'ai-chat'), false);
});

test('a hidden app does not boot until Settings shows it', () => {
  const store = new Map();
  const listeners = [];
  const api = load('app/apps/launcher/app-visibility.ts', {
    '../../native/settings-store': {
      ...settingsStore(store),
      onSettingsStoreChanged: (listener) => listeners.push(listener),
    },
    '../app-definition': {},
  });
  const booted = [];
  const apps = [
    { appId: 'launcher', showInLauncher: false, boot() { booted.push('launcher'); } },
    { appId: 'ai-chat', boot() { booted.push('ai-chat'); } },
    { appId: 'blocks', boot() { booted.push('blocks'); } },
  ];
  api.bootVisibleApps(apps, (app) => app.boot());
  assert.deepEqual(booted, ['launcher', 'ai-chat']);
  api.setAppShown('blocks', true);
  listeners.forEach((listener) => listener('launcher.visibleApps'));
  assert.deepEqual(booted, ['launcher', 'ai-chat', 'blocks']);
  listeners.forEach((listener) => listener('launcher.visibleApps'));
  assert.deepEqual(booted, ['launcher', 'ai-chat', 'blocks'], 'showing it again does not boot twice');
});

test('the assistant and translator prompts answer in Korean, and Hangul syllables the glasses font covers stay in the samples', () => {
  const prompts = fs.readFileSync(path.join(__dirname, '../app/prompts.ts'), 'utf8');
  assert.match(prompts, /Reply in Korean \(Hangul\)/);
  assert.match(prompts, /fluent Korean \(Hangul\)/);
  assert.doesNotMatch(prompts, /fluent English/);
  const sample = '안녕하세요세계한국어';
  // Source Han Sans SC Light bundled for the glasses maps 2780 Hangul syllables
  // (verified against the LVGL cmap at mmap base 0x80100000). Jamo and these
  // punctuation marks are absent, so UI copy must not use them.
  const absent = ['ㅎ', 'ㅏ', '·', '…', '—', '‘', '’'];
  for (const ch of sample) assert.equal(absent.includes(ch), false);
  for (const ch of absent) assert.equal(sample.includes(ch), false);
});

test('cloud captures use the speech-language setting on both phone hosts', () => {
  const android = fs.readFileSync(path.join(__dirname, '../app/g2/dashboard-controller.ts'), 'utf8');
  const ios = fs.readFileSync(path.join(__dirname, '../app/g2/ios-preview-controller.ts'), 'utf8');
  for (const source of [android, ios]) {
    assert.match(source, /resolveSpeechLanguage\(\)/);
  }
  const menus = fs.readFileSync(path.join(__dirname, '../app/ui/dashboard/settings-menus.ts'), 'utf8');
  assert.match(menus, /enumSettingMenuItem\(speechLanguageSetting\)/);
  assert.match(menus, /label: "Apps"/);
});

test('Korean copy is one table: known strings translate, unknown strings stay English', () => {
  const { tr, uiLanguage } = load('app/i18n/ko.ts', { '../native/settings-store': settingsStore(new Map()) });
  assert.equal(uiLanguage(), 'ko');
  assert.equal(tr('Settings'), '설정');
  assert.equal(tr('AI Chat'), 'AI 채팅');
  assert.equal(tr('EvenHub'), 'EvenHub', 'brand names stay as written');
  assert.equal(tr('Not in the table'), 'Not in the table');
});

test('Korean copy uses only Hangul syllables the bundled glasses font maps', () => {
  const source = fs.readFileSync(path.join(__dirname, '../app/i18n/ko.ts'), 'utf8');
  const hangul = source.match(/[\uAC00-\uD7A3]/g) ?? [];
  const font = hangulCoverage();
  const missing = hangul.filter((ch) => !font.has(ch.codePointAt(0)));
  assert.deepEqual(missing, []);
  assert.equal(/[\u1100-\u11FF\u00B7\u2026\u2014\u2018\u2019]/.test(source), false);
});

function hangulCoverage() {
  const bytes = fs.readFileSync(path.join(__dirname, '../app/fonts/source-han-sans/SourceHanSansSC-Light-20.lvgl.bin'));
  const base = 0x80100000;
  const u16 = (o) => bytes[o] | (bytes[o + 1] << 8);
  const u32 = (o) => (u16(o) | (u16(o + 2) << 16)) >>> 0;
  const descriptor = (u32(0x34) >>> 0) - base;
  const cmaps = (u32(descriptor + 8) >>> 0) - base;
  const cmapCount = u16(descriptor + 18) & 0x1ff;
  const covered = new Set();
  for (let i = 0; i < cmapCount; i++) {
    const address = cmaps + i * 20;
    const start = u32(address);
    const length = u16(address + 4);
    const listPointer = u32(address + 8);
    const listLength = u16(address + 16);
    const type = bytes[address + 18];
    const count = type === 2 || type === 0 ? length : listLength;
    const list = type === 3 || type === 1 ? (listPointer >>> 0) - base : -1;
    for (let index = 0; index < count; index++) {
      const codePoint = start + (list < 0 ? index : u16(list + index * 2));
      if (codePoint >= 0xac00 && codePoint <= 0xd7a3) covered.add(codePoint);
    }
  }
  return covered;
}

test('the launcher uses one row while seven or fewer apps are shown', () => {
  const { launcherColumns } = load('app/apps/launcher/launcher-app.ts', {
    '../../graphics/ui-fonts': {}, '../../graphics/textwrap': {}, '../../graphics/display-list': {},
    '../../graphics/glyph-wire': {}, '../../graphics/image': {}, '../../graphics/plane': {}, '../../graphics/icons': {},
    '../../ui/gestures': {}, '../../ui/layers': {}, '../../ui/menu': {}, '../../ui/menu-animation-pref': {},
    '../../ui/menu-core': {}, '../../ui/window-menu': {}, '../../ui/dashboard-settings': {},
    '../../ui/shell/in-process-window': {}, '../../ui/shell/shell': { shell: {} },
    '../../ui/icon-grid': { IconGrid: class {}, iconGridIconSize() {}, iconGridRowHeight() {} },
    './launcher-folders': {}, './folder-transition': {}, '../../i18n/ko': require('./helpers/i18n.cjs').englishCopy,
  });
  assert.equal(launcherColumns(7), 7);
  assert.equal(launcherColumns(8), 5);
  assert.equal(launcherColumns(0), 1);
});

function litPixels(image, box = { x: 0, y: 0, width: image.width, height: image.height }) {
  const pixels = image.withDrawsBaked().pixels;
  let lit = 0;
  for (let y = box.y; y < box.y + box.height; y++) {
    for (let x = box.x; x < box.x + box.width; x++) if (pixels[y * image.width + x] > 1) lit++;
  }
  return lit;
}

test('Hangul draws from the bundled LVGL font on the UI faces, scaled to the face and on its baseline', () => {
  const env = preview.createEnv(preview.REPO_ROOT);
  const { GrayImage } = env.load('app/graphics/image.ts');
  const { hangulGlyph, isHangulCodePoint } = env.load('app/graphics/hangul-glyphs.ts');
  const glyph = hangulGlyph('설'.codePointAt(0), 16);
  assert.ok(glyph.coverage.some((level) => level > 0));
  assert.ok(Math.abs(glyph.advance - 14.7) < 0.01, `advance ${glyph.advance}`);
  assert.ok(glyph.bbxHeight <= 16 && glyph.bbxWidth <= 16, 'scaled to the 16px em');
  assert.equal(hangulGlyph('A'.codePointAt(0), 16), undefined, 'Latin stays with the face');
  assert.ok(hangulGlyph('ㅎ'.codePointAt(0), 16).coverage, 'KS X 1001 compatibility jamo are in the font too');
  assert.equal(isHangulCodePoint(0x1100), true);
  assert.equal(hangulGlyph(0x1100, 16), undefined, 'conjoining jamo the font lacks fall through to the face');
  // Through BdfFont (a Terminus face, which has no Hangul): real glyphs, not its default char.
  const font = env.small;
  const fallback = font.getGlyph(0xfffe);
  for (const ch of '설정더블탭뒤로') {
    const drawn = font.getGlyph(ch.codePointAt(0));
    assert.notEqual(drawn, fallback, `${ch} is not the default char`);
    assert.ok(drawn.coverage, `${ch} is an antialiased Hangul raster`);
  }
  const image = new GrayImage(200, 24, 0);
  font.drawText(image, 0, 2, '설정', 255);
  assert.ok(litPixels(image) > 60, 'the syllables leave ink');
  assert.ok(Math.ceil(font.measureText('설정')) <= 30);
});

test('the Korean launcher draws every label in one row of cells, unclipped and inked', () => {
  const env = preview.createEnv(preview.REPO_ROOT);
  const { truncateText } = env.load('app/graphics/textwrap.ts');
  const { tr } = env.load('app/i18n/ko.ts');
  const { image, apps } = preview.renderLauncher(env);
  assert.deepEqual(apps.map((app) => app.appId).sort(), ['ai-chat', 'evenhub', 'glanceboard', 'music', 'navigate', 'notifications', 'terminal']);
  // Seven columns across the 576px window's content (8px padding each side); IconGrid leaves 8px of each cell to the label's margins.
  const labelRoom = Math.floor((576 - 16) / 7) - 8;
  for (const app of apps) {
    const label = tr(app.title);
    assert.equal(truncateText(env.small, label, labelRoom), label, `${label} fits its cell`);
  }
  // Every cell's label band (under its icon) has ink, Hangul included.
  const cellWidth = (576 - 16) / 7;
  for (let column = 0; column < 7; column++) {
    const box = { x: Math.round(8 + column * cellWidth + 4), y: 52, width: Math.floor(cellWidth) - 8, height: 20 };
    assert.ok(litPixels(image, box) > 20, `label ${column} (${tr(apps[column].title)}) is drawn`);
  }
  assert.equal(litPixels(image, { x: 1, y: 90, width: 574, height: 190 }), 0, 'a single row (inside the window frame)');
});

test('the system menu offers Settings and its footer reads in Korean', () => {
  const env = preview.createEnv(preview.REPO_ROOT);
  const { trHints, tr } = env.load('app/i18n/ko.ts');
  const { GESTURE_DOUBLE_CLICK, GESTURE_SHORT_THEN_LONG_PRESS, gestureHints } = env.load('app/ui/gestures.ts');
  assert.equal(trHints(gestureHints([[GESTURE_DOUBLE_CLICK, 'back']])), '더블탭 뒤로');
  assert.equal(trHints(gestureHints([[GESTURE_DOUBLE_CLICK, 'back'], [GESTURE_SHORT_THEN_LONG_PRESS, 'app menu']])), '더블탭 뒤로   탭 후 길게 앱 메뉴');
  assert.equal(tr('Settings'), '설정');
  const { image, labels } = preview.renderSystemMenu(env);
  assert.ok(labels.includes('Settings'));
  assert.ok(litPixels(image) > 1000);
  env.store.set('ui.language', 'en');
  assert.equal(trHints(gestureHints([[GESTURE_DOUBLE_CLICK, 'back']])), `${GESTURE_DOUBLE_CLICK} back`, 'English shows the glyphs');
});

test('the Korean HUD screens light at most a quarter of the window', () => {
  const env = preview.createEnv(preview.REPO_ROOT);
  const screens = {
    launcher: preview.renderLauncher(env).image,
    settings: preview.renderSettings(env, { section: 'Input & language', openRight: true }).image,
    'system menu': preview.renderSystemMenu(env).image,
  };
  for (const [name, image] of Object.entries(screens)) {
    const share = litPixels(image) / (image.width * image.height);
    assert.ok(share <= 0.25, `${name} lights ${(share * 100).toFixed(1)}% of its pixels`);
  }
});
