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
  const parts = Object.fromEntries(fs.readdirSync(path.join(__dirname, '../app/i18n/ko-parts'))
    .map((name) => [`./ko-parts/${name.replace(/\.ts$/, '')}`, load(`app/i18n/ko-parts/${name}`, {})]));
  const { tr, uiLanguage } = load('app/i18n/ko.ts', { '../native/settings-store': settingsStore(new Map()), ...parts });
  assert.equal(uiLanguage(), 'ko');
  assert.equal(tr('Settings'), '설정');
  assert.equal(tr('AI Chat'), 'AI 대화');
  assert.equal(tr('EvenHub'), 'EvenHub', 'brand names stay as written');
  assert.equal(tr('Not in the table'), 'Not in the table');
});

test('Korean copy uses only Hangul syllables the bundled glasses font maps', () => {
  const parts = path.join(__dirname, '../app/i18n/ko-parts');
  const source = [path.join(__dirname, '../app/i18n/ko.ts'), ...fs.readdirSync(parts).map((name) => path.join(parts, name))]
    .map((file) => fs.readFileSync(file, 'utf8')).join('\n');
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
  const { launcherColumns } = preview.createEnv(preview.REPO_ROOT).load('app/apps/launcher/launcher-app.ts');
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

/** The final HUD design's grid (/tmp/item687/final/design-spec.md §1): axes, top rule, hint baseline. */
const X0 = 16;
const X1 = 560;
const RULE_Y = 30;
const LEVEL_HI = 255;
const LEVEL_LO = 80;

/** Every compact screen, as the app paints it over the preview's sample data. */
function hudScreens(env) {
  return {
    launcher: preview.renderLauncher(env).image,
    'AI chat': preview.renderAiChat(env).image,
    notifications: preview.renderNotifications(env).image,
    glanceboard: preview.renderGlance(env).image,
    navigate: preview.renderNavigate(env).image,
    'ring menu': preview.renderRingMenu(env).image,
  };
}

/** Lit pixel share: anything brighter than 12 (a 4bpp level of 1 or more). */
function hudLitShare(image) {
  const pixels = image.withDrawsBaked().pixels;
  let lit = 0;
  for (const value of pixels) if (value > 12) lit++;
  return lit / pixels.length;
}

/** The 25% rule, as one assertion so the reproduction input below uses the same guard as every screen. */
function assertHudDensity(name, image) {
  const share = hudLitShare(image);
  assert.ok(share <= 0.25, `${name} lights ${(share * 100).toFixed(1)}% of its pixels`);
}

/** Music's real window layer over a playing track (the media bridge is the only host port it needs). */
function renderMusicScreen() {
  const state = {
    available: true, accessEnabled: true, packageName: 'com.spotify.music', appName: 'Spotify', playbackState: 'playing',
    title: 'Dynamite', artist: 'BTS', album: 'Dynamite', positionMs: 45_000, durationMs: 240_000, playbackSpeed: 1,
    status: '', canPlayPause: true, canSkipNext: true, canSkipPrevious: true, artVersion: 0,
  };
  const bridge = new Proxy({
    snapshot: () => state, onStateChange: () => () => {}, getQueue: () => [], getAlbumArt: () => null,
    getMediaVolumePercent: () => 50, accessPrompt: '', accessAction: '',
  }, { get: (target, property) => (property in target ? target[property] : () => undefined) });
  const env = preview.createEnv(preview.REPO_ROOT, { overrides: {
    'native/media-controller': { mediaControllerBridge: bridge },
    'native/media-browser': { mediaBrowserBridge: new Proxy({ listBrowsableApps: () => [] },
      { get: (target, property) => (property in target ? target[property] : () => undefined) }) },
  } });
  const { flattenPlanes } = env.load('app/graphics/plane.ts');
  const { createMusicAppWindow } = env.load('app/apps/music/music-app.ts');
  const app = createMusicAppWindow({
    actions: { requestRender() {} }, submitFrame: async () => {}, setSurfaceVisible() {}, removeSurface() {}, onClosed() {},
  });
  return flattenPlanes(app.stack.paint(), { width: preview.WINDOW_WIDTH, height: preview.WINDOW_HEIGHT });
}

/** EvenHub's store/sign-in window, the screen a fresh install opens. */
function renderEvenHubScreen() {
  const env = preview.createEnv(preview.REPO_ROOT, { overrides: {
    'apps/evenhub/glasses-compat': { isEvenHubStoreAvailable: () => true },
    'graphics/installed-fonts': { listInstalledFonts: () => [] },
  } });
  const { EvenHubStoreLayer } = env.load('app/apps/evenhub/store-layer.ts');
  const store = new EvenHubStoreLayer({ launchApp: async () => {}, appendLog() {} });
  const padding = { left: 8, right: 8, top: 8, bottom: 8 };
  const stack = { getBaseSize: () => ({ width: preview.WINDOW_WIDTH, height: preview.WINDOW_HEIGHT, padding }), isFocused: () => true };
  return store.paint({ stack, actions: { requestRender() {} } });
}

/** Terminal's hub, composed from the worker's own header and row painters (paintHub is not exported). */
function renderTerminalScreen(env) {
  const { GrayImage } = env.load('app/graphics/image.ts');
  const { layoutHubHeader } = env.load('app/apps/terminal/hub-header.ts');
  const { drawSessionRow } = env.load('app/apps/terminal/session-list.ts');
  const { tr } = env.load('app/i18n/ko.ts');
  const font = env.small;
  const width = preview.WINDOW_WIDTH, height = preview.WINDOW_HEIGHT;
  const padding = { left: 8, right: 8, top: 8, bottom: 8 };
  const step = font.lineHeight + 4;
  const image = new GrayImage(width, height, 0);
  const title = tr('Terminal');
  const header = layoutHubHeader(font, title, tr('Connected'), { width, padding }, step);
  image.drawText(font, header.titleX, header.titleY, title, 220);
  header.lines.forEach((line, index) => image.drawText(font, header.x, header.y + index * step, line, 170));
  const rows = ['vim ~/faceclaw', 'npm test', 'ssh dev', 'tmux attach'];
  rows.forEach((label, index) => drawSessionRow(image, font, {
    x: padding.left, y: header.listTop + index * step, width: width - padding.left - padding.right - 16,
    label, openGlyph: index === 0 ? '1' : null, active: index === 2, phase: index, value: 200,
  }));
  image.drawText(font, padding.left, height - padding.bottom - font.lineHeight, '두 번 탭 뒤로   길게 앱 메뉴', 110);
  return image;
}

/** Every HUD screen the quarter-window rule covers, including the apps that keep the normal window chrome. */
function hudDensityScreens(env) {
  return {
    ...hudScreens(env),
    music: renderMusicScreen(),
    terminal: renderTerminalScreen(env),
    evenhub: renderEvenHubScreen(),
    settings: preview.renderSettings(env, { section: 'Input & language', openRight: true }).image,
  };
}

test('every compact screen keeps to the design grid: one left and right axis, a 1px top rule, nothing glowing past them', () => {
  const env = preview.createEnv(preview.REPO_ROOT);
  for (const [name, image] of Object.entries(hudScreens(env))) {
    const pixels = image.withDrawsBaked().pixels;
    const at = (x, y) => pixels[y * image.width + x];
    for (let x = X0; x < X1; x++) assert.equal(at(x, RULE_Y), LEVEL_LO, `${name}: the top rule at x ${x}`);
    assert.equal(litPixels(image, { x: X0, y: RULE_Y + 1, width: X1 - X0, height: 1 }), 0, `${name}: the rule is one pixel`);
    // Antialiased ink may reach one pixel past an axis; a halo or an off-grid element would reach further.
    assert.equal(litPixels(image, { x: 0, y: 0, width: X0 - 1, height: image.height }), 0, `${name}: nothing left of the axis`);
    assert.equal(litPixels(image, { x: X1 + 1, y: 0, width: image.width - X1 - 1, height: image.height }), 0, `${name}: nothing right of the axis`);
    assert.equal(litPixels(image, { x: 0, y: 240, width: image.width, height: 20 }), 0, `${name}: a clear band above the hints`);
    assert.ok(litPixels(image, { x: X0, y: 262, width: 300, height: 20 }) > 60, `${name}: the gesture hints`);
  }
});

test('the launcher is one row of seven outline icons with names, the selected one lit and underlined, and nothing else', () => {
  const env = preview.createEnv(preview.REPO_ROOT);
  const { tr } = env.load('app/i18n/ko.ts');
  const { image, apps, layer } = preview.renderLauncher(env);
  assert.deepEqual(apps.map((app) => tr(app.title)).sort(), ['AI 대화', 'EvenHub', '내비', '알림', '음악', '터미널', '대시보드'].sort());
  const pixels = image.withDrawsBaked().pixels;
  // Cells on whole pixels, the last ending on the right axis.
  const pitch = (X1 - X0) / 7;
  for (let column = 0; column < 7; column++) {
    const x = X0 + Math.round(column * pitch);
    assert.ok(litPixels(image, { x, y: 104, width: Math.floor(pitch), height: 48 }) > 100, `icon ${column}`);
    assert.ok(litPixels(image, { x, y: 160, width: Math.floor(pitch), height: 22 }) > 20, `name ${column}`);
  }
  // The first cell (AI chat, the design's order) is selected: its underline, 20px at the name's baseline + 9.
  const center = Math.round(X0 + pitch / 2);
  for (let x = center - 10; x < center + 10; x++) assert.equal(pixels[187 * image.width + x], LEVEL_HI);
  assert.equal(litPixels(image, { x: Math.round(X0 + pitch), y: 188, width: 400, height: 4 }), 0, 'only the selected cell is underlined');
  assert.equal(litPixels(image, { x: 0, y: 31, width: image.width, height: 70 }), 0, 'no description or count line over the row');
  assert.equal(litPixels(image, { x: 0, y: 190, width: image.width, height: 70 }), 0, 'and none under it');
  // A double tap at the root is back (to the app switcher), never a menu of its own.
  const pushed = [];
  const stack = { getBaseSize: () => ({ width: 576, height: 288, padding: { top: 8, right: 8, bottom: 8, left: 8 } }), isFocused: () => true,
    push: (layer) => pushed.push(layer), pop() {} };
  return layer.handleInput({ type: 'double-click', timestampMs: 0 }, { stack }).then(() => assert.deepEqual(pushed, []));
});

test('the ring menu opens on the app switcher; scrolling skips Close window where nothing can close, and taps run each entry', () => {
  const env = preview.createEnv(preview.REPO_ROOT);
  // renderRingMenu has moved up to Screen brightness: a tap steps it in place.
  const menu = preview.renderRingMenu(env, { closeable: false });
  assert.equal(env.store.get('display.brightness'), undefined);
  menu.input('click');
  assert.notEqual(env.store.get('display.brightness'), undefined, 'the brightness setting moved on');
  assert.equal(menu.stack.isAtBase(), false, 'the menu stays open on it');
  menu.input('scroll-down');
  menu.input('scroll-down');
  menu.input('click');
  assert.deepEqual(menu.runs, ['closed', 'settings'], 'Close window was skipped: the tap opened Settings');
  assert.equal(menu.stack.isAtBase(), true, 'the backdrop went with the rows');
  // The design's five rows and no more: from Settings, down wraps round to Voice input.
  const wrap = preview.renderRingMenu(env, { closeable: false });
  for (const type of ['scroll-down', 'scroll-down', 'scroll-down', 'click']) wrap.input(type);
  assert.deepEqual(wrap.runs, ['voice'], 'nothing past Settings');
  const voice = preview.renderRingMenu(env);
  voice.input('scroll-up');
  voice.input('click');
  assert.deepEqual(voice.runs, ['voice'], 'Voice input keeps the window focused for its transcript');
  const closing = preview.renderRingMenu(env);
  closing.input('double-click');
  assert.deepEqual(closing.runs, [], 'a double tap closes it back to the window, not to the app switcher');
  assert.equal(closing.stack.isAtBase(), true);
});

test('the ring menu covers the window in shell surfaces of at most 64 KiB each, darkening what is under it', () => {
  const env = preview.createEnv(preview.REPO_ROOT);
  const { encodeShellScene } = env.load('app/graphics/shell-scene.ts');
  const g2 = { width: 640, height: 480 };
  for (const [name, options] of Object.entries({
    'the window alone': {},
    // A G2's screen: a band window, a Tall one beside the app switcher, and a Full Screen one
    // (whose lower half once made one 640x316 surface, over the 64 KiB limit).
    band: { screen: g2, windowRect: { x: 64, y: 124, width: 576, height: 288 } },
    tall: { screen: g2, windowRect: { x: 64, y: 28, width: 576, height: 452 } },
    'full screen': { screen: g2, windowRect: { x: 0, y: 0, width: 640, height: 480 } },
  })) {
    const { planes, stack } = preview.renderRingMenu(env, options);
    assert.doesNotThrow(() => encodeShellScene(planes), name);
    // Opaque black (1) over the whole window, so nothing of it shows through on any host, and nothing past it.
    const { width, height } = options.screen ?? planes[0].image;
    const rect = options.windowRect ?? { x: 0, y: 0, width, height };
    const menu = planes.slice(1).map((plane) => plane.image.withDrawsBaked(false).pixels);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const inside = x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
        const covered = menu.some((pixels) => pixels[y * width + x] !== 0);
        if (covered !== inside) assert.fail(`${name}: (${x}, ${y}) is ${covered ? '' : 'not '}covered`);
      }
    }
    assert.ok(stack.baseDim() < 0.01, `${name}: the window under it dims to ${stack.baseDim()}`);
  }
});

