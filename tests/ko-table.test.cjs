// The Korean table (app/i18n/ko.ts) against the app it translates: every
// English key is a string the app really draws, the Korean keeps the fork's
// glossary and the glasses font, and the screens the table was wired into
// (onboarding, permissions, glasses Settings, accessibility labels, the
// clock) come out in Korean, and in the original English with ui.language "en".
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { loader } = require('./helpers/load-typescript.cjs');
const { i18n } = require('./helpers/i18n.cjs');

const ROOT = path.join(__dirname, '..');

/** TABLE's entries, read from the source (the module keeps the table private). */
function tableEntries() {
  const file = path.join(ROOT, 'app/i18n/ko.ts');
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  let entries = null;
  const visit = (node) => {
    if (ts.isVariableDeclaration(node) && node.name.getText() === 'TABLE') {
      entries = node.initializer.properties.map((property) => [property.name.text, property.initializer.text]);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return entries;
}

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
  return { literals, templates };
}

test('every key of the Korean table is a string the app draws, character for character', () => {
  const entries = tableEntries();
  assert.ok(entries.length > 600, `${entries.length} entries`);
  const { literals, templates } = appStrings();
  // A rendered template (e.g. "Below 50%") counts when the template's fixed text is most of the key.
  const unknown = entries.map(([key]) => key).filter((key) => !literals.has(key)
    && !templates.some((template) => template.fixed >= key.length * 0.4 && template.pattern.test(key)));
  assert.deepEqual(unknown, ['Yes'].filter((key) => unknown.includes(key)), 'keys not found in app/');
});

test('Korean values keep the slots of their keys and only the characters the glasses font draws', () => {
  for (const [key, value] of tableEntries()) {
    const slots = (text) => [...new Set(text.match(/\{\d\}/g) ?? [])].sort().join();
    // The disclaimer's {2} is the English possessive ("Even's"), which Korean does without.
    assert.equal(slots(value), slots(key).replace(',{2}', ''), `slots of ${key}`);
    assert.match(value, /^[\x20-\x7e\uac00-\ud7a3]+$/, `characters of ${key}`);
  }
});

test('the Korean table keeps one glossary', () => {
  const values = tableEntries().map(([, value]) => value);
  const offenders = (pattern) => values.filter((value) => pattern.test(value));
  // phone = 휴대폰, watch = 워치, assistant = 어시스턴트, Bluetooth stays Latin, swipe = 밀기, calendar = 캘린더.
  assert.deepEqual(offenders(/(^|[^대])폰/), []);
  assert.deepEqual(offenders(/시계 (리모컨|앱|입력)|시계에|시계로/), []);
  assert.deepEqual(offenders(/비서/), []);
  assert.deepEqual(offenders(/블루투스|스와이프|달력|연결 끊/), []);
  // Product names stay as written.
  const { tr } = i18n('ko');
  for (const name of ['EvenHub', 'Faceclaw', 'Apple Watch']) assert.equal(tr(name), name);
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
  env.store.set('ui.language', 'en');
  assert.equal(settings.assistantHermesUrlSetting.glassesEditTitle, 'Edit Hermes URL');
  assert.equal(settings.autoBrightnessCurveSetting.glassesEditTitle, 'Edit Auto light curve');
  assert.equal(settings.uiDepthSetting.displayValue('48'), '+48 (nearer)');
});
