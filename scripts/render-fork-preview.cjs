#!/usr/bin/env node
// Renders the fork's before/after preview images in docs/fork-preview/ from
// the app's own drawing code: IconGrid (the launcher grid), SettingsPanelLayer
// over the real settings-menus.ts sections, MenuLayer (the system menu), and
// GrayImage text with the bundled fonts. "Before" runs the same code from an
// upstream tree extracted with `git archive` (default
// origin/sync/upstream-20261204) in English; "after" runs this checkout with
// the fork's defaults (Korean, R1 ring, seven core apps).
//
// Text: the default UI face is a TTF that only the phone's native rasterizer
// can draw, so Latin text here uses the bundled Terminus 16 bitmap face (a
// 16px face like the default); Hangul goes through app/graphics/hangul-glyphs.ts
// exactly as on the phone (the bundled Source Han Sans LVGL glyphs, read by
// tests/helpers/lvgl-font.cjs, the host port of the native reader). Icons are
// rasterized by scripts/fork-preview/svg-raster.cjs, the host stand-in for
// the native icon renderer. Output is 1:1 with the glasses' 576x288 window.
//
// The "after" screens run on fixed synthetic data (a clock at 09:41 on
// 2026-12-04 in Asia/Seoul, made-up notifications, an event and batteries), so
// the images are reproducible; no real account or device data is involved.
//
// Usage: node scripts/render-fork-preview.cjs [--before-ref <git ref>] [--out <dir>]
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const UPNG = require('upng-js');
const { createAppLoader, inert } = require('./fork-preview/app-loader.cjs');
const { rasterizeSvgCoverage } = require('./fork-preview/svg-raster.cjs');
const lvgl = require('../tests/helpers/lvgl-font.cjs');
const { fontRenderer } = require('../tests/helpers/ttf-raster.cjs');

const REPO_ROOT = path.resolve(__dirname, '..');
/** The glasses' stock window band (G2 Band display mode). */
const WINDOW_WIDTH = 576;
const WINDOW_HEIGHT = 288;
/** The framed window's border tone (ui/shell/chrome-layer.ts CHROME_LINE). */
const WINDOW_BORDER = 40;
/** Phone mock-up panel size, and the gap between panels. */
const PHONE_WIDTH = 320;
const PHONE_HEIGHT = 520;
const PHONE_GAP = 16;

/** The fixed "now" every screen is drawn at (09:41 KST). */
const PREVIEW_NOW_MS = Date.UTC(2026, 11, 4, 0, 41);
process.env.TZ = 'Asia/Seoul';
const MINUTE_MS = 60_000;

/** Date with "now" pinned to PREVIEW_NOW_MS, for reproducible clocks and relative times. */
class PreviewDate extends Date {
  constructor(...args) {
    if (args.length === 0) super(PREVIEW_NOW_MS);
    else super(...args);
  }
  static now() { return PREVIEW_NOW_MS; }
}

/** Synthetic data for the "after" screens: the same content as the final HUD design's mock-ups. */
const SAMPLE_NOTIFICATIONS = [
  ['n1', '김대리', '메시지', 'com.example.messages', 'msg', '3월 정산서 최종본 확인 부탁드립니다', 2],
  ['n2', '택배', '우체국', 'kr.co.epost', '', '우체국 반품 수거 14시 방문 예정', 15],
  ['n3', '슬랙', 'Slack', 'com.Slack', '', 'iOS 빌드 통과, PR 확인 대기 중', 28],
  ['n4', '캘린더', '캘린더', 'com.example.calendar', 'event', '오전 10시 30분 주간 회의', 60],
].map(([key, title, appName, packageName, category, text, minutesAgo]) => ({
  key, title, appName, packageName, text, bigText: '', subText: '', infoText: '', summaryText: '',
  category, lines: [], postTime: PREVIEW_NOW_MS - minutesAgo * MINUTE_MS, when: PREVIEW_NOW_MS - minutesAgo * MINUTE_MS, actions: [],
}));
/** The notification already opened (read). */
const READ_NOTIFICATION = 'n4';
const SAMPLE_EVENT = { id: 1, title: '팀 주간 미팅', startMs: PREVIEW_NOW_MS + 49 * MINUTE_MS, endMs: PREVIEW_NOW_MS + 109 * MINUTE_MS,
  allDay: false, location: '회의실 A', calendarName: 'work' };
