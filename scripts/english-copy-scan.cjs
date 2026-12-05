#!/usr/bin/env node
// Static sweep for English copy the Korean UI would show untranslated.
//
// TypeScript: every string literal, template literal and concatenation under
// app/ (app/i18n, firmware and fonts aside) is followed to where it goes. Text
// that reaches something the user sees (a draw call, a menu, page or dialog,
// a status update, a label/title/status/... property, a variable or function
// named for display) without passing through tr(), trFormat() or trHints() is
// a finding, unless the plain string is a key of the Korean table (whatever
// shows it translates it there; a raw draw call still needs tr()). A template
// literal with English in its fixed text is always a finding: it has to
// become a trFormat() source. Product names, units and abbreviations
// (LANGUAGE_NEUTRAL) are not English for this purpose; EXCEPTIONS lists text
// that stays English on purpose, with the reason.
//
// XML: the phone pages' text/hint/title/accessibility attributes, which
// localizePage (app/i18n/phone-localize.ts) passes through tr(), must be
// table keys. iOS native: alert titles, buttons and messages and NSError
// descriptions in App_Resources/iOS/src/*.m must go through FaceclawLocalized()
// (the Swift sources are checked by tests/ko-table.test.cjs).
//
// Findings are grouped by area (areaOf): tests/english-copy-baseline/<area>.json
// lists each area's known remainder, and tests/ko-english-sweep.test.cjs fails
// on any finding not listed there and on any listed one that is gone, so
// the remainder only shrinks and each area's list is its own file.
//
//   node scripts/english-copy-scan.cjs              findings as a Markdown table
//   node scripts/english-copy-scan.cjs --json       findings as JSON
//   node scripts/english-copy-scan.cjs --counts     findings per area
//   node scripts/english-copy-scan.cjs --baseline   rewrite tests/english-copy-baseline/
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const APP = path.join(ROOT, 'app');
const BASELINE_DIR = path.join(ROOT, 'tests/english-copy-baseline');
const SKIP_DIRS = new Set(['i18n', 'firmware', 'fonts']);

/** Property, variable and function names whose text is shown. */
const DISPLAY_NAME = /^(?:label|labels|title|titles|text|texts|description|hint|hints|message|messages|subtitle|status|detail|details|placeholder|body|headline|tagline|caption|heading|header|footer|summary|prompt|instructions|unit|units|suffix|lines|notice|validate|desc|empty\w*|display\w*|describe\w*|format\w*|\w*(?:Label|Labels|Title|Text|Description|Hint|Hints|Message|Status|Detail|Details|Placeholder|Body|Headline|Caption|Heading|Header|Footer|Summary|Prompt|Instructions|Line|Lines|Notice|Explanation|Error)|[A-Z0-9_]*(?:LABELS?|NAMES|TITLES?|DESCRIPTIONS?|SUMMARIES|TEXT|HINTS?|MESSAGES?|INSTRUCTIONS|HEADERS|PARAGRAPHS|INTRO|NOTICE|EXPLANATION))$/;
/** Names that look like display names but hold identifiers, keys or text sent elsewhere. */
const NOT_DISPLAY_NAME = /^(?:moduleName|className|fileName|fontName|eventName|systemPrompt|toolDescription|userAgent|\w*Key|\w*Visibility|[A-Z][A-Za-z]*(?:TypeName|StatusName))$/;
const TRANSLATORS = new Set(['tr', 'trFormat', 'trHints']);
const LOGGERS = /^(?:log|logs|debug|info|warn|warning|error|trace|verbose|logLine|logEvent|debugLog|logDebug|logInfo|logWarn|logError|appendLog|recordLog|report(?:Error|Exception)?|layoutLog|warnApp)$|Log$|^log[A-Z]/;
const ERRORS = /Error$|^(?:reject|fail|assert\w*|invariant)$/;
const VALUE_KEYS = /^(?:id|ids|key|keys|value|values|type|kind|mode|state|role|action|event|method|path|url|uri|host|scheme|mime\w*|contentType|encoding|format|lang|language|locale|className|class|style|cssClass|icon|glyph|font\w*|color|tag|channel|category|source|target|command|cmd|args|arg|selector|pattern|regex|separator|delimiter|field|column|table|bundle\w*|package\w*|identifier|\w*(?:Id|Key|Url|Path|Type|Kind|Mode|Event|Command))$/;

