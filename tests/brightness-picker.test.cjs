const test = require('node:test');
const assert = require('node:assert/strict');
const { englishCopy } = require('./helpers/i18n.cjs');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function load(file, modules = {}) {
  const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  const context = { exports: {}, require: (name) => modules[name] ?? {}, console };
  vm.runInNewContext(ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText, context, { filename: file });
  return context.exports;
}

const textwrap = load('app/graphics/textwrap.ts');
const graphics = require('../.test-build/app/graphics/image.js');
const plane = load('app/graphics/plane.ts', { './image': graphics });
const gestures = load('app/ui/gestures.ts');
const numeric = load('app/util/numeric-util.ts');
const { BdfFont } = load('app/graphics/bdffont.ts');
const font = BdfFont.parse(fs.readFileSync(path.join(__dirname, '../app/fonts/terminus/ter-u18n.bdf'), 'utf8'));
const fonts = { getDefaultSmallFont: () => font };
const layers = load('app/ui/layers.ts', {
  './viewport': require('../.test-build/app/ui/viewport.js'),
  '../graphics/image': graphics, '../graphics/plane': plane, './gestures': gestures,
  '../native/frame-timings': { spanCurrent: (_name, paint) => paint() },
  '../graphics/screen-size': { screenWidth: () => 640, screenHeight: () => 480 },
});
const menu = load('app/ui/menu.ts', {
  '../i18n/ko': englishCopy,
  './menu-animation-pref': require('../.test-build/app/ui/menu-animation-pref.js'), './animation-speed': require('../.test-build/app/ui/animation-speed.js'), '../native/settings-store': { getStringSetting: (_key, fallback) => fallback }, '../graphics/screen-size': { screenWidth: () => 640, screenHeight: () => 480 },
  './menu-highlight-motion': require('../.test-build/app/ui/menu-highlight-motion.js'), '../graphics/menu-scroll-list': require('../.test-build/app/graphics/menu-scroll-list.js'), './menu-scroll-motion': require('../.test-build/app/ui/menu-scroll-motion.js'), '../graphics/draw-expression': require('../.test-build/app/graphics/draw-expression.js'),
  '../graphics/image': graphics, '../graphics/ui-fonts': fonts, '../graphics/textwrap': textwrap,
  '../util/numeric-util': numeric, './gestures': gestures, './metrics': load('app/ui/metrics.ts'),
  './menu-core': load('app/ui/menu-core.ts', {
    '../graphics/image': graphics, './menu-highlight-motion': require('../.test-build/app/ui/menu-highlight-motion.js'), '../graphics/menu-scroll-list': require('../.test-build/app/graphics/menu-scroll-list.js'), './menu-scroll-motion': require('../.test-build/app/ui/menu-scroll-motion.js'), '../graphics/draw-expression': require('../.test-build/app/graphics/draw-expression.js'),
  }),
});

function fixture(initial = '50', viewport = { x: 64, y: 124, width: 576, height: 260 }) {
  let value = initial, writes = 0, closed = 0;
  const settings = {
    brightnessSetting: { get: () => value, set: (next) => { value = next; writes++; } },
    brightnessSettingToLevel: (value) => value === 'auto' ? null : Number(value),
  };
  const geometry = {
    appViewportRect: () => viewport, SHELL_OPAQUE_BLACK: 1,
    sidebarWidth: () => viewport.x, minWindowTop: () => viewport.y - 28, TOP_BAR_HEIGHT: 28,
  };
  const picker = load('app/ui/shell/brightness-picker-layer.ts', {
    '../../i18n/ko': englishCopy,
    '../../graphics/ui-fonts': fonts, '../../util/numeric-util': numeric,
    '../dashboard-settings': settings, '../gestures': gestures, './geometry': geometry,
  });
  const base = { paint: () => new graphics.GrayImage(640, 480), handleInput() {} };
  const stack = new layers.LayerStack(base, layers.noopLayerActions);
  const open = () => stack.push(new picker.BrightnessPickerLayer(() => closed++));
  open();
  return { stack, open, settings, geometry, picker, value: () => value, writes: () => writes,
    closed: () => closed, input: (type) => stack.handleInput(gestures.makeInputEvent({ type, source: 'watch' })) };
}