const SAMPLE_BATTERY = { headset: 88, headsetCharging: false, ring: 74, ringCharging: false, watch: null, watchCharging: null,
  case: null, caseCharging: null };
/** 4°C, clear, in Seoul. */
const SAMPLE_WEATHER = { current: { condition: 'clear', isDaytime: true, temperatureF: 39.2 }, lastUpdatedMs: PREVIEW_NOW_MS - MINUTE_MS,
  locationName: '서울' };
const SAMPLE_TRANSCRIPT = [
  { role: 'user', text: '오늘 오후 일정 뭐 있어?' },
  { role: 'assistant', text: '오후 2시 반, 강남역에서 팀 미팅\n지금 출발하면 20분 일찍 도착해요.' },
];
const SAMPLE_DRAFT = '내일 날씨도 알려';

/** An override module: `values`, with anything else an inert stub. */
function partial(name, values) {
  return new Proxy(values, { get: (target, property) => (property in target ? target[property] : inert(`${name}.${String(property)}`)) });
}

/**
 * One app tree loaded for rendering: `root` is a checkout (or extracted tree)
 * whose app/ sources run; `language` is the stored ui.language ("ko"/"en",
 * or null for unset, the fork's Korean default); `settings` are more stored
 * [key, value] pairs; `overrides` adds or replaces host ports of app modules
 * (e.g. "native/font-renderer"); `globals` adds or replaces sandbox globals
 * (e.g. NativeScript's `global` with isIOS).
 */
function createEnv(root, { language = null, settings = [], overrides: extraOverrides = {}, globals = {} } = {}) {
  // Celsius, as a Korean wearer sets it (the app's default unit is Fahrenheit).
  const store = new Map([['display.temperatureUnit', 'celsius'], ...(language ? [['ui.language', language]] : []), ...settings]);
  const listeners = [];
  const changed = (key) => { for (const listener of listeners) listener(key); };
  const settingsStore = {
    getStringSetting: (key, fallback) => (store.has(key) ? store.get(key) : fallback),
    setStringSetting: (key, value) => { store.set(key, value); changed(key); },
    getBooleanSetting: (key, fallback) => (store.has(key) ? store.get(key) : fallback),
    setBooleanSetting: (key, value) => { store.set(key, value); changed(key); },
    onSettingsStoreChanged: (listener) => { listeners.push(listener); return () => {}; },
    disposeSettingsStore() {},
  };
  const appDir = path.join(root, 'app');
  const folder = (dir) => ({ path: dir, getFile: (name) => ({ path: path.join(dir, name) }), getFolder: (name) => folder(path.join(dir, name)) });
  const core = new Proxy({ knownFolders: { currentApp: () => folder(appDir), documents: () => folder(os.tmpdir()) } }, {
    get: (target, property) => (property in target ? target[property] : inert(`@nativescript/core.${String(property)}`)),
  });
  let fonts = null;
  let load = null;
  const overrides = {
    'native/settings-store': settingsStore,
    'native/lvgl-font': { lvglMetrics: lvgl.lvglMetrics, lvglGlyph: lvgl.lvglGlyph },
    // TrueType faces (the HUD's Roboto, Hangul from Noto Sans KR) as the phone's native renderer draws them.
    'native/font-renderer': { fontRenderer },
    // Layer stacks time each layer's paint; here it just runs.
    'native/frame-timings': partial('frame-timings', { spanCurrent: (_name, paint) => paint() }),
    get 'native/svg-rasterizer'() {
      const { GrayImage } = load('app/graphics/image.ts');
      return {
        rasterizeSvg(svg, size, strokeWidth) {
          const image = new GrayImage(size, size, 0);
          image.pixels.set(rasterizeSvgCoverage(svg, size, strokeWidth));
          return image;
        },
      };
    },
    get 'graphics/ui-fonts'() { return fonts; },
    // What the drawn screens ask the shell; the shell itself is not drawn here.
    'ui/shell/shell': { shell: partial('shell', { lastInputWasWatch: () => false, getBatteryLevels: () => SAMPLE_BATTERY }) },
    'native/notification-icons': partial('notification-icons', { readActiveNotifications: () => SAMPLE_NOTIFICATIONS }),
    'native/calendar': partial('calendar', { readUpcomingEvents: () => [SAMPLE_EVENT] }),
    'native/weather': partial('weather', { weatherBridge: { snapshot: () => SAMPLE_WEATHER } }),
  };
  Object.assign(overrides, extraOverrides);
  load = createAppLoader({ root, overrides, globals: { Date: PreviewDate, ...globals }, mocks: { '@nativescript/core': core } });
  const { BdfFont } = load('app/graphics/bdffont.ts');
  const face = (file) => BdfFont.parse(fs.readFileSync(path.join(appDir, 'fonts/terminus', file), 'utf8'));
  const small = face('ter-u16n.bdf');
  const large = face('ter-u24n.bdf');
  const hangul = path.join(appDir, 'graphics/hangul-glyphs.ts');
  if (fs.existsSync(hangul)) load('app/graphics/hangul-glyphs.ts').installHangulGlyphs();
  fonts = new Proxy({
    getDefaultSmallFont: () => small, getDefaultMediumFont: () => small, getDefaultLargeFont: () => large,
    defaultUiFontSize: () => 16,
  }, { get: (target, property) => (property in target ? target[property] : inert(`ui-fonts.${String(property)}`)) });
  return { root, load, store, small, large, isFork: fs.existsSync(path.join(appDir, 'i18n/ko.ts')) };
}