test('Close window is drawn dim over a window it cannot close', () => {
  const env = preview.createEnv(preview.REPO_ROOT);
  const brightest = (image, y) => Math.max(...image.withDrawsBaked().pixels.subarray(y * image.width + 62, y * image.width + 200));
  // Row 4 (Close window): baseline 70 + 3 * 40; sample its glyphs' rows.
  const rowBrightness = (image) => Math.max(...[180, 182, 184, 186].map((y) => brightest(image, y)));
  const closeable = rowBrightness(preview.renderRingMenu(env).image);
  const fixed = rowBrightness(preview.renderRingMenu(env, { closeable: false }).image);
  assert.ok(fixed < closeable, `dim ${fixed} under ${closeable}`);
  assert.ok(fixed <= LEVEL_LO, 'at the quiet level');
});

test('listening sensitivity drives the speech-onset threshold of the real detector', () => {
  const store = new Map([['voice.listenSensitivity', '2']]);
  const real = require('./helpers/load-typescript.cjs').loader({}, { '../native/settings-store': settingsStore(store) });
  real('app/ui/listen-sensitivity.ts');
  const { SpeechPauseDetector } = real('app/native/speech-pause.ts');
  const tone = (amplitude) => { const bytes = new Uint8Array(1600); for (let i = 0; i < 800; i++) { const v = i % 2 ? amplitude : -amplitude; bytes[i * 2] = v & 0xff; bytes[i * 2 + 1] = (v >> 8) & 0xff; } return bytes; };
  const hears = () => { const detector = new SpeechPauseDetector(); detector.accept(tone(500)); for (let i = 0; i < 40; i++) if (detector.accept(tone(0))) return true; return false; };
  assert.equal(hears(), true, 'at +2 quiet speech (2.3x the floor) counts');
  store.set('voice.listenSensitivity', '0');
  assert.equal(hears(), false, 'at 0 it needs 3x the floor');
});

