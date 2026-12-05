// The Apple Watch app's copy: every user-visible English string goes through
// L()/Lf(), and both Localizable.strings files carry the same keys with the
// same format specifiers. A raw Text("...")/RowLabel(title: "...") or a key
// missing from one language fails here, without Xcode.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const WATCH = path.join(ROOT, 'apple-watch/Faceclaw');
const SWIFT = fs.readdirSync(WATCH).filter((name) => name.endsWith('.swift'));

function parseStrings(file) {
  const text = fs.readFileSync(path.join(WATCH, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const entries = [...text.matchAll(/^"((?:[^"\\]|\\.)*)"\s*=\s*"((?:[^"\\]|\\.)*)";$/gm)]
    .map((match) => [match[1].replace(/\\"/g, '"').replace(/\\\\/g, '\\'), match[2].replace(/\\"/g, '"').replace(/\\\\/g, '\\')]);
  assert.equal(entries.length, text.split('\n').filter((line) => line.trim()).length,
    `${file}: every non-comment line is one "key" = "value"; entry`);
  assert.equal(new Set(entries.map(([key]) => key)).size, entries.length, `${file}: no duplicate keys`);
  return new Map(entries);
}

const en = parseStrings('en.lproj/Localizable.strings');
const ko = parseStrings('ko.lproj/Localizable.strings');

/** Keys passed as literals: L("...") and Lf("..."). */
function literalKeys() {
  const keys = new Set();
  for (const name of SWIFT) {
    const source = fs.readFileSync(path.join(WATCH, name), 'utf8');
    for (const match of source.matchAll(/\bLf?\("((?:[^"\\]|\\.)*)"/g)) keys.add(match[1].replace(/\\"/g, '"').replace(/\\\\/g, '\\'));
  }
  return keys;
}

/** Keys the Swift code resolves from a variable, so the literal scan cannot see them. */
const DYNAMIC_KEYS = ['Low', 'Normal', 'High', 'Assistant', 'Apps', 'Status and settings', 'Type into app'];

test('both languages have the same keys, and every Swift key is in both', () => {
  assert.deepEqual([...ko.keys()].sort(), [...en.keys()].sort(), 'en and ko keys differ');
  const keys = literalKeys();
  for (const key of keys) {
    assert.ok(en.has(key), `en.lproj is missing ${JSON.stringify(key)}`);
    assert.ok(ko.has(key), `ko.lproj is missing ${JSON.stringify(key)}`);
  }
  for (const key of DYNAMIC_KEYS) assert.ok(ko.has(key), `missing dynamic key ${key}`);
  assert.ok([...en.keys()].every((key) => keys.has(key) || DYNAMIC_KEYS.includes(key)), 'an unused key is in the resources');
  assert.ok(en.size > 60, `only ${en.size} phrases`);
});

test('Korean values are translated and keep their format specifiers', () => {
  const specifiers = (text) => (text.match(/%(?:\d+\$)?(?:l{0,2}[dux]|@)/g) ?? []).sort();
  const productOnly = new Set(['“Hey Even”', 'iPhone', 'Faceclaw v%@']);
  for (const [key, value] of en) {
    assert.equal(ko.get(key).length > 0, true, key);
    assert.deepEqual(specifiers(ko.get(key)), specifiers(value), `specifiers of ${key}`);
    if (!productOnly.has(key)) assert.match(ko.get(key), /[\uac00-\ud7a3]/, `${key} is translated`);
  }
});

test('no user-visible Swift literal bypasses L()/Lf()', () => {
  const raw = /(?:^|[^\w.])Text\("|Label\("|Button\("|\.navigationTitle\("|SectionHeader\("|RowLabel\(title: "|StatusLine\(text: "|\.accessibilityLabel\("|showNotice\("|detail: "/;
  for (const name of SWIFT) {
    const source = fs.readFileSync(path.join(WATCH, name), 'utf8');
    for (const [index, line] of source.split('\n').entries()) {
      assert.doesNotMatch(line, raw, `${name}:${index + 1}: ${line.trim()}`);
    }
  }
});

test('the Xcode project knows the Korean region and the helper is present', () => {
  const project = fs.readFileSync(path.join(ROOT, 'apple-watch/Faceclaw.xcodeproj/project.pbxproj'), 'utf8');
  assert.match(project, /knownRegions = \(\n\s+en,\n\s+ko,\n\s+Base,\n\s+\);/);
  const helper = fs.readFileSync(path.join(WATCH, 'Localization.swift'), 'utf8');
  assert.match(helper, /func L\(_ key: String\) -> String/);
  assert.match(helper, /func Lf\(_ format: String, _ arguments: CVarArg\.\.\.\) -> String/);
});