/** The app registry's launcher fields, read from app/apps/<id>/index.ts in all-apps.ts order. */
function appDefinitions(root) {
  const registry = fs.readFileSync(path.join(root, 'app/apps/all-apps.ts'), 'utf8');
  const dirs = [...registry.matchAll(/import \w+ from "\.\/([\w-]+)";/g)].map((match) => match[1]);
  return dirs.flatMap((dir) => {
    const file = path.join(root, 'app/apps', dir, 'index.ts');
    if (!fs.existsSync(file)) return [];
    const source = fs.readFileSync(file, 'utf8');
    const field = (name) => new RegExp(`${name}: "([^"]+)"`).exec(source)?.[1];
    const appId = field('appId');
    if (!appId) return [];
    return [{
      appId, title: field('title'), icon: field('icon'),
      showInLauncher: /showInLauncher: false/.test(source) ? false : undefined,
      // G2 glasses have no compass; everything else runs on an Android phone.
      isSupported: appId === 'compass' ? () => false : undefined,
    }];
  });
}

/** What the launcher grid offers on that tree: the fork filters by visibility, upstream shows every app. */
function launcherApps(env) {
  const apps = appDefinitions(env.root);
  const visibility = path.join(env.root, 'app/apps/launcher/app-visibility.ts');
  const shown = fs.existsSync(visibility)
    ? env.load('app/apps/launcher/app-visibility.ts').visibleLauncherApps(apps)
    : apps.filter((app) => app.showInLauncher !== false && app.isSupported?.() !== false);
  // LauncherGridLayer.entries() sorts by label.
  return [...shown].sort((a, b) => a.title.localeCompare(b.title));
}

function viewport(env) {
  return env.load('app/ui/viewport.ts').viewportWith({ width: WINDOW_WIDTH, height: WINDOW_HEIGHT },
    env.load('app/ui/viewport.ts').uniformEdges('border'));
}

function context(env, focused = true) {
  const base = viewport(env);
  return { stack: { getBaseSize: () => base, isFocused: () => focused }, actions: inert('actions') };
}

/** The window frame the shell draws around a glasses window (ui/shell/chrome-layer.ts CHROME_LINE). */
function framed(image) {
  image.drawRect(0, 0, image.width, image.height, WINDOW_BORDER);
  return image;
}

/** The launcher window: the fork's LauncherGridLayer, or (upstream, which does not export it) its IconGrid. */
function renderLauncher(env) {
  if (env.isFork) {
    const { LauncherGridLayer } = env.load('app/apps/launcher/launcher-app.ts');
    const apps = launcherApps(env);
    const layer = new LauncherGridLayer({
      actions: inert('actions'), launchApp() {}, uninstallApp() {}, submitFrame: async () => {}, setSurfaceVisible() {},
      apps: () => apps.map((app) => ({ appId: app.appId, label: app.title, icon: app.icon, uninstallable: false })),
    });
    return { image: layer.paint(context(env)), apps, layer };
  }
  return renderGridLauncher(env);
}

