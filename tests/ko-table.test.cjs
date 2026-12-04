// The Korean table (app/i18n/ko.ts) against the app it translates: every
// English key is a string the app really draws, the Korean keeps the fork's
// glossary and the glasses font, and the screens the table was wired into
// (onboarding, permissions, glasses Settings, accessibility labels, the
// clock) come out in Korean, and in the original English with ui.language "en".
const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { loader } = require('./helpers/load-typescript.cjs');
const { i18n } = require('./helpers/i18n.cjs');
const { koreanTableEntries } = require('../scripts/english-copy-scan.cjs');

const ROOT = path.join(__dirname, '..');

// PR #12 is the branch point. PR CI also tests GitHub's merge with main, where
// PR #13 replaces "New notifications" with the "No events" and "No
// notifications" empty states. Both rename Glanceboard 대시보드 in Korean (#13
// first, this branch to match, so the merge takes either). Pin each full baseline.
const PR12 = { count: 609, hash: '9dfed2fc7dc55c1c184d97f693abbebd8c5062ef6e583987a7cee7ecef6c9cbe' };
const PR13 = { count: 610, hash: 'fd7168c87a97a035a482ae1729fed1fdd5c6ff2408d24ee1371969384adb02b6' };

/** TABLE's entries, read from the source (the module keeps the table private): ko.ts's own, then its ko-parts/ files'. */
const tableEntries = () => koreanTableEntries();

/** Every string the app's TypeScript and XML spell out: literals, literal concatenations, and template literals as patterns. */
function appStrings() {
  const literals = new Set();
  const templates = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!['i18n', 'firmware', 'fonts'].includes(entry.name)) walk(file);
      } else if (entry.name.endsWith('.xml')) {
        const text = fs.readFileSync(file, 'utf8');
        for (const match of text.matchAll(/\b\w+="([^"]*)"/g)) literals.add(match[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
      } else if (entry.name.endsWith('.ts')) {
        const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
        const joined = (node) => {
          if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
          if (ts.isParenthesizedExpression(node)) return joined(node.expression);
          if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
            const left = joined(node.left), right = joined(node.right);
            return left === null || right === null ? null : left + right;
          }
          return null;
        };
        const visit = (node) => {
          const text = joined(node);
          if (text !== null) literals.add(text);
          if (ts.isTemplateExpression(node)) {
            const parts = [node.head.text, ...node.templateSpans.map((span) => span.literal.text)];
            const escaped = parts.map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
            templates.push({ fixed: parts.join('').length, pattern: new RegExp(`^${escaped.join('.+?')}$`, 's') });
          }
          ts.forEachChild(node, visit);
        };
        visit(source);
      }
    }
  };
  walk(path.join(ROOT, 'app'));
  // These flow details are passed by Kotlin to the firmware view models verbatim.
  for (const file of [
    "native/kotlin/shared/src/commonMain/kotlin/com/faceclaw/app/g2protocol/FlashPromptFlow.kt",
    "native/kotlin/shared/src/commonMain/kotlin/com/faceclaw/app/g2protocol/OtaFlashFlow.kt",
    "native/kotlin/shared/src/commonMain/kotlin/com/faceclaw/app/rayneo/RayNeoIoFlashFlow.kt",
    // Voice capture statuses, shown by the voice dialog through tr().
    "native/kotlin/shared/src/commonMain/kotlin/com/faceclaw/app/audio/VoiceCaptureSession.kt",
  ]) {
    const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
    for (const match of source.matchAll(/"[^"\n]*"(?:\s*\+\s*"[^"\n]*")*/g)) {
      literals.add([...match[0].matchAll(/"([^"\n]*)"/g)].map(part => part[1]).join(''));
    }
  }
  return { literals, templates };
}

const { literals, templates } = appStrings();
const inherited = literals.has('No events') ? PR13 : PR12;

test('every key of the Korean table is a string the app draws, character for character', () => {
  const entries = tableEntries();
  const baseline = entries.slice(0, inherited.count);
  assert.equal(createHash('sha256').update(JSON.stringify(baseline)).digest('hex'),
    inherited.hash, 'the inherited Korean table is unchanged');
  const extra = entries.slice(inherited.count);
  assert.ok(extra.length > 0);
  assert.equal(new Set(entries.map(([key]) => key)).size, entries.length, 'no duplicate keys');
  // A rendered template (e.g. "Below 50%") counts when the template's fixed text is most of the key.
  const unknown = baseline.map(([key]) => key).filter((key) => !literals.has(key)
    && !templates.some((template) => template.fixed >= key.length * 0.4 && template.pattern.test(key)));
  // Inherited keys the app no longer draws, each once matched only by a template now through trFormat()
  // (table order): "Open all settings" by the dashboard's `${widget.label} settings` (now "{0} settings"),
  // and "Ring battery" by the Configure Devices card's `Ring ${name}` (now "Ring {0}").
  assert.deepEqual(unknown, ['Yes', 'Open all settings', 'Ring battery'].filter((key) => unknown.includes(key)), 'keys not found in app/');
  assert.deepEqual(extra.map(([key]) => key).filter(key => !literals.has(key)), [], 'new keys must match source literals exactly');
});

test('Korean values keep the slots of their keys and only the characters the glasses font draws', () => {
  for (const [index, [key, value]] of tableEntries().entries()) {
    const ordered = (text) => text.match(/\{\d+\}/g) ?? [];
    if (index >= inherited.count) {
      assert.deepEqual(ordered(value), ordered(key), `slots of ${key}`);
    } else {
      const slots = (text) => [...new Set(ordered(text))].sort().join();
      // The old disclaimer drops its English possessive, and some old strings reorder their slots.
      assert.equal(slots(value), slots(key).replace(',{2}', ''), `slots of ${key}`);
    }
    assert.match(value, /^[\n\x20-\x7e\uac00-\ud7a3]+$/, `characters of ${key}`);
  }
});

test('the Korean table keeps one glossary', () => {
  const values = tableEntries().map(([, value]) => value);
  const offenders = (pattern) => values.filter((value) => pattern.test(value));
  // phone = 휴대폰, watch = 워치, assistant = 어시스턴트, Bluetooth stays Latin, swipe = 밀기, calendar = 캘린더,
  // Glanceboard = 대시보드.
  assert.deepEqual(offenders(/(^|[^대])폰/), []);
  assert.deepEqual(offenders(/시계 (리모컨|앱|입력)|시계에|시계로/), []);
  assert.deepEqual(offenders(/비서/), []);
  assert.deepEqual(offenders(/블루투스|스와이프|달력|연결 끊|한눈보드/), []);
  // Product names stay as written.
  const { tr } = i18n('ko');
  for (const name of ['EvenHub', 'Faceclaw', 'Apple Watch']) assert.equal(tr(name), name);
  assert.equal(tr('Glanceboard'), '대시보드');
});

test('every Korean value, run through tr()/trFormat(), is whole Korean the lens font draws; English reads as the key', () => {
  const ko = i18n('ko'), en = i18n('en');
  const lvgl = require('./helpers/lvgl-font.cjs');
  const lvglFont = path.join(ROOT, 'app/fonts/source-han-sans/SourceHanSansSC-Light-20.lvgl.bin');
  const euckr = new TextDecoder('euc-kr');
  const ksx = new Set();
  for (let lead = 0xb0; lead <= 0xc8; lead++) {
    for (let trail = 0xa1; trail <= 0xfe; trail++) ksx.add(euckr.decode(new Uint8Array([lead, trail])));
  }
  const banned = [/(^|[^대])폰/, /시계 (리모컨|앱|입력)|시계에|시계로/, /비서/, /블루투스|스와이프|달력|연결 끊|한눈보드/];
  const edges = (text) => [text.match(/^\s*/)[0], text.match(/\s*$/)[0]];
  for (const [index, [key, value]] of tableEntries().entries()) {
    assert.notEqual(value.trim(), '', `value of ${key}`);
    assert.equal(ko.tr(key), value, `tr(${key})`);
    assert.equal(en.tr(key), key, `English tr(${key})`);
    const slotCount = Math.max(0, ...(key.match(/\{\d+\}/g) ?? []).map((slot) => Number(slot.slice(1, -1)) + 1));
    const filler = Array.from({ length: slotCount }, (_, slot) => `<slot ${slot}>`);
    const fill = (text) => text.replace(/\{(\d+)\}/g, (slot, at) => filler[at] ?? slot);
    assert.equal(en.trFormat(key, ...filler), fill(key), `English trFormat(${key})`);
    const korean = ko.trFormat(key, ...filler);
    assert.doesNotMatch(korean, /\{\d+\}/, `unfilled slot in ${key}`);
    if (index >= inherited.count) assert.deepEqual(edges(value), edges(key), `leading/trailing whitespace of ${key}`);
    for (const pattern of banned) assert.doesNotMatch(value, pattern, `glossary of ${key}`);
    for (const ch of value.replace(/[\n\x20-\x7e]/g, '')) {
      assert.ok(ksx.has(ch), `${ch} of ${key} is outside KS X 1001`);
      assert.ok(lvgl.lvglGlyph(lvglFont, ch.codePointAt(0)).length > 0, `${ch} of ${key} has no lens glyph`);
    }
  }
});

