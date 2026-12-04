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

/** Synthetic data for the "after" screens. */
const SAMPLE_NOTIFICATIONS = [
  ['n1', '김민지', '메시지', '오늘 저녁 7시에 회의실에서 봬요', 2],
  ['n2', '택배', '배송', '오늘 도착 예정입니다', 15],
  ['n3', '캘린더', '캘린더', '10:30 주간 회의', 42],
  ['n4', '은행', '은행', '카드 결제 12,000원', 180],
  ['n5', '날씨', '날씨', '오후에 비 소식이 있습니다', 300],
].map(([key, title, appName, text, minutesAgo]) => ({
  key, title, appName, packageName: `example.${key}`, text, bigText: '', subText: '', infoText: '', summaryText: '',
  category: '', lines: [], postTime: PREVIEW_NOW_MS - minutesAgo * MINUTE_MS, when: PREVIEW_NOW_MS - minutesAgo * MINUTE_MS, actions: [],
}));
const SAMPLE_EVENT = { id: 1, title: '주간 회의', startMs: PREVIEW_NOW_MS + 49 * MINUTE_MS, endMs: PREVIEW_NOW_MS + 109 * MINUTE_MS,
  allDay: false, location: '본사 3층 회의실', calendarName: 'work' };
const SAMPLE_BATTERY = { headset: 88, headsetCharging: false, ring: 74, ringCharging: false, watch: null, watchCharging: null,
  case: null, caseCharging: null };
const SAMPLE_WEATHER = { current: { condition: 'clear', isDaytime: true, temperatureF: 41 }, lastUpdatedMs: PREVIEW_NOW_MS - MINUTE_MS };
const SAMPLE_TRANSCRIPT = [
  { role: 'user', text: '오늘 일정 알려 줘' },
  { role: 'assistant', text: '오늘은 10시 30분에 주간 회의가 있고, 오후 3시에 치과 예약이 있습니다. 회의 장소는 본사 3층 회의실입니다.' },
  { role: 'user', text: '회의 전에 알림 맞춰 줘' },
  { role: 'assistant', text: '10시 20분에 알림을 맞췄습니다. 회의 자료는 메일함에 있습니다.' },
];

/** An override module: `values`, with anything else an inert stub. */
function partial(name, values) {
  return new Proxy(values, { get: (target, property) => (property in target ? target[property] : inert(`${name}.${String(property)}`)) });
}

/**
 * One app tree loaded for rendering: `root` is a checkout (or extracted tree)
 * whose app/ sources run; `language` is the stored ui.language ("ko"/"en",
 * or null for unset, the fork's Korean default); `settings` are more stored
 * [key, value] pairs; `overrides` adds or replaces host ports of app modules
 * (e.g. "native/font-renderer").
 */
function createEnv(root, { language = null, settings = [], overrides: extraOverrides = {} } = {}) {
  const store = new Map([...(language ? [['ui.language', language]] : []), ...settings]);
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
  load = createAppLoader({ root, overrides, globals: { Date: PreviewDate }, mocks: { '@nativescript/core': core } });
  const { BdfFont } = load('app/graphics/bdffont.ts');
  const face = (file) => BdfFont.parse(fs.readFileSync(path.join(appDir, 'fonts/terminus', file), 'utf8'));
  const small = face('ter-u16n.bdf');
  const large = face('ter-u24n.bdf');
  const huge = face('ter-u32n.bdf');
  const hangul = path.join(appDir, 'graphics/hangul-glyphs.ts');
  if (fs.existsSync(hangul)) load('app/graphics/hangul-glyphs.ts').installHangulGlyphs();
  fonts = new Proxy({
    getDefaultSmallFont: () => small, getDefaultMediumFont: () => small, getDefaultLargeFont: () => large,
    defaultUiFontSize: () => 16,
  }, { get: (target, property) => (property in target ? target[property] : inert(`ui-fonts.${String(property)}`)) });
  return { root, load, store, small, large, huge, isFork: fs.existsSync(path.join(appDir, 'i18n/ko.ts')) };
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

function framed(env, image) {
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
      builtInApps: appDefinitions(env.root),
    });
    return { image: framed(env, layer.paint(context(env))), apps };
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
  return { image: framed(env, image), apps };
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
  return { image: framed(env, image), panel };
}

/**
 * The system menu (shell.ts openEscapeMenu) over the launcher: the same rows,
 * MenuLayer layout and footer the shell builds for a window without its own
 * menu, with Settings offered because the host wires ShellConfig.openSettings.
 */