function renderGridLauncher(env) {
  const { GrayImage } = env.load('app/graphics/image.ts');
  const { IconGrid, iconGridIconSize } = env.load('app/ui/icon-grid.ts');
  const { renderIcon } = env.load('app/graphics/icons.ts');
  const translate = env.isFork ? env.load('app/i18n/ko.ts').tr : (text) => text;
  const apps = launcherApps(env);
  const columns = env.isFork ? env.load('app/apps/launcher/launcher-app.ts').launcherColumns(apps.length) : undefined;
  const grid = new IconGrid({
    columns,
    items: () => apps,
    describe: (app) => ({ label: translate(app.title), icon: renderIcon(app.icon, iconGridIconSize()) }),
    onActivate() {},
    onBack: () => true,
  });
  const { width, height, padding } = viewport(env);
  const image = new GrayImage(width, height, 0);
  grid.paint(image, { x: padding.left, y: 0, width: width - padding.left - padding.right, height,
    padTop: padding.top, padBottom: padding.bottom }, true, { animate: false });
  return { image, apps };
}

/** The Settings window: the real settings-menus.ts sections in SettingsPanelLayer. */
function renderSettings(env, { section = null, openRight = false } = {}) {
  const { createSettingsPanelLayer } = env.load('app/ui/dashboard/settings-menus.ts');
  const { SettingsDescriptionOverlayLayer } = env.load('app/ui/dashboard/settings-panel.ts');
  const panel = createSettingsPanelLayer();
  const ctx = context(env);
  if (section) panel.focusSection(section);
  if (openRight) panel.handleInput({ type: 'click', timestampMs: 0 }, ctx);
  const overlay = new SettingsDescriptionOverlayLayer(panel);
  const image = overlay.paint(ctx, () => panel.paint(ctx));
  return { image, panel };
}

/**
 * The ring menu (ui/fork-hud/ring-menu.ts) as a long press opens it, on a
 * real LayerStack the size of the window (the shell's is the whole screen,
 * with the window's rect handed in), moved up to Screen brightness as in the
 * design. `closeable: false` is the launcher, which Close window cannot
 * close. `screen` and `windowRect` put it on a whole display, as the shell
 * does (default: the window alone). `planes` are the surfaces the shell would send.
 */
function renderRingMenu(env, { closeable = true, screen = { width: WINDOW_WIDTH, height: WINDOW_HEIGHT }, windowRect = { x: 0, y: 0, ...screen } } = {}) {
  const { openRingMenu } = env.load('app/ui/fork-hud/ring-menu.ts');
  const { LayerStack } = env.load('app/ui/layers.ts');
  const { GrayImage } = env.load('app/graphics/image.ts');
  const { flattenPlanes } = env.load('app/graphics/plane.ts');
  const runs = [];
  const base = { paint: () => new GrayImage(screen.width, screen.height, 0), handleInput() {} };
  const stack = new LayerStack(base, inert('actions'), screen);
  const layer = openRingMenu(stack, {
    voiceInput: () => runs.push('voice'), closeWindow: closeable ? () => runs.push('close') : null,
    openSettings: () => runs.push('settings'),
    batteries: () => SAMPLE_BATTERY, windowRect: () => windowRect,
    onClosed: () => runs.push('closed'),
  });
  const input = (type) => stack.handleInput({ type, timestampMs: 0, source: 'ring' });
  input('scroll-up');
  const paint = () => { const planes = stack.paint(); return { planes, image: flattenPlanes(planes, screen) }; };
  return { ...paint(), paint, layer, stack, input, runs };
}

/** The Notifications app's list (the real NotificationsListLayer) over the sample notifications, the last one opened. */
function renderNotifications(env) {
  const { NotificationsListLayer } = env.load('app/ui/notifications.ts');
  env.load('app/ui/fork-hud/notifications-hud.ts').markNotificationRead(READ_NOTIFICATION);
  return { image: new NotificationsListLayer().paint(context(env)) };
}

/** AI Chat's compact screen (ui/fork-hud/ai-chat-hud.ts) over a sample conversation, listening. */
function renderAiChat(env) {
  const { GrayImage } = env.load('app/graphics/image.ts');
  const { paintAiChatScreen } = env.load('app/ui/fork-hud/ai-chat-hud.ts');
  const image = new GrayImage(WINDOW_WIDTH, WINDOW_HEIGHT, 0);
  paintAiChatScreen(image, SAMPLE_TRANSCRIPT, 0, true, SAMPLE_DRAFT);
  return { image };
}