test('no tr()/trFormat() result has English source text concatenated to it', () => {
  // trFormat("... Tap Install Firmware to update it.", ...) + "Tap Install Firmware to update it." said the
  // sentence twice in English and left it English on the Korean screen: whole sentences go through the table.
  const isTr = (node) => ts.isCallExpression(node) && ['tr', 'trFormat', 'trHints'].includes(node.expression.getText());
  const isLiteral = (node) => ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node);
  const edge = (node, side) => {
    while (ts.isParenthesizedExpression(node) || (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken)) {
      node = ts.isParenthesizedExpression(node) ? node.expression : node[side];
    }
    return node;
  };
  const offenders = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!['i18n', 'firmware', 'fonts'].includes(entry.name)) walk(file);
        continue;
      }
      if (!entry.name.endsWith('.ts')) continue;
      const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
      const visit = (node) => {
        if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
          const left = edge(node.left, 'right'), right = edge(node.right, 'left');
          for (const [call, text] of [[left, right], [right, left]]) {
            if (isTr(call) && isLiteral(text) && /[A-Za-z]{2}/.test(text.text)) {
              offenders.push(`${path.relative(ROOT, file)}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1} ${JSON.stringify(text.text)}`);
            }
          }
        }
        ts.forEachChild(node, visit);
      };
      visit(source);
    }
  };
  walk(path.join(ROOT, 'app'));
  assert.deepEqual(offenders, []);
});

test('trFormat fills numbered slots in the active language, and English reads as the source', () => {
  const ko = i18n('ko'), en = i18n('en');
  assert.equal(ko.trFormat('Edit {0}', 'Hermes URL'), 'Hermes URL 편집');
  assert.equal(en.trFormat('Edit {0}', 'Hermes URL'), 'Edit Hermes URL');
  assert.equal(ko.trFormat('{0}% of {1}', 45, '2.1GB'), '2.1GB 중 45%');
  assert.equal(en.trFormat('{0}% of {1}', 45, '2.1GB'), '45% of 2.1GB');
  assert.equal(ko.trFormat('Not in the table {0}', 'x'), 'Not in the table x');
  assert.equal(ko.koreanDate(new Date(2026, 11, 4), 'short'), '12월 4일 (금)');
  assert.equal(ko.koreanDate(new Date(2028, 1, 29), 'long'), '2월 29일 화요일');
});

test('the status bar clock says the date and 오전/오후 in Korean, and stays English in English', () => {
  let format = '12h';
  const clock = (language) => loader({}, {
    './dashboard-settings': { timeFormatSetting: { get: () => format } }, '../i18n/ko': i18n(language),
  })('app/ui/clock-format.ts');
  const evening = new Date(2026, 11, 4, 19, 48), midnight = new Date(2026, 11, 4, 0, 7), noon = new Date(2026, 11, 4, 12, 0);
  const ko = clock('ko'), en = clock('en');
  assert.equal(ko.formatClockDate(evening), '12월 4일 (금)');
  assert.equal(ko.formatClockTime(evening), '오후 7:48');
  assert.equal(ko.formatClockTime(midnight), '오전 12:07');
  assert.equal(ko.formatClockTime(noon), '오후 12:00');
  assert.equal(en.formatClockDate(evening), 'Fri 4 Dec');
  assert.equal(en.formatClockTime(evening), '7:48 PM');
  format = '24h';
  assert.equal(ko.formatClockTime(evening), '19:48');
  assert.equal(en.formatClockTime(midnight), '0:07');
});

/** An onboarding or permissions view model over stubs, in one UI language. */
function phoneModels(language, { ios = false, glasses = 'g2', previewOnly = false } = {}) {
  class Observable { notifyPropertyChange() {} }
  const dialogs = [];
  const granted = () => false;
  const stub = new Proxy({}, { get: () => granted });
  const load = loader({ global: { isIOS: ios, isAndroid: !ios } }, {
    '@nativescript/core': {
      Observable, Frame: { topmost: () => null }, Screen: { mainScreen: { heightDIPs: 800 } },
      Application: { on() {}, off() {}, resumeEvent: 'resume' },
      Dialogs: { confirm: async (options) => { dialogs.push(options); return false; }, alert: async (options) => { dialogs.push(options); } },
    },
    '../i18n/ko': i18n(language),
    '../ui/dashboard-settings': { glassesTypeSetting: { get: () => glasses, set() {} } },
    '../g1/even-firmware': { EVEN_G1_RESTORE: { version: '1.6.6' } },
    './onboarding-state': { isPreviewOnlyMode: () => previewOnly, setOnboardingCompleted() {}, ownsRing: () => false, ownsWatch: () => false },
    './onboarding-navigation': { finishOnboardingNavigation() {} },
    '../native/ios-bluetooth': { iosBluetooth: () => ({ isAuthorized: () => false, onEvent: () => () => {} }) },
    '../native/media-controller': { mediaControllerBridge: { hasAccess: () => false } },
    '../g2/android-permissions': stub, '../native/calendar-permissions': stub, '../native/battery-optimization': stub,
    '../native/file-access': stub, '../native/notification-access': stub,
  });
  return { load, dialogs };
}

test('onboarding reads in Korean, with the product and maker kept in the Korean word order', () => {
  const { load } = phoneModels('ko', { previewOnly: true });
  const { OnboardingViewModel } = load('app/phone-ui/onboarding-view-model.ts');
  const splash = new OnboardingViewModel(1);
  assert.equal(splash.tagline, '거인의 얼굴 위에 올라앉아');
  assert.equal(splash.primaryLabel, '다음');
  const disclaimer = new OnboardingViewModel(2);
  assert.equal(disclaimer.headline, '시작하기 전에');
  assert.match(disclaimer.body, /^이 소프트웨어는 Even Realities G1, G2, RayNeo iO 스마트 안경용/);
  assert.match(disclaimer.body, /Even Realities 또는 RayNeo의 단독 재량에 따라/);
  assert.doesNotMatch(disclaimer.body.replace(/Even Realities|RayNeo iO|RayNeo|G1|G2/g, ''), /[A-Za-z]/, 'no English besides product names');
  assert.deepEqual([disclaimer.primaryLabel, disclaimer.secondaryLabel], ['동의', '뒤로']);
  const firmware = new (phoneModels('ko', { glasses: 'g1' }).load('app/phone-ui/onboarding-view-model.ts').OnboardingViewModel)(3);
  assert.equal(firmware.headline, '커스텀 펌웨어 필요');
  assert.match(firmware.body, /Even Realities G1 안경에서만 실행됩니다/);
  assert.match(firmware.body, /공식 펌웨어 1\.6\.6 버전으로 되돌릴 수 있습니다/);
  assert.equal(firmware.body.split('\n\n').length, 3, 'the same three paragraphs as English');
});

test('onboarding in English is the original copy', () => {
  const { OnboardingViewModel } = phoneModels('en', { previewOnly: true }).load('app/phone-ui/onboarding-view-model.ts');
  const disclaimer = new OnboardingViewModel(2);
  assert.equal(disclaimer.body, "This software provides a custom user interface and functionality for the Even Realities G1 and G2 and RayNeo iO smart glasses. It is not created or supported by Even Realities or RayNeo. If this software somehow breaks your headset, this is not their fault and is not covered by the hardware's warranty. If this software doesn't break your headset, using this software may void the hardware's warranty anyways, at the sole discretion of Even Realities or RayNeo. This software is beta; don't rely on it for anything critically important.");
  const firmware = new (phoneModels('en', { glasses: 'rayneo-io' }).load('app/phone-ui/onboarding-view-model.ts').OnboardingViewModel)(3);
  assert.equal(firmware.body, "Faceclaw only runs on RayNeo iO glasses that have Faceclaw's custom firmware installed. Next, Faceclaw will pair with your glasses, check their firmware, and install the custom firmware if it isn't there yet.\n\nFlashing replaces the official firmware. You can return to RayNeo's firmware later from Faceclaw's menu. Installing custom firmware is not covered by warranty.\n\nNot ready? Go back to Your Devices and choose Preview Only to explore Faceclaw on your phone's screen instead.");
});

test('the Permissions cards, badge, instructions and warning read in Korean', async () => {
  const { load, dialogs } = phoneModels('ko');
  const { PermissionsViewModel } = load('app/phone-ui/permissions-view-model.ts');
  const model = new PermissionsViewModel({ onboarding: true });
  const nearby = model.cards.find((card) => card.id === 'nearby-devices');
  assert.deepEqual([nearby.title, nearby.description], ['근처 기기', 'Bluetooth로 스마트 안경과 통신하는 데 필요합니다.']);
  assert.ok(model.cards.every((card) => card.optionalLabel === '선택' && /[\uac00-\ud7a3]/.test(card.title + card.description)));
  assert.match(model.instructions, /^Faceclaw가 쓰는 Android 권한입니다\./);
  assert.equal(model.primaryLabel, '계속');
  await model.onPrimaryTap();
  assert.deepEqual([dialogs[0].title, dialogs[0].okButtonText, dialogs[0].cancelButtonText], ['권한 누락', '계속', '돌아가기']);
  const english = new (phoneModels('en').load('app/phone-ui/permissions-view-model.ts').PermissionsViewModel)({ onboarding: true });
  assert.equal(english.instructions, 'Faceclaw uses these Android permissions. Tap a card to grant one; a checkmark means it is already granted. Optional permissions can also be granted later, from the Permissions item in the main-screen menu.');
  assert.equal(english.cards[0].optionalLabel, 'Optional');
});

test('localizePage translates screen-reader labels too, and switches them back to English', () => {
  const store = new Map();
  const ko = loader({}, { '../native/settings-store': { getStringSetting: (key, fallback) => store.get(key) ?? fallback, setStringSetting() {} } })('app/i18n/ko.ts');
  const { localizePage } = loader({}, { './ko': ko })('app/i18n/phone-localize.ts');
  const view = (props, children = []) => ({ ...props, eachChild: (fn) => children.forEach(fn) });
  const voice = view({ accessibilityLabel: 'Voice input' });
  const wake = view({ text: '\u25cf\u25cf wake' });
  const page = view({}, [voice, wake, view({ accessibilityLabel: 'More options' })]);
  localizePage(page);
  assert.equal(voice.accessibilityLabel, '음성 입력');
  assert.equal(wake.text, '더블탭 화면 켜기');
  store.set('ui.language', 'en');
  localizePage(page);
  assert.equal(voice.accessibilityLabel, 'Voice input');
  assert.equal(wake.text, '\u25cf\u25cf wake');
});