function renderSystemMenu(env) {
  const { MenuLayer, CONTEXT_MENU_DIM } = env.load('app/ui/menu.ts');
  const { GESTURE_DOUBLE_CLICK, gestureHints } = env.load('app/ui/gestures.ts');
  const labels = ['Close window', 'Focus app switcher', 'Voice input', 'Settings', 'Debug'];
  const items = labels.map((label) => ({ label, onSelect() {} }));
  const width = 272;
  const layer = new MenuLayer('System', items, {
    x: ((WINDOW_WIDTH - width) / 2) | 0, y: 8, width, minHeight: 150, squareCorners: true,
    footer: gestureHints([[GESTURE_DOUBLE_CLICK, 'back']]), dimUnderneath: CONTEXT_MENU_DIM, depth: 4,
  }).selectItem(labels.indexOf('Settings'));
  const below = renderLauncher(env).image;
  const image = layer.paint(context(env), () => below.dimmed(CONTEXT_MENU_DIM));
  return { image: framed(env, image), labels };
}

/** The R1 quick menu (ui/fork-hud/quick-menu.ts) as a double-tap at the launcher's root opens it. */
function renderQuickMenu(env) {
  const { QuickMenuLayer } = env.load('app/ui/fork-hud/quick-menu.ts');
  return { image: framed(env, new QuickMenuLayer().paint(context(env))) };
}

/** The Notifications app's list (the real NotificationsListLayer) over the sample notifications, the second one opened. */
function renderNotifications(env) {
  const { NotificationsListLayer } = env.load('app/ui/notifications.ts');
  env.load('app/ui/fork-hud/notifications-hud.ts').markNotificationRead(SAMPLE_NOTIFICATIONS[3].key);
  const layer = new NotificationsListLayer();
  const ctx = context(env);
  layer.handleInput({ type: 'scroll-down', timestampMs: 0 }, ctx);
  return { image: framed(env, layer.paint(ctx)) };
}

/** AI Chat's compact screen (ui/fork-hud/ai-chat-hud.ts) over a sample conversation, listening. */
function renderAiChat(env) {
  const { GrayImage } = env.load('app/graphics/image.ts');
  const { paintAiChatHud } = env.load('app/ui/fork-hud/ai-chat-hud.ts');
  const image = new GrayImage(WINDOW_WIDTH, WINDOW_HEIGHT, 0);
  paintAiChatHud(image, env.small, {
    transcript: SAMPLE_TRANSCRIPT, answerOffset: 0, listening: true, draftText: '내일 날씨는 어때',
    languageName: '한국어', status: '음성 한국어 | 9:41',
  });
  return { image: framed(env, image) };
}

/** The compact Glanceboard (ui/fork-hud/glance-hud.ts) from glanceHudState over the sample data. */
function renderGlance(env) {
  const { GrayImage } = env.load('app/graphics/image.ts');
  const { paintGlanceHud } = env.load('app/ui/fork-hud/glance-hud.ts');
  const { glanceHudState } = env.load('app/ui/fork-hud/glance-hud-data.ts');
  const image = new GrayImage(WINDOW_WIDTH, WINDOW_HEIGHT, 0);
  paintGlanceHud(image, { small: env.small, large: env.huge }, glanceHudState());
  return { image: framed(env, image) };
}

/** Navigate's compact guidance (ui/fork-hud/navigate-hud.ts) on a sample route. */
function renderNavigate(env) {
  const { GrayImage } = env.load('app/graphics/image.ts');
  const { paintNavigateHud } = env.load('app/ui/fork-hud/navigate-hud.ts');
  const image = new GrayImage(WINDOW_WIDTH, WINDOW_HEIGHT, 0);
  paintNavigateHud(image, { small: env.small, large: env.large }, {
    kind: 'guiding', maneuverType: 'turn', modifier: 'right', distance: '180 m', road: '테헤란로 진입',
    next: { maneuverType: 'turn', modifier: 'left', distance: '350 m' }, remaining: '2.4 km', remainingSec: 480,
    arrival: '9:49', status: '9:41',
  });
  return { image: framed(env, image) };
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
    const written = {
      'glasses-launcher-before.png': renderLauncher(before).image,
      'glasses-launcher-after.png': renderLauncher(after).image,
      'glasses-settings-before.png': renderSettings(before).image,
      'glasses-settings-after.png': renderSettings(after, { section: 'Input & language', openRight: true }).image,
      'glasses-menu-after.png': renderSystemMenu(after).image,
      'glasses-quick-menu-after.png': renderQuickMenu(after).image,
      'glasses-ai-chat-after.png': renderAiChat(after).image,
      'glasses-notifications-after.png': renderNotifications(after).image,
      'glasses-glanceboard-after.png': renderGlance(after).image,
      'glasses-navigate-after.png': renderNavigate(after).image,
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
  createEnv, renderLauncher, renderSettings, renderSystemMenu, renderQuickMenu, renderAiChat, renderNotifications,
  renderGlance, renderNavigate, renderPhoneUi, writePng, REPO_ROOT, WINDOW_WIDTH, WINDOW_HEIGHT, WINDOW_BORDER,
};