/**
 * Calls whose text arguments the user sees. 'raw' ones draw the argument as
 * given, so even a table key must pass through tr() first; the others are
 * menus, pages, dialogs and status setters whose text may be translated where
 * it is drawn, so a table key is enough there.
 */
const DISPLAY_CALLS = new Map(Object.entries({
  drawText: 'raw', drawTextRight: 'raw', drawTextWrapped: 'raw', drawCentered: 'raw', drawCenteredIn: 'raw', centeredText: 'raw',
  wrapText: 'raw', wrapTranscribeText: 'raw', truncateText: 'raw', truncateRight: 'raw',
  // Menus, pages and their rows.
  submenuItem: 'shown', MenuLayer: 'shown', WindowMenuLayer: 'shown', Menu: 'shown', TextPageLayer: 'shown', TextViewerLayer: 'shown',
  SingleNotificationLayer: 'shown', menuHeadingItem: 'shown', openSettingsSubMenu: 'shown', openModalMenu: 'shown', submenu: 'shown',
  configPickerItem: 'shown', configToggleItem: 'shown', micChannelToggleItem: 'shown', bundledDocMenuItem: 'shown', modelItem: 'shown',
  scanRow: 'shown', addressMenuItem: 'shown', choiceItem: 'shown', actionMenu: 'shown', openChoices: 'shown', startTextSettingsEdit: 'shown',
  beginEdit: 'shown', drawRightValueMenuItem: 'shown', drawToggleMenuItem: 'shown', fontPickerMenuItem: 'shown', asrModelMenuItem: 'shown',
  batteryVisibilitySetting: 'shown', nightscoutThresholdSetting: 'shown', pushBatteryItem: 'shown', batteryEntry: 'shown', placeItem: 'shown',
  preset: 'shown', toggle: 'shown', modelRow: 'shown', describe: 'shown', paintArm: 'shown', createLevel: 'shown', createSpeaker: 'shown',
  // Painters and screens.
  drawPageHeading: 'shown', drawFooter: 'shown', drawHeader: 'shown', drawHudHints: 'shown', drawHudTopBar: 'shown', drawBodyMessage: 'shown',
  drawMessage: 'shown', drawStat: 'shown', drawNotificationHeader: 'shown', paintDialog: 'shown', paintMessageScreen: 'shown',
  paintListTitle: 'shown', paintListeningHeader: 'shown', showNotice: 'shown', showToast: 'shown', showAlert: 'shown', field: 'shown',
  title: 'shown', line: 'shown', hints: 'shown', section: 'shown', buttons: 'shown', columns: 'shown', wrapped: 'shown',
  openDocument: 'shown', openDocumentWindow: 'shown', openTextDocumentWindow: 'shown', openSharedText: 'shown', openClientKeyPage: 'shown',
  // Statuses, answers and notifications.
  setStatus: 'shown', setDetail: 'shown', setState: 'shown', setPhase: 'shown', onStatus: 'shown', onProgress: 'shown', progress: 'shown',
  update: 'shown', status: 'shown', ack: 'shown', answer: 'shown', result: 'shown', pushMessage: 'shown', cancel: 'shown',
  cancelContinuation: 'shown', backToMenu: 'shown', finalizeCapture: 'shown', handleSessionEnded: 'shown', recover: 'shown',
  enterLogin: 'shown', teardownConnection: 'shown', shutdown: 'shown', respond: 'shown', failActiveTurn: 'shown',
  handleConnectionLost: 'shown', onDisconnected: 'shown', disconnected: 'shown', webViewFailed: 'shown', stopNavigation: 'shown',
  makeLongRunOffer: 'shown', sessionEnded: 'shown', startForegroundNotification: 'shown', updateForegroundNotification: 'shown',
  ringPhoneAlarm: 'shown', schedulePhoneAlarm: 'shown', startSession: 'shown', ensurePermissions: 'shown',
  // Platform dialogs.
  alert: 'shown', confirm: 'shown', prompt: 'shown', action: 'shown', setTitle: 'shown', setMessage: 'shown', setNegativeButton: 'shown',
  setPositiveButton: 'shown', createChooser: 'shown', actionWithTitleStyleHandler: 'shown', alertControllerWithTitleMessagePreferredStyle: 'shown',
}));
/** Calls that return (a form of) their text argument. */
const PASSTHROUGH_CALLS = new Set(['gestureHints', 'String', 'truncateLabel', 'truncateModelLabel', 'capitalize', 'concat']);
/** Arrays whose push()ed text is shown. */
const DISPLAY_ARRAY = /(?:lines|rows|labels|hints|parts|chips|segments|details|notes|items|entries|stats|cells)$/i;
/** NativeScript Observable calls that set a bound property: set("status", "...") shows the value when the property is shown. */
const PROPERTY_SETTERS = new Set(['set', 'notifyPropertyChange', 'setProperty']);