/** The compact Glanceboard (ui/fork-hud/glance-hud-data.ts) over the sample data. */
function renderGlance(env) {
  const { GrayImage } = env.load('app/graphics/image.ts');
  const { paintGlanceScreen } = env.load('app/ui/fork-hud/glance-hud-data.ts');
  const image = new GrayImage(WINDOW_WIDTH, WINDOW_HEIGHT, 0);
  paintGlanceScreen(image);
  return { image };
}

/**
 * Navigate's compact guidance (ui/fork-hud/navigate-hud.ts) on a sample
 * route, with the battery levels the host sends its worker.
 */
function renderNavigate(env) {
  const { GrayImage } = env.load('app/graphics/image.ts');
  const { paintNavigateHud } = env.load('app/ui/fork-hud/navigate-hud.ts');
  const { hudClock } = env.load('app/ui/fork-hud/hud.ts');
  const image = new GrayImage(WINDOW_WIDTH, WINDOW_HEIGHT, 0);
  const remainingSec = 12 * 60;
  paintNavigateHud(image, {
    kind: 'guiding', maneuverType: 'turn', modifier: 'right', distance: '180 m', road: '테헤란로 진입',
    next: { maneuverType: 'turn', modifier: 'left', distance: '450 m' }, remainingSec,
    arrival: hudClock(new Date(PREVIEW_NOW_MS + remainingSec * 1000)),
    status: { glasses: SAMPLE_BATTERY.headset, ring: SAMPLE_BATTERY.ring, clock: hudClock(new Date(PREVIEW_NOW_MS)) },
  });
  return { image };
}

/** The copy of a phone page's `tags` elements, in document order (bindings and glyph-only text skipped). */
function phoneCopy(root, page, tags) {
  const xml = fs.readFileSync(path.join(root, 'app/phone-ui', page), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const rows = [];
  for (const match of xml.matchAll(/<(\w+)\b[^>]*?\b(?:text|title)="([^"]*)"/g)) {
    const [, tag, text] = match;
    if (!tags.includes(tag) || text.includes('{{') || text.startsWith('&') || !/[A-Za-z\uAC00-\uD7A3]/.test(text)) continue;
    rows.push({ tag, text });
  }
  return rows;
}

/**
 * A phone screen mock-up: an action bar (title and an optional status) and the
 * page's copy as rows: menu entries, buttons, and labels wrapped to the panel.
 */
function renderPhonePanel(env, { title, status = null, rows }) {
  const { GrayImage } = env.load('app/graphics/image.ts');
  const { wrapText } = env.load('app/graphics/textwrap.ts');
  const translate = env.isFork ? env.load('app/i18n/ko.ts').tr : (text) => text;
  const font = env.small;
  const image = new GrayImage(PHONE_WIDTH, PHONE_HEIGHT, 24);
  image.fillRect(0, 0, PHONE_WIDTH, 40, 60);
  image.drawText(font, 14, 12, translate(title), 255);
  if (status) {
    const text = translate(status);
    image.drawText(font, PHONE_WIDTH - 14 - Math.ceil(font.measureText(text)), 12, text, 200);
  }
  let y = 52;
  for (const row of rows) {
    if (y > PHONE_HEIGHT - font.lineHeight) break;
    const text = translate(row.text);
    if (row.tag === 'ActionItem') {
      image.drawText(font, 24, y + 4, text, 235);
      image.drawLine(14, y + font.lineHeight + 10, PHONE_WIDTH - 14, y + font.lineHeight + 10, 48);
      y += font.lineHeight + 16;
    } else if (row.tag === 'Button') {
      const width = Math.min(PHONE_WIDTH - 28, Math.ceil(font.measureText(text)) + 20);
      image.drawRect(14, y - 4, width, font.lineHeight + 8, 120);
      image.drawText(font, 24, y, text, 255);
      y += font.lineHeight + 14;
    } else {
      for (const line of wrapText(font, text, PHONE_WIDTH - 28)) {
        image.drawText(font, 14, y, line, 210);
        y += font.lineHeight + 2;
      }
      y += 8;
    }
  }
  return image;
}