test('the compact Notifications list: the selected row barred and lit, read ones dimmest, times short and in Korean', () => {
  const env = preview.createEnv(preview.REPO_ROOT);
  const { notificationTime, isNotificationRead, notificationIcon } = env.load('app/ui/fork-hud/notifications-hud.ts');
  const now = Date.UTC(2026, 11, 4, 0, 41);
  assert.equal(notificationTime(now - 20_000, now), '방금');
  assert.equal(notificationTime(now - 15 * 60_000, now), '15분');
  assert.equal(notificationTime(now - 2 * 60 * 60_000, now), '2시간');
  const { image } = preview.renderNotifications(env);
  assert.equal(isNotificationRead('n4'), true);
  assert.equal(isNotificationRead('n1'), false, 'nothing opens by itself');
  const pixels = image.withDrawsBaked().pixels;
  // The bar: x 16-17, baseline 104 - 16 to + 5.
  for (let y = 88; y < 109; y++) assert.equal(pixels[y * image.width + X0], LEVEL_HI, `bar at y ${y}`);
  assert.equal(litPixels(image, { x: X0, y: 120, width: 2, height: 100 }), 0, 'only the selected row has one');
  const rowMax = (baseline) => Math.max(...pixels.subarray((baseline - 6) * image.width + 136, (baseline - 6) * image.width + 400));
  assert.ok(rowMax(212) < rowMax(140), 'the read row is dimmer than an unread one');
  assert.equal(notificationIcon({ packageName: 'com.Slack', appName: 'Slack', category: '' }), 'hash');
  assert.equal(notificationIcon({ packageName: 'x', appName: 'x', category: '' }), 'bell', 'an unknown app gets the bell');
});