/**
 * Words that read the same in the Korean UI: product and company names, units
 * and abbreviations. They are taken out of a string before deciding whether
 * it has English in it.
 */
const LANGUAGE_NEUTRAL = [
  'Faceclaw', 'Even Realities', 'EvenHub', 'Even', 'OpenAI', 'Anthropic', 'Claude', 'Apple Watch', 'Apple Intelligence', 'Apple Music', 'Apple', 'Google',
  'Gemini', 'Spotify', 'Android', 'iOS', 'iPhone', 'iPad', 'Wear OS', 'Bluetooth', 'Wi-Fi', 'RayNeo', 'MentraOS', 'Terminus', 'Hermes',
  'Nightscout', 'Roam', 'Tailscale', 'tmux', 'T3 Code', 'Whisper', 'ElevenLabs', 'Soniox', 'Mapbox', 'Open-Meteo', 'Pebble', 'Codex',
  'Qwen', 'Llama', 'GPT', 'Sonnet', 'Opus', 'Haiku', 'English', 'GPLv3', 'Source Han Sans', 'Noto Sans', 'Roboto', 'Inter',
  'BLE', 'USB', 'NFC', 'GPS', 'IMU', 'CPU', 'GPU', 'RAM', 'MB', 'KB', 'GB', 'kB', 'ms', 'Hz', 'kHz', 'dB', 'dBm', 'px', 'fps', 'FPS',
  'RSSI', 'MTU', 'MAC', 'ID', 'URL', 'API', 'LLM', 'STT', 'TTS', 'ASR', 'SSH', 'HTTPS', 'HTTP', 'JSON', 'QR', 'PIN', 'PDF', 'LC3', 'PCM',
  'PDM', 'CFW', 'GATT', 'HID', 'UTF-8', 'AM', 'PM', 'OK', 'G1', 'G2', 'R1', 'iO', 'UI', 'AI', 'MCP', 'SSE', 'TLS', 'IP', 'OS', 'UV', 'SpO2', 'SM', 'ch',
  'BPM', 'bpm', 'mg/dL', 'mmol/L', 'IOB', 'lux', 'km', 'mi', 'mph', 'kph',
];
const NEUTRAL = new RegExp(`(?<![A-Za-z])(?:${LANGUAGE_NEUTRAL.map((word) => word.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')).sort((a, b) => b.length - a.length).join('|')})(?![A-Za-z])`, 'g');

/**
 * Copy that stays English on purpose, each with why: { file (a path or path
 * prefix), where (how it is shown, optional), text (optional: every text
 * there otherwise), reason }.
 */