test('swipes change the saved level by 10, clamp at both ends, and both tap gestures confirm', async () => {
  const f = fixture();
  await f.input('swipe-up'); assert.equal(f.value(), '60');
  await f.input('swipe-down'); assert.equal(f.value(), '50');
  for (let i = 0; i < 8; i++) await f.input('scroll-up');
  assert.equal(f.value(), '100'); assert.equal(f.writes(), 7);
  await f.input('click'); assert.ok(f.stack.isAtBase()); assert.equal(f.closed(), 1);
  f.open();
  for (let i = 0; i < 12; i++) await f.input('scroll-down');
  assert.equal(f.value(), '2'); assert.equal(f.writes(), 17);
  await f.input('double-click'); assert.ok(f.stack.isAtBase()); assert.equal(f.closed(), 2);
  assert.equal(f.value(), '2');
});

test('enabling Auto while the picker is open prevents manual changes', async () => {
  const f = fixture();
  f.settings.brightnessSetting.set('auto');
  await f.input('scroll-up'); await f.input('scroll-down');
  assert.equal(f.value(), 'auto'); assert.equal(f.writes(), 1);
});

test('the thin bar fills upward in proportion to brightness in each viewport', () => {
  for (const viewport of [
    { x: 64, y: 28, width: 576, height: 260 },
    { x: 64, y: 220, width: 576, height: 260 },
    { x: 0, y: 28, width: 640, height: 452 },
  ]) {
    for (const level of [0, 10, 50, 100]) {
      const f = fixture(String(level), viewport);
      const image = f.stack.paint().at(-1).image;
      const fill = [];
      for (let y = 0; y < image.height; y++) {
        for (let x = 0; x < image.width; x++) {
          if (image.getPixel(x, y) === 255) fill.push({ x, y });
        }
      }
      assert.equal(fill.length, 12 * level);
      if (level) {
        assert.equal(new Set(fill.map((p) => p.x)).size, 12);
        assert.equal(new Set(fill.map((p) => p.y)).size, level);
        assert.ok(fill.every((p) => p.x >= viewport.x && p.x < viewport.x + viewport.width
          && p.y >= viewport.y && p.y < viewport.y + viewport.height));
        const bottom = fill.at(-1);
        assert.equal(image.getPixel(bottom.x, bottom.y + 1), 1);
        assert.equal(image.getPixel(bottom.x, bottom.y + 2), 150);
      }
    }
  }
});

test('in a short window (a RayNeo iO\'s) the bar shrinks so the dialog stays inside it', () => {
  for (const viewport of [{ x: 64, y: 28, width: 476, height: 192 }, { x: 32, y: 1, width: 476, height: 155 }]) {
    const f = fixture('100', viewport);
    const image = f.stack.paint().at(-1).image;
    // The dialog's border (110) and the full bar (255), all within the window.
    let top = Infinity, bottom = -1, fill = 0;
    for (let y = 0; y < image.height; y++) for (let x = 0; x < image.width; x++) {
      const value = image.getPixel(x, y);
      if (value === 110) { top = Math.min(top, y); bottom = Math.max(bottom, y); }
      if (value === 255) fill++;
    }
    assert.ok(top >= viewport.y && bottom < viewport.y + viewport.height, `dialog ${top}..${bottom} in ${JSON.stringify(viewport)}`);
    assert.ok(fill > 0 && fill < 12 * 100, 'a shorter bar, still drawn');
  }
});

/** The shell over the fixture, with the fork's compact HUD on or off (and its ring menu, when on, a stand-in). */
function loadShell(f, { compactHud = false, ringMenu = {} } = {}) {
  return load('app/ui/shell/shell.ts', {
    '../../graphics/image': graphics, '../layers': layers, '../menu': menu, '../gestures': gestures,
    '../dashboard-settings': f.settings, './geometry': f.geometry, './brightness-picker-layer': f.picker,
    './chrome-layer': { ShellChromeLayer: class {} },
    './notification-modal-queue': load('app/ui/shell/notification-modal-queue.ts'),
    '../fork-hud/hud-mode': compactHud ? { forkHudEnabled: () => true } : require('./helpers/fork-hud.cjs').forkHudOff,
    '../fork-hud/ring-menu': ringMenu,
  });
}