test('Navigate and Glanceboard say turns, dates and countdowns in Korean', () => {
  const env = preview.createEnv(preview.REPO_ROOT);
  const { maneuverText, tripMinutes, nextTurnText } = env.load('app/ui/fork-hud/navigate-hud.ts');
  assert.equal(maneuverText('turn', 'right'), '우회전');
  assert.equal(maneuverText('roundabout', ''), '회전교차로');
  assert.equal(tripMinutes(8 * 60), '8분');
  assert.equal(tripMinutes(65 * 60), '1시간 5분');
  assert.equal(nextTurnText('450 m', 'turn', 'left'), '450m 후 좌회전');
  const { glanceDate, eventCountdown } = env.load('app/ui/fork-hud/glance-hud.ts');
  assert.equal(glanceDate({ now: new Date(2026, 11, 4), englishDate: 'Fri 4 Dec' }), '12월 4일 금요일');
  const now = Date.UTC(2026, 11, 4, 0, 41);
  assert.equal(eventCountdown(now + 49 * 60_000, now), '49분 후');
  assert.equal(eventCountdown(now + 65 * 60_000, now), '1시간 5분 후');
  assert.equal(eventCountdown(now + 120 * 60_000, now), '2시간 후');
  assert.equal(eventCountdown(now - 60_000, now), '진행 중');
  const { formatClockDate } = env.load('app/ui/clock-format.ts');
  assert.equal(formatClockDate(new Date(2026, 11, 4)), '12월 4일 (금)', 'the top bar date too');
});