const EXCEPTIONS = [
  { file: 'app/apps/developer/unicode-test.ts', where: 'text:', reason: 'Unicode test sample text: pangrams and scripts the page exists to render, not copy' },
  { file: 'App_Resources/iOS/src/FaceclawConfigPort.m', reason: 'config transfer replies read by scripts/push_config_ios.sh, never shown in the app' },
  { file: 'app/assistant/models.ts', where: 'label:', text: /^(?:Fable|Luna|Terra|Sol|Astra)$/, reason: 'model names' },
  { file: 'app/ui/shell/shell.ts', where: 'return describeInputTarget', reason: 'input routing description for the debug log' },
  { file: 'app/ui/shell/geometry.ts', where: 'return displayLayout', reason: 'a display layout id, not copy' },
  { file: 'app/phone-ui/conversation-view-model.ts', where: 'lines =', text: 'neutral', reason: 'an emotion id for the sentiment graph, not copy' },
  { file: 'app/ui/fork-hud/navigate-hud.ts', where: 'return nextTurnText', reason: 'the English branch; uiLanguage() "ko" builds the Korean beside it' },
  { file: 'app/phone-ui/fork-shell/icons.ios.ts', where: 'body =', reason: 'SVG markup for a drawn icon, not copy' },
  // The firmware install path (onboarding firmware check, the G1/G2/RayNeo install and uninstall pages, the main screen's
  // firmware warning) and the remote input listener's status stay as upstream wrote them: the owner keeps firmware, flash
  // and protocol code out of this fork's changes.
  ...[
    'app/g1/flash-plan.ts',
    'app/g2/firmware-compat.ts',
    'app/phone-ui/g1-flash-view-model.ts',
    'app/phone-ui/onboarding-firmware-check-view-model.ts',
    'app/phone-ui/onboarding-flash-view-model.ts',
    'app/phone-ui/rayneo-flash-view-model.ts',
    'app/remote/service.ts',
  ].map((file) => ({ file, reason: 'firmware install or remote input protocol path, left English on purpose' })),
];
/** EXCEPTIONS rules that matched a finding in this run (scan() reports the rest as stale). */
const usedExceptions = new Set();
function exception(finding) {
  const rule = EXCEPTIONS.find((candidate) => finding.file.startsWith(candidate.file)
    && (candidate.where === undefined || finding.where === candidate.where)
    && (candidate.text === undefined || (candidate.text instanceof RegExp ? candidate.text.test(finding.text) : candidate.text === finding.text)));
  if (rule) usedExceptions.add(rule);
  return rule !== undefined;
}