/** The main page's overflow menu and the Settings page, English upstream (left pair) beside the Korean fork (right pair). */
function renderPhoneUi(before, after) {
  const { GrayImage } = after.load('app/graphics/image.ts');
  const screens = (env) => [
    { title: 'Faceclaw', status: 'Disconnected', rows: phoneCopy(env.root, 'main-page.xml', ['ActionItem']) },
    { title: 'Settings', rows: phoneCopy(env.root, 'settings-page.xml', ['Label', 'Button']) },
  ];
  const panels = [
    ...screens(before).map((screen) => renderPhonePanel(before, screen)),
    ...screens(after).map((screen) => renderPhonePanel(after, screen)),
  ];
  const image = new GrayImage(panels.length * PHONE_WIDTH + (panels.length + 1) * PHONE_GAP, PHONE_HEIGHT + 2 * PHONE_GAP, 0);
  panels.forEach((panel, index) => image.bitBlt(panel.withDrawsBaked(), PHONE_GAP + index * (PHONE_WIDTH + PHONE_GAP), PHONE_GAP));
  return image;
}

/** 8-bit gray to an RGBA PNG (the phone mirror's white preview color). */
function writePng(file, image) {
  const pixels = image.withDrawsBaked().pixels;
  const rgba = new Uint8Array(image.width * image.height * 4);
  for (let i = 0; i < pixels.length; i++) {
    // 1 is the shell's opaque black (0 is the transparent key); both show black.
    const value = pixels[i] <= 1 ? 0 : pixels[i];
    rgba.set([value, value, value, 255], i * 4);
  }
  fs.writeFileSync(file, Buffer.from(UPNG.encode([rgba.buffer], image.width, image.height, 0)));
}

/** Extract `ref`'s app/ into a temporary directory (for the "before" renders). */
function extractTree(ref) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'faceclaw-before-'));
  const archive = execFileSync('git', ['archive', '--format=tar', ref, 'app'], { cwd: REPO_ROOT, maxBuffer: 1 << 30 });
  execFileSync('tar', ['-x', '-C', dir], { input: archive });
  return dir;
}

function main() {
  const args = process.argv.slice(2);
  const option = (name, fallback) => { const index = args.indexOf(name); return index >= 0 ? args[index + 1] : fallback; };
  const out = path.resolve(REPO_ROOT, option('--out', 'docs/fork-preview'));
  const beforeRoot = extractTree(option('--before-ref', 'origin/sync/upstream-20261204'));
  try {
    fs.mkdirSync(out, { recursive: true });
    const before = createEnv(beforeRoot);
    const after = createEnv(REPO_ROOT);
    // Glasses windows get the frame the shell draws around them; the phone mock-up is its own picture.
    const glasses = {
      'glasses-launcher-before.png': renderLauncher(before).image,
      'glasses-launcher-after.png': renderLauncher(after).image,
      'glasses-settings-before.png': renderSettings(before).image,
      'glasses-settings-after.png': renderSettings(after, { section: 'Input & language', openRight: true }).image,
      'glasses-ring-menu-after.png': renderRingMenu(after).image,
      'glasses-ring-menu-launcher-after.png': renderRingMenu(after, { closeable: false }).image,
      'glasses-ai-chat-after.png': renderAiChat(after).image,
      'glasses-notifications-after.png': renderNotifications(after).image,
      'glasses-glanceboard-after.png': renderGlance(after).image,
      'glasses-navigate-after.png': renderNavigate(after).image,
    };
    const written = {
      ...Object.fromEntries(Object.entries(glasses).map(([name, image]) => [name, framed(image)])),
      'phone-ui-before-after.png': renderPhoneUi(before, after),
    };
    for (const [name, image] of Object.entries(written)) {
      writePng(path.join(out, name), image);
      console.log(`${path.relative(REPO_ROOT, path.join(out, name))} ${image.width}x${image.height}`);
    }
  } finally {
    fs.rmSync(beforeRoot, { recursive: true, force: true });
  }
}

if (require.main === module) main();

module.exports = {
  createEnv, renderLauncher, renderSettings, renderRingMenu, renderAiChat, renderNotifications,
  renderGlance, renderNavigate, renderPhoneUi, writePng, REPO_ROOT, WINDOW_WIDTH, WINDOW_HEIGHT, WINDOW_BORDER,
};