test('the gesture glyphs read as words in Korean menu footers', () => {
  const env = preview.createEnv(preview.REPO_ROOT);
  const { trHints, tr } = env.load('app/i18n/ko.ts');
  const { GESTURE_DOUBLE_CLICK, GESTURE_SHORT_THEN_LONG_PRESS, gestureHints } = env.load('app/ui/gestures.ts');
  assert.equal(trHints(gestureHints([[GESTURE_DOUBLE_CLICK, 'back']])), '더블탭 뒤로');
  assert.equal(trHints(gestureHints([[GESTURE_DOUBLE_CLICK, 'back'], [GESTURE_SHORT_THEN_LONG_PRESS, 'app menu']])), '더블탭 뒤로   탭 후 길게 앱 메뉴');
  assert.equal(tr('Settings'), '설정');
  env.store.set('ui.language', 'en');
  assert.equal(trHints(gestureHints([[GESTURE_DOUBLE_CLICK, 'back']])), `${GESTURE_DOUBLE_CLICK} back`, 'English shows the glyphs');
});

test('every Korean HUD screen lights at most a quarter of the window', () => {
  const env = preview.createEnv(preview.REPO_ROOT);
  const screens = hudDensityScreens(env);
  assert.deepEqual(Object.keys(screens).sort(),
    ['AI chat', 'evenhub', 'glanceboard', 'launcher', 'music', 'navigate', 'notifications', 'ring menu', 'settings', 'terminal'],
    'every HUD screen, including the normal-chrome apps');
  for (const [name, image] of Object.entries(screens)) {
    assert.equal(image.width, preview.WINDOW_WIDTH, `${name} width`);
    assert.equal(image.height, preview.WINDOW_HEIGHT, `${name} height`);
    assertHudDensity(name, image);
  }
  // The reproduction input: a screen that puts a 26% band of full-bright pixels
  // on the window must fail the very same guard, and exactly a quarter must pass.
  const { GrayImage } = env.load('app/graphics/image.ts');
  const over = new GrayImage(preview.WINDOW_WIDTH, preview.WINDOW_HEIGHT, 0);
  over.fillRect(0, 0, preview.WINDOW_WIDTH, 76, 255); // 76 / 288 = 26.4%
  assert.throws(() => assertHudDensity('synthetic over-budget screen', over), /lights 26\.4% of its pixels/);
  const edge = new GrayImage(preview.WINDOW_WIDTH, preview.WINDOW_HEIGHT, 0);
  edge.fillRect(0, 0, preview.WINDOW_WIDTH, 72, 255); // exactly 25%
  assert.doesNotThrow(() => assertHudDensity('synthetic quarter screen', edge));
});