/** Has a word of English in it, and is not an identifier, path, URL, key or format code. */
function isEnglish(text, raw) {
  // The text with its slots, product names and units taken out.
  const rest = text.replace(/\{\d+\}/g, ' ').replace(NEUTRAL, ' ');
  if (!/[A-Za-z]{2,}/.test(rest)) return false;
  const trimmed = text.trim();
  if (/^(?:[a-z][a-z0-9+.-]*:\/\/|\/|\.\/|~\/|data:|#)/i.test(trimmed)) return false;
  if (/^[\w.-]+\.(?:ts|js|json|html|png|svg|ttf|otf|bin|txt|md|pdf|wav|mp3|zip|ehpk)$/i.test(trimmed)) return false;
  if (/^[\w-]+[.:][\w.:{}-]+$/.test(trimmed)) return false;           // setting keys, ids: "ui.language", "window:{0}"
  if (/[a-z][A-Z]/.test(trimmed) && !/\s/.test(trimmed)) return false; // camelCase identifiers
  if (raw) return true;
  // Elsewhere a lone lowercase word is usually an identifier ("idle", "default"): copy is capitalized, spaced or punctuated.
  return /[A-Za-z]{2,}\s+\S*[A-Za-z]/.test(rest) || /^[A-Z][a-z]/.test(rest.trim()) || /[.!?:\u2026]\s*$/.test(trimmed);
}

function sourceFiles(dir = APP, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) { if (!SKIP_DIRS.has(entry.name)) sourceFiles(file, out); }
    else if ((entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts')) || entry.name.endsWith('.xml')) out.push(file);
  }
  return out;
}

/** Where a file's findings are counted: apps/<name> → <name>, other folders of app/ → the folder, app/<file>.ts → the file's name. */
function areaOf(file) {
  const parts = path.relative(APP, path.join(ROOT, file)).split(path.sep);
  if (parts[0] === 'apps' && parts.length > 2) return parts[1] === 'health' ? 'health-app' : parts[1];
  if (parts[0] === 'apps') return 'apps';
  if (parts.length > 1) return parts[0];
  return parts[0].replace(/\.(ts|xml)$/, '');
}

/** A literal's text; a concatenation of literals reads as one string, a template literal with "{n}" for its values. */
function staticText(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (ts.isTemplateExpression(node)) return [node.head.text, ...node.templateSpans.map((span, i) => `{${i}}${span.literal.text}`)].join('');
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken) {
    const literal = (side) => ts.isStringLiteral(side) || ts.isNoSubstitutionTemplateLiteral(side) || ts.isBinaryExpression(side) ? staticText(side) : null;
    const left = literal(node.left), right = literal(node.right);
    if (left !== null && right !== null) return left + right;
  }
  return null;
}

function calleeName(call) {
  let e = call.expression;
  while (ts.isParenthesizedExpression(e) || ts.isNonNullExpression(e)) e = e.expression;
  if (ts.isIdentifier(e)) return e.text;
  if (ts.isPropertyAccessExpression(e)) return e.name.text;
  return '?';
}
const calleeObject = (call) => ts.isPropertyAccessExpression(call.expression) ? call.expression.expression.getText() : '';

function functionName(fn) {
  if (fn.name && (ts.isIdentifier(fn.name) || ts.isStringLiteral(fn.name))) return fn.name.text;
  const p = fn.parent;
  if (p && (ts.isVariableDeclaration(p) || ts.isPropertyAssignment(p) || ts.isPropertyDeclaration(p)) && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name))) return p.name.text;
  return '?';
}
const displayName = (name) => DISPLAY_NAME.test(name) && !NOT_DISPLAY_NAME.test(name);

/**
 * Where a piece of text ends up: { kind, where, raw } with kind 'tr'
 * (translated on the way), 'sink' (shown), or 'other' (a key, comparison,
 * log, error, or nothing known to show it).
 */