test('the glasses edit screens and Settings values read in Korean', () => {
  const preview = require('../scripts/render-fork-preview.cjs');
  const env = preview.createEnv(preview.REPO_ROOT);
  const settings = env.load('app/ui/dashboard-settings.ts');
  const { tr } = env.load('app/i18n/ko.ts');
  assert.equal(settings.assistantHermesUrlSetting.glassesEditTitle, 'Hermes URL 편집');
  assert.equal(settings.assistantHermesUrlSetting.editorTitle, 'Hermes API 서버(예: http://host:8642/v1)');
  assert.equal(settings.autoBrightnessCurveSetting.glassesEditTitle, '자동 밝기 곡선 편집', 'the default "Edit <label>" title');
  assert.equal(tr(settings.uiDepthSetting.displayValue('48')), '+48(가깝게)');
  assert.equal(tr(settings.menuAnimationSetting.displayValue('disabled')), '사용 안 함');
  assert.equal(tr(settings.phoneBatteryVisibilitySetting.description), '상단 바에 휴대폰 배터리를 표시할 때를 정합니다. 항상, 50% 미만일 때만, 또는 표시 안 함 중에서 고릅니다.');
  assert.equal(tr(settings.newNotificationDisplaySetting.displayValue('5s')), '5초');
  assert.equal(tr(settings.newNotificationDisplaySetting.displayValue('15s')), '15초');
  assert.equal(tr(settings.screenTimeoutSetting.displayValue('30s')), '30초');
  env.store.set('ui.language', 'en');
  assert.equal(settings.assistantHermesUrlSetting.glassesEditTitle, 'Edit Hermes URL');
  assert.equal(settings.autoBrightnessCurveSetting.glassesEditTitle, 'Edit Auto light curve');
  assert.equal(settings.uiDepthSetting.displayValue('48'), '+48 (nearer)');
  assert.equal(tr(settings.newNotificationDisplaySetting.displayValue('5s')), '5s');
  assert.equal(tr(settings.screenTimeoutSetting.displayValue('30s')), '30s');
});