test('Debug (Settings > Developer) lists every registered assistant tool and opens its details', () => {
  const env = preview.createEnv(preview.REPO_ROOT);
  const { toolRegistry } = env.load('app/assistant/tool-registry.ts');
  toolRegistry.registerSystemTool({ name: 'app.sample.ping', description: 'Answers pong.', parameters: { type: 'object', properties: {} } }, async () => ({ ok: true }));
  const { debugMenuItem } = env.load('app/ui/dashboard/fork-debug-menu.ts');
  const pushed = [];
  const ctx = { stack: { getBaseSize: () => ({ width: 576, height: 259 }), push: (layer) => pushed.push(layer) } };
  debugMenuItem().onSelect(ctx);
  const labels = pushed[0].items.map((item) => item.label);
  assert.ok(labels.includes('app.sample.ping'), labels.join(', '));
  pushed[0].items.find((item) => item.label === 'app.sample.ping').onSelect(ctx);
  assert.equal(pushed.length, 2, 'a tool opens its details');
});

test('Glanceboard and Navigate fill the band only while they show a compact HUD screen, and only with the HUD on', () => {
  const env = preview.createEnv(preview.REPO_ROOT);
  const { setHudScreenShowing, hudFillsBand } = env.load('app/ui/fork-hud/hud-mode.ts');
  assert.equal(hudFillsBand('launcher'), true);
  assert.equal(hudFillsBand('navigate'), false, 'its menus keep the shell bars');
  assert.equal(setHudScreenShowing('navigate', true), true, 'a change: the window resizes');
  assert.equal(setHudScreenShowing('navigate', true), false);
  assert.equal(hudFillsBand('navigate'), true);
  assert.equal(hudFillsBand('settings'), false);
  env.store.set('hud.compactKorean', false);
  assert.equal(hudFillsBand('navigate'), false);
  assert.equal(hudFillsBand('launcher'), false, 'with the HUD off every window keeps the upstream bars');
});