function destination(node) {
  const K = ts.SyntaxKind;
  let cur = node;
  for (;;) {
    const p = cur.parent;
    if (!p) return { kind: 'other', where: 'top' };
    if (ts.isParenthesizedExpression(p) || ts.isAsExpression(p) || (ts.isSatisfiesExpression && ts.isSatisfiesExpression(p)) || ts.isNonNullExpression(p)
      || ts.isTypeAssertionExpression(p) || ts.isArrayLiteralExpression(p) || ts.isSpreadElement(p) || ts.isObjectLiteralExpression(p)) { cur = p; continue; }
    if (ts.isTemplateSpan(p)) { cur = p.parent; continue; }
    if (ts.isConditionalExpression(p)) { if (cur === p.condition) return { kind: 'other', where: 'condition' }; cur = p; continue; }
    if (ts.isBinaryExpression(p)) {
      const op = p.operatorToken.kind;
      if (op === K.PlusToken || op === K.BarBarToken || op === K.QuestionQuestionToken || (op === K.CommaToken && cur === p.right)) { cur = p; continue; }
      if (op === K.AmpersandAmpersandToken && cur === p.right) { cur = p; continue; }
      if ([K.EqualsToken, K.PlusEqualsToken, K.QuestionQuestionEqualsToken, K.BarBarEqualsToken].includes(op) && cur === p.right) {
        const target = p.left;
        const name = ts.isPropertyAccessExpression(target) ? target.name.text : ts.isIdentifier(target) ? target.text : '[]';
        return displayName(name) ? { kind: 'sink', where: `${name} =` } : { kind: 'other', where: `${name} =` };
      }
      return { kind: 'other', where: 'operator' };
    }
    if (ts.isPropertyAssignment(p)) {
      if (cur === p.name) return { kind: 'other', where: 'key' };
      const name = ts.isIdentifier(p.name) || ts.isStringLiteral(p.name) ? p.name.text : '[]';
      if (displayName(name)) return { kind: 'sink', where: `${name}:` };
      if (VALUE_KEYS.test(name)) return { kind: 'other', where: `${name}:` };
      cur = p; continue;
    }
    if (ts.isCallExpression(p) || ts.isNewExpression(p)) {
      if (cur === p.expression) return { kind: 'other', where: 'callee' };
      const name = calleeName(p);
      const object = ts.isCallExpression(p) ? calleeObject(p) : '';
      if (TRANSLATORS.has(name)) return { kind: 'tr', where: name };
      if (/^console\b/.test(object) || LOGGERS.test(name) || /\blog(?:ger)?$/i.test(object)) return { kind: 'other', where: `log ${name}()` };
      if (ERRORS.test(name)) return { kind: 'other', where: `error ${name}()` };
      if (PASSTHROUGH_CALLS.has(name)) { cur = p; continue; }
      const display = DISPLAY_CALLS.get(name);
      if (display) return { kind: 'sink', where: `${name}()`, raw: display === 'raw' && (p.arguments ?? []).includes(cur) };
      if (name === 'push' && DISPLAY_ARRAY.test(object)) return { kind: 'sink', where: `${object}.push()` };
      if (PROPERTY_SETTERS.has(name) && p.arguments?.length >= 2 && cur === p.arguments[1]) {
        const property = staticText(p.arguments[0]);
        if (property && displayName(property)) return { kind: 'sink', where: `${name}(${JSON.stringify(property)})` };
      }
      return { kind: 'other', where: `${name}()` };
    }
    if (ts.isPropertyAccessExpression(p) && cur === p.expression) {
      // "text".toUpperCase(), .trim(), ...: the result is the same text.
      if (/^(?:toUpperCase|toLowerCase|toLocaleUpperCase|toLocaleLowerCase|trim\w*|pad\w*|repeat|concat|slice|substring|filter|join|flat)$/.test(p.name.text) && ts.isCallExpression(p.parent)) { cur = p.parent; continue; }
      return { kind: 'other', where: `.${p.name.text}` };
    }
    if (ts.isReturnStatement(p) || (ts.isArrowFunction(p) && cur === p.body)) {
      let fn = ts.isReturnStatement(p) ? p.parent : p;
      while (fn && !ts.isFunctionLike(fn)) fn = fn.parent;
      // An inline callback (items.map(...)) passes its text on to whatever the call goes to.
      if (fn && (ts.isArrowFunction(fn) || ts.isFunctionExpression(fn)) && fn.parent && ts.isCallExpression(fn.parent) && fn.parent.arguments.includes(fn)) {
        const name = calleeName(fn.parent);
        if (['map', 'flatMap', 'filter', 'then'].includes(name)) { cur = fn.parent; continue; }
      }
      const name = fn ? functionName(fn) : '?';
      return { kind: displayName(name) ? 'sink' : 'other', where: `return ${name}` };
    }
    if (ts.isVariableDeclaration(p) || ts.isPropertyDeclaration(p) || ts.isParameter(p) || ts.isBindingElement(p)) {
      if (cur !== p.initializer) return { kind: 'other', where: 'name' };
      const name = p.name && ts.isIdentifier(p.name) ? p.name.text : '?';
      return { kind: displayName(name) ? 'sink' : 'other', where: `${name} =` };
    }
    return { kind: 'other', where: ts.SyntaxKind[p.kind] };
  }
}