test('system menu hides brightness in Auto and opens its picker between Voice input and Debug', async () => {
  const f = fixture('auto');
  // The compact HUD off: the upstream system menu, unchanged.
  const { shell } = loadShell(f);
  shell.registerWindow({ windowId: 'test', appId: 'test', closeable: true, handleInput() {} });
  shell.openSystemMenu('test');
  let opened = shell.stack.layers.at(-1);
  assert.deepEqual(Array.from(opened.items, (item) => item.label),
    ['Close window', 'Focus app switcher', 'Voice input', 'Debug']);
  shell.stack.clearToBase();
  f.settings.brightnessSetting.set('40');
  shell.openSystemMenu('test');
  opened = shell.stack.layers.at(-1);
  assert.deepEqual(Array.from(opened.items, (item) => item.label),
    ['Close window', 'Focus app switcher', 'Voice input', 'Brightness', 'Debug']);
  await shell.stack.handleInput(gestures.makeInputEvent({ type: 'scroll-down' }));
  await shell.stack.handleInput(gestures.makeInputEvent({ type: 'scroll-down' }));
  await shell.stack.handleInput(gestures.makeInputEvent({ type: 'click', source: 'ring' }));
  assert.ok(shell.stack.topMatches((layer) => layer instanceof f.picker.BrightnessPickerLayer));
  await shell.stack.handleInput(gestures.makeInputEvent({ type: 'double-click', source: 'ring' }));
  assert.ok(shell.stack.isAtBase());
  assert.equal(shell.focus, 'sidebar');
});

test('with the compact HUD on, a long press opens the ring menu in place of the system menu, with the same actions', async () => {
  const f = fixture('auto');
  const opened = [];
  class RingMenuLayer {
    constructor(actions) { this.actions = actions; opened.push(this); }
    paint(_ctx, below) { return below(); }
    handleInput(event, ctx) { if (event.type === 'double-click') ctx.stack.pop(); }
    onRemoved() { this.actions.onClosed(); }
  }
  const openRingMenu = (stack, actions) => stack.push(new RingMenuLayer(actions));
  const { shell } = loadShell(f, { compactHud: true, ringMenu: { openRingMenu } });
  const received = [];
  shell.registerWindow({ windowId: 'launcher', appId: 'launcher', closeable: false, handleInput: (event) => received.push(event.type) });
  shell.openSystemMenu('launcher');
  assert.equal(opened.length, 1);
  assert.ok(shell.stack.topMatches((layer) => layer === opened[0]));
  assert.equal(opened[0].actions.closeWindow, null, 'the launcher cannot be closed, so its row is dimmed');
  assert.ok(received.includes('system-menu-opened'), 'the window hears that the menu opened over it');
  await shell.stack.handleInput(gestures.makeInputEvent({ type: 'double-click', source: 'ring' }));
  assert.ok(shell.stack.isAtBase());
  const other = loadShell(f, { compactHud: true, ringMenu: { openRingMenu } }).shell;
  other.registerWindow({ windowId: 'test', appId: 'test', closeable: true, handleInput() {} });
  other.openSystemMenu('test');
  assert.equal(typeof opened[1].actions.closeWindow, 'function', 'a closeable window offers Close window');
});

test('fork: windows hear the battery levels on registering and on each change (a worker\'s compact HUD top bar)', () => {
  const { shell } = loadShell(fixture('auto'));
  const heard = [];
  shell.setBatteryLevels({ headset: 88, ring: 74 });
  shell.registerWindow({ windowId: 'navigate', appId: 'navigate', closeable: true, handleInput() {},
    setBatteryLevels: ({ headset, ring }) => heard.push([headset, ring]) });
  shell.setBatteryLevels({ ring: 70 });
  shell.setBatteryLevels({ ring: 70 });
  assert.deepEqual(heard, [[88, 74], [88, 70]], 'once on registering, then once per change');
});
