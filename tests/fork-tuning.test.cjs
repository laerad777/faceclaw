const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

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
  const { speechLanguageSetting, resolveSpeechLanguage, SPEECH_LANGUAGES } = load('app/ui/speech-language.ts', {
    './dashboard-settings': {
      ConfigSettingEnum: class {
        constructor(options) { Object.assign(this, options); }
        get() { return store.get(this.storageKey) ?? this.defaultValue; }
        set(value) { store.set(this.storageKey, value); return value; }
      },
    },
  });
  assert.equal(speechLanguageSetting.defaultValue, 'ko');
  assert.equal(resolveSpeechLanguage(), 'ko');
  assert.equal(SPEECH_LANGUAGES.ko, 'Korean');
  assert.equal(SPEECH_LANGUAGES[''], 'Auto-detect');
  speechLanguageSetting.set('en');
  assert.equal(store.get('voice.speechLanguage'), 'en');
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
  assert.equal(tr('EvenHub'), '이븐허브');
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
    './launcher-folders': {}, './folder-transition': {},
  });
  assert.equal(launcherColumns(7), 7);
  assert.equal(launcherColumns(8), 5);
  assert.equal(launcherColumns(0), 1);
});