/** Keys of the Korean table: app/i18n/ko.ts's TABLE, its spread parts (app/i18n/ko-parts/*.ts) included, in order. */
function koreanTableEntries() {
  const parse = (file) => ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const main = path.join(APP, 'i18n/ko.ts');
  const source = parse(main);
  const imports = new Map();
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) || !statement.importClause?.namedBindings || !ts.isNamedImports(statement.importClause.namedBindings)) continue;
    for (const element of statement.importClause.namedBindings.elements) {
      imports.set(element.name.text, [path.resolve(path.dirname(main), `${statement.moduleSpecifier.text}.ts`), (element.propertyName ?? element.name).text]);
    }
  }
  const objectOf = (sf, name) => {
    let found = null;
    const visit = (node) => {
      if (ts.isVariableDeclaration(node) && node.name.getText() === name) found = node.initializer;
      if (!found) ts.forEachChild(node, visit);
    };
    visit(sf);
    return found;
  };
  const entries = [];
  const read = (object) => {
    for (const property of object.properties) {
      if (ts.isSpreadAssignment(property)) {
        const [file, name] = imports.get(property.expression.getText());
        const part = objectOf(parse(file), name);
        read(part, file);
      } else {
        entries.push([property.name.text, property.initializer.text]);
      }
    }
  };
  read(objectOf(source, 'TABLE'));
  return entries;
}

function scanTypeScript(file, keys, findings) {
  const relative = path.relative(ROOT, file);
  const sf = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const visit = (node) => {
    const text = staticText(node);
    if (text !== null) {
      const dest = destination(node);
      const template = ts.isTemplateExpression(node);
      // A template whose rendered text is a table key (the settings' help, composed from constants when they load)
      // is translated by whatever shows it, like a plain key; its values with it.
      if (template && dest.kind === 'sink' && !dest.raw && renderedKey(node, keys)) return;
      // A lone lowercase word counts where text is drawn or composed (a draw call, a template, a display variable or
      // function); in properties and status calls it is usually an identifier ("idle", "default").
      const loose = dest.raw || template || / =$|^return /.test(dest.where);
      if (dest.kind === 'sink' && isEnglish(text, loose) && (template || dest.raw || !keys.has(text))) {
        const finding = { file: relative, line: sf.getLineAndCharacterOfPosition(node.getStart()).line + 1, text, where: dest.where };
        if (!exception(finding)) findings.push(finding);
      }
      if (!template) return;
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
}

/**
 * Whether some table key is this template literal rendered: its fixed text in
 * order, anything in its slots, the fixed text most of the key (as in
 * tests/ko-table.test.cjs), so "{0} cancel" is not taken for any key ending in " cancel".
 */
function renderedKey(template, keys) {
  const parts = [template.head.text, ...template.templateSpans.map((span) => span.literal.text)];
  const fixed = parts.join('').length;
  const pattern = new RegExp(`^${parts.map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.+?')}$`, 's');
  for (const key of keys) if (fixed >= key.length * 0.6 && pattern.test(key)) return true;
  return false;
}

const XML_COPY_ATTRIBUTES = /(?:^|\s)((?:ios:|android:)?(?:text|hint|title|accessibilityLabel|accessibilityHint))="([^"]*)"/g;
function scanXml(file, keys, findings) {
  const relative = path.relative(ROOT, file);
  const source = fs.readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, (comment) => comment.replace(/[^\n]/g, ' '));
  for (const match of source.matchAll(XML_COPY_ATTRIBUTES)) {
    const text = match[2].replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
    if (text.includes('{{') || !isEnglish(text, true) || keys.has(text)) continue;
    const finding = { file: relative, line: source.slice(0, match.index).split('\n').length, text, where: `${match[1]}=` };
    if (!exception(finding)) findings.push(finding);
  }
}