test('composed settings keep their Korean help and exact English, including the threshold units', () => {
  const preview = require('../scripts/render-fork-preview.cjs');
  const env = preview.createEnv(preview.REPO_ROOT);
  const settings = env.load('app/ui/dashboard-settings.ts');
  const privacy = settings.dataCollectionSetting;
  const bridge = settings.assistantBridgeHostSetting;
  assert.match(privacy.description, /^Google ML Kit 번역.*API 키 종류 추가\(키 제외\)/);
  assert.match(bridge.description, /TLS 없이 연결합니다.*wss:\/\/ 또는 ws:\/\//);
  const samples = [
    [settings.nightscoutMaxCannulaAgeSetting, '캐뉼라 사용 시간 한도 (시간; 0 = 꺼짐)', 'Max cannula age (h; 0 = off)', '2 시간', '2 h'],
    [settings.nightscoutCartridgeLowSetting, '카트리지 잔량 기준 (U; 0 = 꺼짐)', 'Cartridge low threshold (U; 0 = off)', '2 U', '2 U'],
    [settings.nightscoutBatteryLowSetting, '배터리 전압 기준 (V; 0 = 꺼짐)', 'Battery voltage threshold (V; 0 = off)', '2 V', '2 V'],
    [settings.nightscoutMaxLoopAgeSetting, '루프 실행 간격 한도 (분; 0 = 꺼짐)', 'Max time since last loop (min; 0 = off)', '2 분', '2 min'],
  ];
  for (const [setting, title, , value] of samples) {
    assert.equal(setting.editorTitle, title);
    assert.equal(setting.displayValue('2'), value);
    assert.equal(setting.displayValue('0'), '꺼짐');
    assert.match(setting.description, /경고합니다\. 끄려면 0을 입력하세요\.$/);
  }
  env.store.set('ui.language', 'en');
  for (const [setting, , title, , value] of samples) {
    assert.equal(setting.editorTitle, title);
    assert.equal(setting.displayValue('2'), value);
    assert.equal(setting.displayValue('0'), 'Off');
    assert.match(setting.description, /\. Enter 0 to disable\.$/);
  }
  assert.equal(bridge.description, 'Hostname or IP address (e.g. a Tailscale address) of the machine running the agent bridge, dialed without TLS on the Bridge port. A full wss:// (or ws://) address is used as written instead, for a bridge behind a TLS proxy such as `tailscale serve`.');
});

test('Korean settings help and pairing/token menu paint fit the HUD with the bundled Hangul advances', async () => {
  const preview = require('../scripts/render-fork-preview.cjs');
  const snapshot = { state: 'pairing', pairing: { kind: 'entry' }, scanResults: [], busy: false, saved: null };
  const env = preview.createEnv(preview.REPO_ROOT, { overrides: {
    'g2/keyboard/service': { keyboardService: { snapshot: () => snapshot, subscribe: () => () => {}, bridge: {} } },
    'remote/service': { remoteTokens: { list: () => [] }, remoteInputStatus: () => '토큰이 없어 수신을 중지했습니다.' },
  } });
  const { GrayImage } = env.load('app/graphics/image.ts');
  const { SettingsPanelLayer } = env.load('app/ui/dashboard/settings-panel.ts');
  const { dataCollectionSetting, assistantBridgeHostSetting, enumSettingMenuItem, textSettingMenuItem } = env.load('app/ui/dashboard-settings.ts');
  const { keyboardSettingsMenuItem } = env.load('app/ui/keyboard-settings.ts');
  const { remoteInputMenuItem } = env.load('app/ui/dashboard/remote-input-menu.ts');
  const push = [];
  const view = { width: 476, height: 192, padding: { left: 8, right: 8, top: 8, bottom: 8 } };
  const ctx = { stack: { getBaseSize: () => view, isFocused: () => true, push: layer => push.push(layer) }, actions: { requestRender() {} } };
  const text = [];
  const drawText = GrayImage.prototype.drawText;
  GrayImage.prototype.drawText = function(font, x, y, value, level) {
    if (value) text.push({ value, x, y, right: x + font.measureText(value), bottom: y + font.lineHeight });
    return drawText.call(this, font, x, y, value, level);
  };
  const click = { type: 'click', timestampMs: 0 };
  for (const [item, suffix] of [[enumSettingMenuItem(dataCollectionSetting), '키 제외).'],
    [textSettingMenuItem(assistantBridgeHostSetting), '주소를 그대로 사용합니다.']]) {
    const panel = new SettingsPanelLayer([{ label: 'Settings', items: [item] }]);
    await panel.handleInput(click, ctx);
    const overlay = new GrayImage(view.width, view.height);
    panel.paintDescriptionOverlay(overlay, ctx);
    assert.ok(text.map(({value}) => value).join(' ').endsWith(suffix), text.map(({value}) => value).join('|'));
    for (const row of text.splice(0)) assert.ok(row.right <= view.width - view.padding.right && row.bottom <= view.height - view.padding.bottom, row.value);
    assert.ok(panel.paint(ctx).withDrawsBaked().pixels.some(pixel => pixel > 1));
    text.length = 0;
  }
  for (const [item, expected] of [[keyboardSettingsMenuItem(), '이 코드로 페어링'], [remoteInputMenuItem(), '토큰 만들기']]) {
    item.onSelect(ctx);
    const layer = push.pop();
    const image = layer.paint(ctx, () => new GrayImage(view.width, view.height));
    assert.ok(text.some(row => row.value === expected));
    for (const row of text.splice(0)) assert.ok(row.right <= (view.width + 320) / 2 && row.bottom <= view.height, row.value);
    assert.ok(image.withDrawsBaked().pixels.some(pixel => pixel > 1));
  }
});

test('Korean speaker actions still dispatch rename and color selection; English button text is unchanged', async () => {
  for (const language of ['ko', 'en']) {
    const profile = { id: 3, name: 'Alice', tag: '', segmentCount: 1 };
    const dialogs = [];
    const select = [];
    const change = [];
    const load = loader({ global: { isAndroid: true } }, {
      '@nativescript/core': {
        Observable: class { notifyPropertyChange() {} },
        action: async options => { dialogs.push(options); return options.actions[select.shift()]; },
        prompt: async options => { dialogs.push(options); return { result: true, text: 'Alice Kim' }; },
      },
      '../i18n/ko': i18n(language), './conversation-format': {},
      '../apps/microphones/speakers': { speakerRegistry: {
        reload() {}, all: () => [profile], byId: () => profile,
        rename: (id, name) => change.push([id, name]), setColor: (id, color) => change.push([id, color]),
      } },
    });
    const vm = new (load('app/phone-ui/speakers-view-model.ts').SpeakersViewModel)();
    select.push(1);
    await vm.onSpeakerTap(profile.id);
    assert.equal(dialogs[0].actions[1], language === 'ko' ? '이름 변경' : 'Rename');
    assert.equal(dialogs[1].title, language === 'ko' ? '화자 이름 변경' : 'Rename speaker');
    assert.deepEqual(change, [[3, 'Alice Kim']]);
    select.push(3, 0);
    await vm.onSpeakerTap(profile.id);
    assert.equal(dialogs[3].actions[0], language === 'ko' ? '하늘색 (#4FC3F7)' : 'Sky (#4FC3F7)');
    assert.deepEqual(change.at(-1), [3, '#4FC3F7']);
  }
});

test('the onboarding firmware check says each sentence once: the original English, or Korean only', () => {
  const statuses = (language) => {
    const load = loader({ global: { isAndroid: false, isIOS: false } }, {
      '@nativescript/core': { Observable: class { notifyPropertyChange() {} }, Frame: { topmost: () => null } },
      '../i18n/ko': i18n(language),
      '../g2/reconnect-policy': { resumeAutoReconnect() {} },
      './onboarding-navigation': { finishOnboardingNavigation() {} },
      '../native/ble-permissions': { ensureBlePermissions: async () => {} },
      '../g2/device-addresses': { isValidMacAddress: () => true, loadDeviceAddresses: () => ({}), loadPairedGlassesIdentity: () => null },
      '../g2/firmware-builder': { downloadAndExtractEvenHubFonts: async () => {}, hasExtractedEvenHubFonts: () => true },
      '../native/device-info-probe': { DeviceInfoProbe: class {} },
      '../native/g1-flasher': { G1Flasher: class {} },
      '../g1/addresses': { saveG1Pair() {} },
      '../g1/arm-scanner': { G1ArmScanner: class {} },
      '../g1/firmware/g1v0-image': { G1V0_IMAGE: { version: '0.5.70' } },
      '../native/rayneo-flasher': { RayNeoFlasher: class {} },
      '../rayneo/firmware/cfw-patches': { RAYNEO_FIRMWARE: { stockVersion: '1.0.4.12', cfwRevision: 7 } },
      '../ui/dashboard-settings': { glassesTypeSetting: { get: () => 'g2' } },
      './onboarding-state': { setOnboardingCompleted() {}, setPreviewOnlyMode() {} },
    });
    const model = new (load('app/phone-ui/onboarding-firmware-check-view-model.ts').OnboardingFirmwareCheckViewModel)();
    return [
      ['older-faceclaw', '2.0.1.14', { kind: 'faceclaw', version: 3 }],
      ['older-faceclaw', '', { kind: 'faceclaw', version: 3 }],
      ['other-custom', '2.0.1.14', { kind: 'other', text: 'OtherCFW/3' }],
      ['flashable-stock', '2.0.1.14', { kind: 'stock' }],
    ].map(([kind, version, extension]) => {
      model.applyClassification(kind, version, extension);
      return model.status;
    });
  };
  const required = loader({}, {})('app/g2/firmware-compat.ts').REQUIRED_FACECLAW_FIRMWARE_VERSION;
  const en = statuses('en'), ko = statuses('ko');
  assert.deepEqual(en, [
    `Your glasses run Faceclaw firmware revision 3, based on stock 2.0.1.14. This version of Faceclaw needs revision ${required}. Tap Install Firmware to update it.`,
    `Your glasses run Faceclaw firmware revision 3. This version of Faceclaw needs revision ${required}. Tap Install Firmware to update it.`,
    `Your glasses run custom firmware from a different source (reported "OtherCFW/3"), based on stock 2.0.1.14. Faceclaw needs its own custom firmware (revision ${required}). Tap Install Firmware to replace the current firmware with it.`,
    "Your glasses run stock firmware 2.0.1.14. This is compatible \u2014 tap Install Firmware to flash Faceclaw's custom firmware.",
  ]);
  assert.deepEqual(ko, [
    `안경의 현재 펌웨어: Faceclaw 펌웨어 리비전 3, 기본 펌웨어 2.0.1.14 기반. 이 Faceclaw 버전에 필요한 리비전은 ${required}입니다. 업데이트하려면 펌웨어 설치를 탭하세요.`,
    `안경의 현재 펌웨어: Faceclaw 펌웨어 리비전 3. 이 Faceclaw 버전에 필요한 리비전은 ${required}입니다. 업데이트하려면 펌웨어 설치를 탭하세요.`,
    `안경의 현재 펌웨어: 다른 곳에서 만든 맞춤 펌웨어(보고된 이름: "OtherCFW/3"), 기본 펌웨어 2.0.1.14 기반. Faceclaw 맞춤 펌웨어(리비전 ${required})가 필요합니다. 현재 펌웨어를 교체하려면 펌웨어 설치를 탭하세요.`,
    '안경의 기본 펌웨어 2.0.1.14 버전은 호환됩니다. Faceclaw 맞춤 펌웨어를 설치하려면 펌웨어 설치를 탭하세요.',
  ]);
  for (const status of [...en, ...ko]) {
    const sentences = status.split(/(?<=[.?])\s*(?=\S)/);
    assert.equal(new Set(sentences).size, sentences.length, status);
    assert.equal(status.split(/Tap Install Firmware|tap Install Firmware|펌웨어 설치를 탭/).length, 2, `one install instruction: ${status}`);
  }
  for (const status of ko) assert.doesNotMatch(status.replace(/Faceclaw|OtherCFW/g, ''), /[A-Za-z]/, status);
});

test('Settings > Keyboard paints the scan results and the code check in Korean, and the original English with "en"', () => {
  const preview = require('../scripts/render-fork-preview.cjs');
  const cases = [
    [{ state: 'idle', scanResults: [{ hid: false, name: 'Speaker', address: 'AA:BB:CC:DD:EE:FF', addressType: 0 }], busy: false, saved: null },
      ['Bluetooth 키보드', '키보드를 찾지 못했습니다.', '키보드를 페어링 모드로 전환하세요.', '기타 기기 1개 보기', '다시 검색'],
      ['Bluetooth keyboard', 'No keyboards found.', 'Put it in pairing mode.', 'Show 1 other device', 'Scan again']],
    [{ state: 'pairing', pairing: { kind: 'compare', value: 123456 }, scanResults: [], busy: false, saved: null },
      ['Bluetooth 키보드', '키보드 페어링 중...', '키보드에 123 456 코드가 표시되나요?', '예, 페어링', '아니요'],
      ['Bluetooth keyboard', 'Pairing with keyboard...', 'Does the keyboard show 123 456?', 'Yes, pair', 'No']],
  ];
  for (const [snapshot, korean, english] of cases) {
    for (const [language, expected] of [['ko', korean], ['en', english]]) {
      const env = preview.createEnv(preview.REPO_ROOT, { overrides: {
        'g2/keyboard/service': { keyboardService: { snapshot: () => snapshot, subscribe: () => () => {}, bridge: {} } },
      } });
      env.store.set('ui.language', language);
      const { GrayImage } = env.load('app/graphics/image.ts');
      const { keyboardSettingsMenuItem } = env.load('app/ui/keyboard-settings.ts');
      const view = { width: 476, height: 192, padding: { left: 8, right: 8, top: 8, bottom: 8 } };
      const push = [];
      const ctx = { stack: { getBaseSize: () => view, isFocused: () => true, push: (layer) => push.push(layer) }, actions: { requestRender() {} } };
      const rows = [];
      const drawText = GrayImage.prototype.drawText;
      GrayImage.prototype.drawText = function(font, x, y, value, level) {
        if (value) rows.push({ value, right: x + font.measureText(value), bottom: y + font.lineHeight });
        return drawText.call(this, font, x, y, value, level);
      };
      keyboardSettingsMenuItem().onSelect(ctx);
      push.pop().paint(ctx, () => new GrayImage(view.width, view.height));
      assert.deepEqual(rows.map(({ value }) => value), expected);
      for (const row of rows) assert.ok(row.right <= (view.width + 320) / 2 && row.bottom <= view.height, row.value);
    }
  }
});

/** What a screen's paint draws, through the real fonts: each piece of text and its right edge. */
function captureText(env, paint) {
  const { GrayImage } = env.load('app/graphics/image.ts');
  const rows = [];
  const drawText = GrayImage.prototype.drawText;
  GrayImage.prototype.drawText = function(font, x, y, value, level) {
    if (value) rows.push({ value, right: x + font.measureText(value), bottom: y + font.lineHeight });
    return drawText.call(this, font, x, y, value, level);
  };
  try { paint(GrayImage); } finally { GrayImage.prototype.drawText = drawText; }
  return rows;
}

test('the dashboard (Glanceboard), Nightscout and text-edit screens paint in Korean, and the original English with "en"', () => {
  const preview = require('../scripts/render-fork-preview.cjs');
  const view = { width: 576, height: 288, padding: { left: 8, right: 8, top: 8, bottom: 8 } };
  const ctx = { stack: { getBaseSize: () => view, isFocused: () => true, push() {} }, actions: { requestRender() {} } };
  const screens = (language) => {
    const env = preview.createEnv(preview.REPO_ROOT, { language, overrides: {
      'native/nightscout-bridge': { nightscoutBridge: { snapshot: () => ({ configurationMissing: true }) } },
    } });
    const { GlanceboardHomeLayer } = env.load('app/apps/glanceboard/glanceboard-app.ts');
    const { MenuLayer, menuHeadingItem } = env.load('app/ui/menu.ts');
    const { NightscoutLayer } = env.load('app/apps/nightscout/nightscout.ts');
    const settings = env.load('app/ui/dashboard-settings.ts');
    const glance = env.load('app/apps/glanceboard/glanceboard-settings.ts');
    const paint = (layer) => captureText(env, (GrayImage) => layer.paint(ctx, () => new GrayImage(view.width, view.height)));
    return {
      home: paint(new GlanceboardHomeLayer(() => {})),
      settings: paint(new MenuLayer('Glanceboard settings', [menuHeadingItem('Layout'), menuHeadingItem('Trigger'),
        settings.toggleSettingMenuItem(glance.glanceShowOnLongPressSetting)], { page: true })),
      nightscout: paint(new NightscoutLayer()),
      edit: paint(new settings.EditTextSettingLayer(settings.nightscoutMissedBolusCooldownSetting)),
      values: [glance.glanceTapDurationSetting.displayValue('5s'), glance.glanceTapDurationSetting.displayValue('1min'),
        glance.glanceTiltTimeoutSetting.displayValue('60s'), glance.glanceDepthSetting.displayValue('16'),
        settings.nightscoutMissedBolusCooldownSetting.displayValue('120')],
    };
  };
  const ko = screens('ko'), en = screens('en');
  const text = (rows) => rows.map(({ value }) => value);
  const korean = /^[^A-Za-z]*$/;

  // The entry page: the intro paragraph and the menu, inside the left half, in Korean.
  const home = text(ko.home);
  assert.ok(home.includes('내용 선택') && home.includes('대시보드 사용'), home.join('|'));
  assert.equal(home.slice(1, home.indexOf('대시보드 사용')).join(' '), '대시보드는 빠르게 확인할 정보를 모아 보여 주는 화면입니다. 화면이 꺼진 상태에서 탭하거나 길게 누르고 있으면 대시보드가 나타나고, 잠시 뒤 자동으로 닫힙니다.');
  for (const row of ko.home.slice(0, home.indexOf('설정') + 1)) {
    assert.match(row.value, korean);
    assert.ok(row.right <= view.width / 2, row.value);
  }
  const english = text(en.home);
  assert.equal(english.slice(1, english.indexOf('Enable Glanceboard')).join(' '), "Your Glanceboard is a display for things you want to look at quickly. Starting from the screen being off, you can show the glanceboard with a tap or long-press-and-hold. It will close automatically.");
  assert.ok(english.includes('Select Contents'));

  // Settings: the title, the section headings (capitals only in English) and a row.
  assert.deepEqual(text(ko.settings).slice(0, 4), ['대시보드 설정', '배치', '표시 방법', '길게 누르면 표시']);
  assert.deepEqual(text(en.settings).slice(0, 4), ['Glanceboard settings', 'LAYOUT', 'TRIGGER', 'Show on long press']);
  assert.deepEqual(ko.values, ['5초', '1분', '60초', '+16(가깝게)', '120 분']);
  assert.deepEqual(en.values, ['5 s', '1 min', '60 s', '+16 (nearer)', '120 min']);

  // Nightscout before it is set up: Korean help wrapped inside the window; the same English sentences.
  assert.deepEqual(text(ko.nightscout), ['Nightscout', 'Nightscout 설정이 필요합니다.', '길게 눌러 메뉴를 열고 설정을 골라 사이트 URL과 API 토큰을 입력하세요.']);
  for (const row of ko.nightscout) assert.ok(row.right <= view.width - view.padding.right, row.value);
  assert.equal(text(en.nightscout).slice(1).join(' '), 'Nightscout needs configuration. Long-press for the menu, then pick Settings to set the site URL and API token.');

  // The glasses' text-edit page ends on its back hint.
  assert.equal(text(ko.edit).at(-1), '더블탭 뒤로');
  assert.equal(text(en.edit).at(-1), '\u25cf\u25cf back');
});

test('the dashboard slot picker, the font picker and the voice dialog paint in Korean, and the original English with "en"', async () => {
  const preview = require('../scripts/render-fork-preview.cjs');
  const view = { width: 576, height: 288, padding: { left: 8, right: 8, top: 8, bottom: 8 } };
  const screens = async (language) => {
    let status = null;
    const env = preview.createEnv(preview.REPO_ROOT, { language, overrides: {
      'graphics/installed-fonts': { listInstalledFonts: () => [] },
      'native/anthropic': { refineDictation() { return { cancel() {} }; } },
      'native/voice-control': { voiceControlBridge: {
        onTranscript: () => () => {}, onSpeechEnd: () => () => {}, cancelPushToTalk() {},
        onStatus(listener) { status = listener; return () => {}; },
      } },
    } });
    const pushed = [];
    const ctx = { stack: { getBaseSize: () => view, isFocused: () => true, push: (layer) => pushed.push(layer) }, actions: { requestRender() {} } };
    const paint = (layer) => captureText(env, (GrayImage) => layer.paint(ctx, () => new GrayImage(view.width, view.height)));

    // A tap on the first slot of Select Contents opens its picker.
    const { GlanceboardHomeLayer } = env.load('app/apps/glanceboard/glanceboard-app.ts');
    const home = new GlanceboardHomeLayer(() => {});
    home.focus = 'preview';
    await home.handleInput({ type: 'click' }, ctx);
    const slotPicker = paint(pushed.pop());

    // The dashboard's font row, as Settings opens it (glanceboard-app.ts).
    const { uiFontOverridePickerMenuItem } = env.load('app/ui/font-picker.ts');
    uiFontOverridePickerMenuItem({ getSelection: () => null, setSelection() {} }, { title: 'Glanceboard font', description: '' }).onSelect(ctx);
    const fontPicker = paint(pushed.pop());

    // The voice dialog: starting, listening, then the menu once the button is released.
    const { VoiceInputLayer } = env.load('app/ui/shell/voice-input.ts');
    const voice = new VoiceInputLayer({ onClosed() {}, dismiss() {},
      actions: { requestRender() {}, startVoiceCapture() {}, stopVoiceCapture() {} },
      sendTargets: [{ id: 'assistant', label: 'Send to Assistant', onSend() {} }] });
    voice.startCapture();
    status({ status: 'Starting microphone...', listening: false, detail: 'Allow microphone access in the prompt on your phone.' });
    const starting = paint(voice);
    status({ status: 'Listening...', listening: true, detail: '' });
    const listening = paint(voice);
    voice.endCapture();
    const menu = paint(voice);
    return { slotPicker, fontPicker, starting, listening, menu };
  };
  const ko = await screens('ko'), en = await screens('en');
  const text = (rows) => rows.map(({ value }) => value);

  assert.deepEqual(text(ko.slotPicker).slice(0, 3), ['왼쪽 위', '비어 있음', '시스템 카드 *']);
  assert.deepEqual(text(en.slotPicker).slice(0, 3), ['Top left', 'Empty', 'System card *']);

  assert.deepEqual(text(ko.fontPicker).slice(0, 3), ['대시보드 글꼴', '글꼴', 'UI 글꼴과 같음']);
  assert.deepEqual(text(en.fontPicker).slice(0, 3), ['Glanceboard font', 'Font', 'Same as UI font']);

  assert.deepEqual(text(ko.starting), ['음성', '마이크를 켜는 중...', '휴대폰에 뜬 요청에서 마이크 접근을 허용하세요.', '더블탭 닫기']);
  assert.deepEqual(text(en.starting), ['Voice', 'Starting microphone...', 'Allow microphone access in the prompt on your phone.', '\u25cf\u25cf close']);
  assert.deepEqual(text(ko.listening).slice(0, 3), ['음성 \u25cf', '듣는 중...', '듣는 중...']);
  assert.deepEqual(text(en.listening).slice(0, 3), ['Voice \u25cf', 'Listening...', 'Listening...']);
  assert.deepEqual(text(ko.menu), ['음성', '보내기, 계속, 버리기 중 선택', '(인식된 말 없음)', '어시스턴트에게 보내기', '계속(LLM API 키 필요)', '버리기']);
  assert.deepEqual(text(en.menu), ['Voice', 'Send, continue, or discard?', '(no speech detected)', 'Send to Assistant', 'Continue (Needs LLM API key)', 'Discard']);
  for (const screen of [ko.slotPicker, ko.fontPicker, ko.starting, ko.listening, ko.menu]) {
    for (const row of screen) assert.ok(row.right <= view.width, row.value);
  }
});

test('listening windows and full AI chat paint Korean with the bundled font and preserve English', () => {
  const preview = require('../scripts/render-fork-preview.cjs');
  // A bordered RayNeo iO window is narrower and shorter than the G2 band.
  const view = { width: 476, height: 192, edges: { left: 'border', right: 'border', top: 'border', bottom: 'border' },
    padding: { left: 8, right: 8, top: 8, bottom: 8 } };
  const transcript = [{ role: 'user', text: '안녕하세요.' }, { role: 'assistant', text: '반갑습니다.' }];
  const record = { id: '1', model: 'auto', reasoning: 'default', history: { transcript } };
  const voice = loader({}, {
    './cloud-stt-provider': {}, './speech-analyzer-stt.ios': {}, './mic-recorder.ios': {}, '../i18n/ko': i18n('en'),
  })('app/native/voice-control.ios.ts').voiceControlBridge;
  const env = preview.createEnv(ROOT, { language: 'ko', settings: [['hud.compactKorean', false]], overrides: {
    'native/voice-control': { voiceControlBridge: voice },
    'native/frame-timings': { startFrame: () => 1, finishFrame() {}, annotateFrame() {},
      span: (_id, _name, fn) => fn(), spanCurrent: (_name, fn) => fn(), runWithFrame: (_id, fn) => fn() },
    'ui/shell/shell': { shell: { setTrayIcon() {}, isWindowFocused: () => true, isWindowVisible: () => true,
      getAssistantConversations: () => ({ current: () => record, title: () => '안녕하세요.', onChanged: () => () => {} }) } },
    'apps/translate/translate-settings': { resolveTranslateProvider: () => null },
  } });
  const options = { actions: {}, submitFrame: async () => {}, setSurfaceVisible() {}, removeSurface() {}, onClosed() {},
    startContinuousVoiceCapture() {}, stopContinuousVoiceCapture() {} };
  const translate = env.load('app/apps/translate/translate-app.ts').createTranslateAppWindow(options);
  const transcribe = env.load('app/apps/transcribe/transcribe-app.ts').createTranscribeAppWindow(options);
  const chat = env.load('app/apps/ai-chat/ai-chat-app.ts').createAiChatWindow(options);
  const paint = ({ stack }, viewport = view) => {
    stack.setBaseSize(viewport);
    let image;
    const rows = captureText(env, () => { image = stack.paint()[0].image; });
    return { rows, viewport, ink: image.withDrawsBaked().pixels.filter(pixel => pixel > 1).length / (image.width * image.height) };
  };
  const text = rows => rows.map(({ value }) => value);
  const chatView = { ...view, width: 576, height: 260 };
  const ko = [paint(translate), paint(transcribe), paint(chat, chatView)];
  assert.deepEqual(text(ko[0].rows).slice(0, 2), ['통역', ' / 설정 필요']);
  const setup = text(ko[0].rows).slice(2);
  assert.ok(setup.length + 1 <= 7, `${setup.length} body lines plus header: ${setup.join(' | ')}`);
  assert.equal(setup.join(' '), '통역에는 여러 언어를 인식하는 엔진이 필요합니다. 설정 > API 키에서 ElevenLabs, OpenAI 또는 Soniox 키를 추가하거나 설정 > 음성에서 Whisper 서버를 선택해 URL을 입력하세요. 탭해서 다시 확인하세요.');
  assert.deepEqual(text(ko[1].rows), ['받아쓰기', ' / 음성 입력 준비가 되었습니다.']);
  assert.ok(text(ko[2].rows).includes('나: 안녕하세요.'));
  assert.ok(text(ko[2].rows).includes('AI 답변: 반갑습니다.'));
  assert.ok(text(ko[2].rows).includes('길게 눌러 말하고 떼면 전송'));
  assert.match(text(ko[2].rows).join(' '), /자동 \/ 기본 추론.*탭 메뉴.*더블탭 뒤로.*길게 말하기/);
  for (const { rows, viewport, ink } of ko) {
    assert.ok(ink <= 0.25, `${(ink * 100).toFixed(2)}% lit`);
    for (const row of rows) {
      assert.ok(row.right <= viewport.width - viewport.padding.right && row.bottom <= viewport.height, row.value);
    }
  }

  // Keep the same windows/transcript entries alive: language changes must not reuse cached Korean rows.
  env.load('app/i18n/ko.ts').setUiLanguage('en');
  const en = [paint(translate), paint(transcribe), paint(chat, chatView)].map(({ rows }) => text(rows));
  assert.deepEqual(en[0].slice(0, 2), ['Translate', ' · Setup needed']);
  assert.equal(en[0].slice(2).join(' '), 'Translate needs a transcription provider that understands any language: add an ElevenLabs, OpenAI, or Soniox API key (Settings > API Keys), or choose Whisper server in Settings > Voice and set its URL. Tap to check again.');
  assert.deepEqual(en[1], ['Transcribe', ' · Voice input ready.']);
  assert.ok(en[2].includes('You: 안녕하세요.'));
  assert.ok(en[2].includes('AI: 반갑습니다.'));
  assert.ok(en[2].includes('Hold to speak; release to send'));
  assert.match(en[2].join(' '), /Auto · default reasoning.*● menu.*●● back.*— hold to talk/);
});

test('Disconnect Other Apps reads in Korean with the Korean button names; English is the original copy', () => {
  const page = (language, { ios = false, glasses = 'g2', ring = false } = {}) => {
    const load = loader({ global: { isIOS: ios, isAndroid: !ios } }, {
      '@nativescript/core': { Frame: { topmost: () => null }, Observable: class { notifyPropertyChange() {} }, Screen: { mainScreen: { widthDIPs: 400 } } },
      '../i18n/ko': i18n(language),
      '../native/even-app-conflict': { openEvenAppSettings() {} },
      '../ui/dashboard-settings': { glassesTypeSetting: { get: () => glasses } },
      './onboarding-state': { hasCompletedOnboarding: () => false, ownsRing: () => ring },
    });
    const model = new (load('app/phone-ui/onboarding-unpair-view-model.ts').OnboardingUnpairViewModel)();
    return [model.otherAppsInstructions, model.evenAppInstructions];
  };
  const cases = [{ ios: true, ring: true }, { glasses: 'rayneo-io', ring: true }, {}];
  assert.deepEqual(cases.map((options) => page('en', options)), [
    ["Your glasses can only be connected to one app or phone at a time. If they're connected to another app (such as Even Realities or MentraOS) or another phone, disconnect them there before continuing. If nothing else is connected, you can continue.",
      'If you use the Even Realities app, go to Home, select your glasses, open the Connection submenu, and press Disconnect. Then go back to Home and disconnect your R1 ring the same way.'],
    ["Your glasses can only be connected to one app or phone at a time. If they're connected to another app or another phone, disconnect them there before continuing. If nothing else is connected, you can continue.",
      'If your R1 ring is connected to the Even Realities app, go to Home, select the ring, open the Connection submenu, and press Disconnect (or disable the Even app\'s "nearby devices" permission).'],
    ["Your glasses can only be connected to one app or phone at a time. If they're connected to another app (such as Even Realities or MentraOS) or another phone, disconnect them there before continuing. If nothing else is connected, you can continue.",
      'If you use the Even Realities app, go to Home, select your glasses, open the Connection submenu, and press Disconnect (or disable the Even app\'s "nearby devices" permission).'],
  ]);
  const { tr } = i18n('ko');
  const korean = cases.map((options) => page('ko', options));
  assert.deepEqual(korean[0], [
    '안경은 한 번에 하나의 앱이나 휴대폰에만 연결할 수 있습니다. 다른 앱(Even Realities, MentraOS 등)이나 다른 휴대폰에 연결되어 있다면 계속하기 전에 그곳에서 연결을 해제하세요. 다른 곳에 연결되어 있지 않다면 계속할 수 있습니다.',
    'Even Realities 앱을 사용한다면 홈에서 안경을 선택하고 연결 하위 메뉴를 열어 연결 해제를 누르세요. 그런 다음 홈으로 돌아가 같은 방법으로 R1 링의 연결도 해제하세요.',
  ]);
  for (const text of korean.flat()) {
    assert.doesNotMatch(text.replace(/Even Realities|MentraOS|Even|R1/g, ''), /[A-Za-z]/, text);
    if (text.includes('누르세요')) assert.ok(text.includes(`${tr('Disconnect')}를 누르세요`), text);
  }
});

test('Configure Devices status, identity card and errors read in Korean; English is the original copy', () => {
  const screen = (language, { ios = false, onboarding = true } = {}) => {
    const load = loader({ global: { isIOS: ios, isAndroid: !ios } }, {
      '@nativescript/core': { Frame: { topmost: () => null }, Observable: class { notifyPropertyChange() {} } },
      '../i18n/ko': i18n(language),
      './onboarding-navigation': { finishOnboardingNavigation() {} },
      '../native/ble-permissions': { ensureBlePermissions: async () => {} },
      '../g2/device-addresses': {
        isValidMacAddress: () => false, normalizeMacAddress: (address) => address, saveDeviceAddresses() {},
        loadDeviceAddresses: () => ({ right: '', left: '', ring: '' }),
        loadPairedGlassesIdentityForAddresses: () => ({ serial: 'S1', leftName: 'L1', rightName: 'R1', ringName: 'Ring1' }),
      },
      '../g2/glasses-artwork': { glassesImagePath: () => '' },
      '../g2/glasses-hardware-identity': { GlassesHardwareIdentity: { decode: () => null } },
      '../native/device-discovery': { buildAddressSet: () => ({}), DeviceDiscoveryBridge: class {} },
    });
    const model = new (load('app/phone-ui/config-view-model.ts').ConfigViewModel)({ onboarding });
    const shown = [model.status, model.saveLabel, model.identitySerial, model.identityDetail];
    model.onSaveTap();
    return [...shown, model.status];
  };
  assert.deepEqual(screen('en', { ios: true }), [
    'Scan for glasses to pick yours by model and serial, or enter the addresses by hand, then Continue.',
    'Continue', 'Serial S1', 'Left L1 \u00b7 Right R1 \u00b7 Ring Ring1', 'Right arm MAC address is invalid.',
  ]);
  assert.equal(screen('en', { onboarding: false })[0], 'Edit addresses manually, scan for glasses, or load them from paired devices.');
  assert.deepEqual(screen('ko', { ios: true }), [
    '안경 찾기로 모델과 일련번호를 보고 내 안경을 고르거나 주소를 직접 입력한 다음 계속을 탭하세요.',
    '계속', '일련번호 S1', '왼쪽 L1 \u00b7 오른쪽 R1 \u00b7 링 Ring1', '오른쪽 안경다리 MAC 주소가 올바르지 않습니다.',
  ]);
  // The buttons the instructions name are the page's own Korean labels.
  const { tr } = i18n('ko');
  const android = screen('ko')[0];
  for (const button of ['Scan for glasses', 'Load paired devices', 'Continue']) assert.ok(android.includes(tr(button)), `${tr(button)} in ${android}`);
});

test('the phone touchpad names what the next gesture lands on in Korean, and the original English with "en"', () => {
  const pad = (language) => new (loader({}, {
    '@nativescript/core': { Observable: class { notifyPropertyChange() {} } },
    '../ui/dashboard-settings': { phoneInputStyleSetting: { get: () => 'watch' } },
    '../i18n/ko': i18n(language),
  })('app/phone-ui/remote-controls-view-model.ts').RemoteControlsViewModel)();
  for (const [language, expected] of [['ko', ['설정', '화면 꺼짐', '안경 연결 안 됨']], ['en', ['Settings', 'Display off', 'Glasses disconnected']]]) {
    const model = pad(language);
    assert.deepEqual(['Settings', 'Display off', 'Glasses disconnected'].map((label) => {
      model.setPadStatus({ label, asleep: false, detail: '' });
      return model.padFocusLine;
    }), expected);
  }
});

test('the native iOS sentences have Korean for every FaceclawLocalized() source, with the same format specifiers and the same glossary', () => {
  const src = path.join(ROOT, 'App_Resources/iOS/src');
  const unescape = (text) => text.replace(/\\(.)/g, '$1');
  const sources = new Set();
  for (const file of fs.readdirSync(src).filter((name) => name.endsWith('.m'))) {
    for (const match of fs.readFileSync(path.join(src, file), 'utf8').matchAll(/FaceclawLocalized\(@"((?:[^"\\]|\\.)*)"\)/g)) sources.add(unescape(match[1]));
  }
  // Swift looks up the same table through faceclawLocalized(); its user-facing messages
  // (statuses and errors, not "log" events) all go through it.
  for (const file of fs.readdirSync(src).filter((name) => name.endsWith('.swift'))) {
    const swift = fs.readFileSync(path.join(src, file), 'utf8');
    for (const match of swift.matchAll(/faceclawLocalized\("((?:[^"\\]|\\.)*)"\)/g)) sources.add(unescape(match[1]));
    const raw = swift.split('\n').filter((line) => /\bfail\("|\bfailure\("\w+", "|"message": "/.test(line) && !line.includes('"kind": "log"'));
    assert.deepEqual(raw, [], `${file}: messages outside faceclawLocalized()`);
  }
  const strings = fs.readFileSync(path.join(ROOT, 'App_Resources/iOS/ko.lproj/FaceclawNative.strings'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const entries = [...strings.matchAll(/^"((?:[^"\\]|\\.)*)" = "((?:[^"\\]|\\.)*)";$/gm)].map((match) => [unescape(match[1]), unescape(match[2])]);
  assert.equal(entries.length, strings.split('\n').filter((line) => line.trim()).length, 'every line is one "key" = "value"; entry');
  assert.equal(new Set(entries.map(([key]) => key)).size, entries.length, 'no duplicate keys');
  assert.deepEqual(entries.map(([key]) => key).sort(), [...sources].sort(), 'one entry per FaceclawLocalized() source');

  const euckr = new TextDecoder('euc-kr');
  const ksx = new Set();
  for (let lead = 0xb0; lead <= 0xc8; lead++) {
    for (let trail = 0xa1; trail <= 0xfe; trail++) ksx.add(euckr.decode(new Uint8Array([lead, trail])));
  }
  const lvgl = require('./helpers/lvgl-font.cjs');
  const lvglFont = path.join(ROOT, 'app/fonts/source-han-sans/SourceHanSansSC-Light-20.lvgl.bin');
  const specifiers = (text) => text.match(/%(?:\d+\$)?(?:l{0,2}[dux]|@)/g) ?? [];
  const edges = (text) => [text.match(/^\s*/)[0], text.match(/\s*$/)[0]];
  for (const [key, value] of entries) {
    assert.deepEqual(specifiers(value), specifiers(key), `format specifiers of ${key}`);
    assert.deepEqual(edges(value), edges(key), `leading/trailing whitespace of ${key}`);
    assert.match(value, /^[\x20-\x7e\uac00-\ud7a3]+$/, `characters of ${key}`);
    assert.match(value, /[\uac00-\ud7a3]/, `${key} is translated`);
    for (const pattern of [/(^|[^대])폰/, /시계 (리모컨|앱|입력)|시계에|시계로/, /비서/, /블루투스|스와이프|달력|연결 끊|한눈보드/]) {
      assert.doesNotMatch(value, pattern, `glossary of ${key}`);
    }
    // The speech statuses reach the glasses, so every syllable must be one the lens font draws.
    for (const ch of value.replace(/[\x20-\x7e]/g, '')) {
      assert.ok(ksx.has(ch), `${ch} of ${key} is outside KS X 1001`);
      assert.ok(lvgl.lvglGlyph(lvglFont, ch.codePointAt(0)).length > 0, `${ch} of ${key} has no lens glyph`);
    }
  }
  // The native lookups follow the same setting as tr(), so a language switch reaches all three.
  const native = fs.readFileSync(path.join(src, 'FaceclawLocalization.m'), 'utf8');
  const swift = fs.readFileSync(path.join(src, 'FaceclawLocalization.swift'), 'utf8');
  assert.equal(native.match(/FaceclawUiLanguageKey = @"([^"]+)"/)[1], i18n('en').UI_LANGUAGE_KEY);
  assert.equal(swift.match(/faceclawUiLanguageKey = "([^"]+)"/)[1], i18n('en').UI_LANGUAGE_KEY);
  for (const [objc, swiftName] of [['FaceclawEnglish', 'faceclawEnglish'], ['FaceclawNativeTable', 'faceclawNativeTable'], ['FaceclawKoreanLocalization', 'faceclawKoreanLocalization']]) {
    assert.equal(swift.match(new RegExp(`${swiftName} = "([^"]+)"`))[1], native.match(new RegExp(`${objc} = @"([^"]+)"`))[1], swiftName);
  }
});

test('the phone keyboard panel says its send targets, visibility and history in Korean, and the original English with "en"', async () => {
  const expected = {
    ko: { targets: ['어시스턴트에게', '앱에 입력', '보내기'], visibility: ['휴대폰과 안경에 표시', '휴대폰에만 표시', '안경에만 표시'], history: ['최근 입력', '취소'] },
    en: { targets: ['To Assistant', 'To App', 'Send'], visibility: ['Shown on phone and glasses', 'Shown on phone only', 'Shown on glasses only'], history: ['Recent inputs', 'Cancel'] },
  };
  for (const language of ['ko', 'en']) {
    class Observable { get(key) { return this[key]; } notifyPropertyChange() {} }
    const dialogs = [];
    const { KeyboardInputViewModel } = loader({ setTimeout: (callback) => callback() }, {
      '@nativescript/core': { Observable, Dialogs: { action: async (options) => { dialogs.push(options); return options.cancelButtonText; } } },
      '../i18n/ko': i18n(language),
    })('app/phone-ui/keyboard-input-view-model.ts');
    const model = new KeyboardInputViewModel();
    const session = { targets: [{ id: 'assistant', label: 'Send to Assistant' }, { id: 'app', label: 'Type Into App' }],
      visibility: 'both', setVisibility(value) { this.visibility = value; }, setText() {}, history: ['hello'] };
    model.setSession(session);
    const targets = [model.keyboardInputPrimaryTargetLabel, model.keyboardInputSecondaryTargetLabel];
    model.setSession({ ...session, targets: [{ id: 'assistant', label: 'Send' }] });
    targets.push(model.keyboardInputPrimaryTargetLabel);
    model.setSession(session);
    const visibility = [];
    for (let step = 0; step < 3; step++) { visibility.push(model.keyboardInputVisibilityDescription); model.onKeyboardInputVisibilityTap(); }
    await model.onKeyboardInputHistoryTap({ object: { page: { getViewById: () => undefined } } });
    assert.deepEqual({ targets, visibility, history: [dialogs[0].title, dialogs[0].cancelButtonText] }, expected[language], language);
  }
});

/** The glasses screens of the shell's leftover English, painted through the real fonts in one UI language. */
function shellScreens(language) {
  const preview = require('../scripts/render-fork-preview.cjs');
  const env = preview.createEnv(preview.REPO_ROOT, { language, settings: [['hud.compactKorean', false]], overrides: {
    'apps/evenhub/glasses-compat': { isEvenHubStoreAvailable: () => true },
    'graphics/installed-fonts': { listInstalledFonts: () => [] },
  } });
  const narrow = { width: 576, height: 288, padding: { left: 8, right: 8, top: 8, bottom: 8 } };
  const short = { width: 400, height: 150, padding: { left: 8, right: 8, top: 8, bottom: 8 } };
  const pushed = [];
  const ctx = (view) => ({ stack: { getBaseSize: () => view, isFocused: () => true, push: (layer) => pushed.push(layer) },
    actions: { requestRender() {} } });

  const { EvenHubStoreLayer } = env.load('app/apps/evenhub/store-layer.ts');
  const store = new EvenHubStoreLayer({ launchApp: async () => {}, appendLog() {} });
  const evenhub = captureText(env, () => store.paint(ctx(narrow)));

  const { LauncherGridLayer } = env.load('app/apps/launcher/launcher-app.ts');
  const apps = ['blocks', 'calculator', 'settings'].map((appId) => ({ appId, label: appId, icon: 'settings', uninstallable: false }));
  const launcher = new LauncherGridLayer({ actions: { requestRender() {} }, launchApp() {}, uninstallApp() {}, submitFrame: async () => {},
    setSurfaceVisible() {}, apps: () => apps });
  const grid = captureText(env, () => launcher.paint(ctx(narrow)));
  const entries = launcher.entries();
  const prototypes = entries.findIndex((entry) => entry.name === 'Prototypes');
  void launcher.openEntry(entries[prototypes], prototypes, ctx(narrow));
  const { GrayImage } = env.load('app/graphics/image.ts');
  const folder = captureText(env, () => pushed.pop().paint(ctx(narrow), () => new GrayImage(narrow.width, narrow.height)));

  // An app's UI font override (font-picker.ts UI_BITMAP_FACES and INHERIT_UI_FONT_LABEL), previewing the UI font it inherits.
  const { FontPickerLayer } = env.load('app/ui/font-picker.ts');
  const picker = new FontPickerLayer({ title: 'UI font', monospaceOnly: false, inheritLabel: 'Same as UI font',
    bitmapFaces: [{ face: 'terminus', label: 'Terminus' }, { face: 'terminusv', label: 'TerminusV' }],
    get: () => null, set() {} });
  // The sample draws through the previewed font itself (UiFont.drawText), not the image.
  const sampleRows = (view) => {
    const rows = [];
    const font = env.small, drawText = font.drawText;
    font.drawText = function(image, x, y, value, level) {
      rows.push({ value, right: x + font.measureText(value) });
      return drawText.call(this, image, x, y, value, level);
    };
    try { picker.paint(ctx(view)); } finally { font.drawText = drawText; }
    return rows;
  };
  const fonts = { under: sampleRows(narrow), beside: sampleRows(short) };
  picker.handleInput({ type: 'click' }, ctx(narrow));
  const faces = Array.from(pushed.pop().items, (item) => item.label);

  const { paintListeningHeader } = env.load('app/ui/listening-header.ts');
  const headers = ['Translate', 'Transcribe'].map((title) => captureText(env, (Image) =>
    paintListeningHeader(new Image(narrow.width, narrow.height), env.small, title, '', null, narrow.padding))[0].value);
  return { narrow, short, evenhub, grid, folder, fonts, faces, headers };
}

test('the EvenHub sign-in pane, launcher folders, font picker and listening headers paint in Korean inside the window, and the original English with "en"', () => {
  const text = (rows) => rows.map(({ value }) => value);
  const inside = (rows, view) => { for (const row of rows) assert.ok(row.right <= view.width - view.padding.right, `${row.value} ends at ${row.right}`); };
  const ko = shellScreens('ko'), en = shellScreens('en');

  assert.deepEqual(text(ko.evenhub), ['EvenHub', '로그인하면 공개 앱을 볼 수 있습니다.', '휴대폰 앱에서 Even 계정 이메일과 비밀번호를 입력하세요.', '탭 로그인']);
  inside(ko.evenhub, ko.narrow);
  assert.deepEqual(text(en.evenhub), ['EvenHub', 'Sign in to browse public apps.', 'Enter your Even account email and password in the phone app.', '\u25cf log in']);

  for (const name of ['게임', '프로토타입']) assert.ok(text(ko.grid).includes(name), text(ko.grid).join('|'));
  for (const name of ['Games', 'Prototypes']) assert.ok(text(en.grid).includes(name), text(en.grid).join('|'));
  assert.equal(text(ko.folder)[0], '프로토타입');
  assert.equal(text(en.folder)[0], 'Prototypes');

  // The preview sample: a Korean pangram under the rows (G2) or wrapped beside them (a short window), on the window either way.
  // Every row draws through that font (GrayImage.drawText hands it the text): the sample is what follows Save, before the line height.
  const sample = (rows, save) => { const values = rows.map(({ value }) => value); return values.slice(values.lastIndexOf(save) + 1, -1); };
  assert.deepEqual(sample(ko.fonts.under, '저장'), ['다람쥐 헌 쳇바퀴에 타고파 0123456789']);
  assert.ok(sample(ko.fonts.beside, '저장').length > 1, 'wrapped beside the rows');
  assert.equal(sample(ko.fonts.beside, '저장').join(' '), '다람쥐 헌 쳇바퀴에 타고파 0123456789');
  inside(ko.fonts.under, ko.narrow);
  inside(ko.fonts.beside, ko.short);
  assert.deepEqual(sample(en.fonts.under, 'Save'), ['The quick brown fox jumps over 0123456789']);
  assert.deepEqual(ko.faces, ['Same as UI font', 'Terminus (비트맵)', 'TerminusV (비트맵)'], 'menu rows go through tr() as they draw');
  assert.deepEqual(en.faces, ['Same as UI font', 'Terminus (bitmap)', 'TerminusV (bitmap)']);

  assert.deepEqual(ko.headers, ['통역', '받아쓰기']);
  assert.deepEqual(en.headers, ['Translate', 'Transcribe']);
});
test('the AI chat menu, Calculator and Developer screens paint in Korean, and the original English with "en"', () => {
  const preview = require('../scripts/render-fork-preview.cjs');
  const view = { width: 576, height: 288, padding: { left: 8, right: 8, top: 8, bottom: 8 } };
  const screens = (language) => {
    let window = null, conversations = null;
    // An iPhone: the QR page's no-camera sentence is the iOS one.
    const env = preview.createEnv(preview.REPO_ROOT, { language, globals: { global: { isAndroid: false, isIOS: true } }, overrides: {
      'assistant/models': {
        ASSISTANT_MODEL_VALUES: ['auto'], ASSISTANT_MODEL_CHOICES: ['auto'], supportedAssistantModel: (model) => model,
        assistantModelLabel: () => 'Auto', resolveAssistantModel: () => null,
      },
      'native/voice-control': { voiceControlBridge: { onTranscript: () => () => {} } },
      'native/qr-scan': { isQrScannerAvailable: () => false, scanQrCode: async () => null, cancelQrScan() {} },
      'ui/shell/in-process-window': {
        createInProcessWindow: (options) => { window = options; return { requestRender() {} }; },
        YieldAtRootLayer: class { constructor(base) { this.base = base; } },
      },
      'ui/shell/shell': { shell: { getAssistantConversations: () => conversations, isWindowVisible: () => true } },
    } });
    const ctx = { stack: { getBaseSize: () => view, isFocused: () => true, push() {} }, actions: { requestRender() {} } };
    const paint = (layer) => captureText(env, (GrayImage) => layer.paint(ctx, () => new GrayImage(view.width, view.height)));
    const { MenuLayer } = env.load('app/ui/menu.ts');

    // The chat menu while a reply streams in, on a conversation with nothing said yet.
    const { AssistantConversations } = env.load('app/assistant/conversations.ts');
    conversations = new AssistantConversations(() => null, () => 'auto', () => {}, '');
    conversations.current().session = { isTurnActive: () => true, transcript: [] };
    env.load('app/apps/ai-chat/ai-chat-app.ts').createAiChatWindow({ actions: {}, setSurfaceVisible() {}, onClosed() {} });
    const chatMenu = paint(new MenuLayer('AI Chat', window.menuItems(), { page: true }));

    // The calculator before a problem, listening on tap.
    const { CalculatorLayer } = env.load('app/apps/calculator/calculator.ts');
    const calculator = paint(new CalculatorLayer({ setUsesDegrees() {}, pendingLongRun: null, longRunProgress: null, stepPosition: null },
      { requestRender() {} }));

    // The Developer menu, and its QR page on an iPhone without a camera.
    env.load('app/apps/developer/developer-app.ts').createDeveloperAppWindow({}, { actions: {} });
    const developer = paint(window.baseLayer.base);
    const { LoadAppFromQrLayer } = env.load('app/apps/developer/load-app.ts');
    const qr = new LoadAppFromQrLayer({});
    qr.open(ctx);
    const qrPage = paint(qr);
    return { title: conversations.title(), chatMenu, calculator, developer, qrPage };
  };
  const ko = screens('ko'), en = screens('en');
  const text = (rows) => rows.map(({ value }) => value);

  assert.equal(ko.title, '새 대화');
  assert.equal(en.title, 'New session');
  assert.deepEqual(text(ko.chatMenu).slice(1), ['새 대화', '대화 전환', '모델: Auto', '추론: 기본', '응답 취소']);
  assert.deepEqual(text(en.chatMenu).slice(1), ['New session', 'Switch session', 'Model: Auto', 'Reasoning: default', 'Cancel response']);

  assert.deepEqual(text(ko.calculator), ['계산', '풀이', '그래프', '탭하여 문제를 말하거나 음성 입력으로 입력하세요', '스크롤 모드   탭 마이크   더블탭 뒤로']);
  assert.deepEqual(text(en.calculator), ['Solve', 'Explain', 'Graph', 'Tap to say a problem \u2014 or use Voice input to type one',
    '\u25b2\u25bc mode   \u25cf mic   \u25cf\u25cf back']);

  for (const label of ['QR 코드로 앱 불러오기', '리소스 사용량 보기', '디버그 테스트']) assert.ok(text(ko.developer).includes(label), label);
  for (const label of ['Load app from QR code', 'Show resource usage', 'Debug tests']) assert.ok(text(en.developer).includes(label), label);
  assert.deepEqual(text(ko.qrPage), ['QR 코드로 앱 불러오기', '이 기기에는 쓸 수 있는 카메라가 없습니다. 실제 iPhone에서 스캔하세요.', '탭 다시 스캔   더블탭 뒤로']);
  assert.deepEqual(text(en.qrPage), ['Load app from QR code', 'No camera available. Scan using a physical iPhone.', '\u25cf scan again   \u25cf\u25cf back']);

  for (const screen of [ko.chatMenu, ko.calculator, ko.developer, ko.qrPage]) {
    for (const row of screen) assert.ok(row.right <= view.width - view.padding.right, row.value);
  }
});

test('Calculator labels a typed problem 입력됨 and a spoken one 인식, and Entered/Heard in English', async () => {
  const preview = require('../scripts/render-fork-preview.cjs');
  const view = { width: 576, height: 288, padding: { left: 8, right: 8, top: 8, bottom: 8 } };
  const labels = async (language) => {
    let transcript = null;
    const env = preview.createEnv(preview.REPO_ROOT, { language, overrides: {
      'native/voice-control': { voiceControlBridge: { onTranscript: (listener) => { transcript = listener; return () => {}; } } },
    } });
    const { CalculatorLayer } = env.load('app/apps/calculator/calculator.ts');
    const coordinator = {
      setUsesDegrees() {}, onChanged: null, pendingLongRun: null, longRunProgress: null, stepPosition: null,
      hasProblem: false, handleLongRunUtterance: () => null,
      answerSpoken: async () => ({ kind: 'failure', reason: 'entered' }),
    };
    const actions = {
      requestRender() {}, startVoiceCapture: async () => {}, stopVoiceCapture: async () => {},
      startContinuousVoiceCapture: async () => {}, stopContinuousVoiceCapture: async () => {},
    };
    const ctx = { stack: { getBaseSize: () => view, isFocused: () => true, push() {} }, actions };
    const rows = (layer) => captureText(env, (GrayImage) => layer.paint(ctx, () => new GrayImage(view.width, view.height)))
      .map(({ value }) => value);
    const typed = new CalculatorLayer(coordinator, actions);
    typed.receiveTextInput('2x+7=19');
    await new Promise((resolve) => setImmediate(resolve));
    const spoken = new CalculatorLayer(coordinator, actions);
    spoken.beginDictation();
    transcript({ isFinal: true, text: '2x+7=19' });
    await new Promise((resolve) => setImmediate(resolve));
    return { typed: rows(typed), spoken: rows(spoken) };
  };
  const ko = await labels('ko');
  assert.ok(ko.typed.includes('입력됨'), ko.typed.join(' | '));
  assert.ok(!ko.typed.includes('인식'), ko.typed.join(' | '));
  assert.ok(ko.spoken.includes('인식'), ko.spoken.join(' | '));
  assert.ok(!ko.spoken.includes('입력됨'), ko.spoken.join(' | '));
  const en = await labels('en');
  assert.ok(en.typed.includes('Entered'), en.typed.join(' | '));
  assert.ok(en.spoken.includes('Heard'), en.spoken.join(' | '));
});