const IOS_SRC = path.join(ROOT, 'App_Resources/iOS/src');
const IOS_COPY = /(?:actionWithTitle|alertControllerWithTitle|message|setTitle|NSLocalizedDescriptionKey\s*:)\s*:?\s*@"((?:[^"\\]|\\.)*)"/g;
function scanIosNative(findings) {
  for (const name of fs.readdirSync(IOS_SRC).filter((entry) => entry.endsWith('.m'))) {
    const file = path.join(IOS_SRC, name);
    const source = fs.readFileSync(file, 'utf8');
    for (const match of source.matchAll(IOS_COPY)) {
      const text = match[1].replace(/\\(.)/g, '$1');
      if (!isEnglish(text, true)) continue;
      const finding = { file: path.relative(ROOT, file), line: source.slice(0, match.index).split('\n').length, text, where: 'FaceclawLocalized() missing' };
      if (!exception(finding)) findings.push(finding);
    }
  }
}

/** Every finding, with its area, and the EXCEPTIONS rules that no longer match anything. */
function scan() {
  const keys = new Set(koreanTableEntries().map(([key]) => key));
  const findings = [];
  usedExceptions.clear();
  for (const file of sourceFiles()) (file.endsWith('.xml') ? scanXml : scanTypeScript)(file, keys, findings);
  scanIosNative(findings);
  for (const finding of findings) finding.area = finding.file.startsWith('App_Resources/') ? 'ios-native' : areaOf(finding.file);
  return { findings, staleExceptions: EXCEPTIONS.filter((rule) => !usedExceptions.has(rule)) };
}

/** A finding's identity in the baseline: its file and text (line numbers move with every edit). */
const baselineKey = (finding) => `${finding.file}\t${finding.text}`;

function readBaseline() {
  const baseline = new Map();
  if (!fs.existsSync(BASELINE_DIR)) return baseline;
  for (const name of fs.readdirSync(BASELINE_DIR).filter((entry) => entry.endsWith('.json'))) {
    baseline.set(name.replace(/\.json$/, ''), JSON.parse(fs.readFileSync(path.join(BASELINE_DIR, name), 'utf8')));
  }
  return baseline;
}

function writeBaseline(findings) {
  fs.mkdirSync(BASELINE_DIR, { recursive: true });
  for (const name of fs.readdirSync(BASELINE_DIR)) if (name.endsWith('.json')) fs.unlinkSync(path.join(BASELINE_DIR, name));
  const byArea = new Map();
  for (const finding of findings) {
    if (!byArea.has(finding.area)) byArea.set(finding.area, new Set());
    byArea.get(finding.area).add(baselineKey(finding));
  }
  for (const [area, keys] of byArea) {
    const entries = [...keys].sort().map((key) => key.split('\t'));
    fs.writeFileSync(path.join(BASELINE_DIR, `${area}.json`), `[\n${entries.map((entry) => `  ${JSON.stringify(entry)}`).join(',\n')}\n]\n`);
  }
}

module.exports = { scan, koreanTableEntries, readBaseline, baselineKey };

if (require.main === module) {
  const { findings } = scan();
  const flag = process.argv[2];
  if (flag === '--json') {
    console.log(JSON.stringify(findings, null, 1));
  } else if (flag === '--counts') {
    const counts = new Map();
    for (const finding of findings) counts.set(finding.area, (counts.get(finding.area) ?? 0) + 1);
    for (const [area, count] of [...counts].sort((a, b) => b[1] - a[1])) console.log(`${count}\t${area}`);
    console.log(`${findings.length}\ttotal`);
  } else if (flag === '--baseline') {
    writeBaseline(findings);
    console.log(`${findings.length} findings written to ${path.relative(ROOT, BASELINE_DIR)}/`);
  } else {
    const cell = (text) => text.replace(/\|/g, '\\|').replace(/\n/g, '\\n');
    console.log('| file:line | text | shown through |\n|---|---|---|');
    for (const finding of findings) console.log(`| ${finding.file}:${finding.line} | ${cell(JSON.stringify(finding.text))} | \`${cell(finding.where)}\` |`);
    console.log(`\n${findings.length} findings`);
  }
}
