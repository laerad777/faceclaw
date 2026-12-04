const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

// The bundle is ES modules (webpack), where a module that reads an import
// while its cycle is still evaluating throws a TDZ ReferenceError. Which module
// of a cycle runs first depends on the platform's entry: iOS enters through
// g2/ios-preview-controller.ts, Android through g2/dashboard-controller.ts.
// A cycle through apps/all-apps.ts (which reads every app's default export at
// load) stopped iOS on its first screen. These checks walk the same import
// graph webpack does, without running the app.
const APP_ROOT = path.resolve(__dirname, '..', 'app');
const PLATFORMS = ['ios', 'android'];

/**
 * The one cycle tolerated: the compact HUD's status line reads the shell's
 * battery levels, and the shell draws the notifications screen that shows
 * it. Every member uses the others only at call time, never while loading.
 */
const TOLERATED_CYCLE = new Set([
  'ui/shell/shell.ts',
  'ui/notifications.ts',
  'ui/fork-hud/notifications-hud.ts',
  'ui/fork-hud/hud-status.ts',
]);

function sourceFiles(platform, dir = APP_ROOT, out = []) {
  const other = PLATFORMS.filter((name) => name !== platform);
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) sourceFiles(platform, file, out);
    else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts')
      && !other.some((name) => entry.name.endsWith(`.${name}.ts`))) out.push(file);
  }
  return out;
}

/** Webpack's resolution: the platform's own file first, then the shared one, then a directory index. */
function resolveImport(from, specifier, platform) {
  let base;
  if (specifier.startsWith('~/')) base = path.join(APP_ROOT, specifier.slice(2));
  else if (specifier.startsWith('.')) base = path.resolve(path.dirname(from), specifier);
  else return null;
  for (const candidate of [`${base}.${platform}.ts`, `${base}.ts`, path.join(base, `index.${platform}.ts`), path.join(base, 'index.ts')]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
}

/** Imports that survive into the bundle: type-only ones are erased, dynamic import() and require() load lazily. */
function valueImports(file, platform) {
  const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest);
  const imports = [];
  for (const statement of source.statements) {
    let specifier = null;
    if (ts.isImportDeclaration(statement)) {
      const clause = statement.importClause;
      const named = clause?.namedBindings && ts.isNamedImports(clause.namedBindings) ? clause.namedBindings.elements : null;
      const typeOnly = clause?.isTypeOnly
        || (clause && !clause.name && named && named.length > 0 && named.every((element) => element.isTypeOnly));
      if (!typeOnly) specifier = statement.moduleSpecifier.text;
    } else if (ts.isExportDeclaration(statement) && statement.moduleSpecifier && !statement.isTypeOnly) {
      specifier = statement.moduleSpecifier.text;
    }
    const resolved = specifier && resolveImport(file, specifier, platform);
    if (resolved) imports.push(resolved);
  }
  return imports;
}

/** Strongly connected components with more than one module (Tarjan). */
function importCycles(platform) {
  const files = sourceFiles(platform);
  const graph = new Map(files.map((file) => [file, valueImports(file, platform)]));
  const index = new Map(), low = new Map(), stack = [], onStack = new Set(), cycles = [];
  let next = 0;
  const visit = (file) => {
    index.set(file, next); low.set(file, next); next++;
    stack.push(file); onStack.add(file);
    for (const target of graph.get(file) ?? []) {
      if (!index.has(target)) { visit(target); low.set(file, Math.min(low.get(file), low.get(target))); }
      else if (onStack.has(target)) low.set(file, Math.min(low.get(file), index.get(target)));
    }
    if (low.get(file) !== index.get(file)) return;
    const component = [];
    let member;
    do { member = stack.pop(); onStack.delete(member); component.push(path.relative(APP_ROOT, member).split(path.sep).join('/')); } while (member !== file);
    if (component.length > 1) cycles.push(component.sort());
  };
  for (const file of files) if (!index.has(file)) visit(file);
  return cycles;
}

for (const platform of PLATFORMS) {
  test(`${platform}: the app registry is in no import cycle, so either entry can load it first`, () => {
    const cycles = importCycles(platform).filter((cycle) => cycle.includes('apps/all-apps.ts'));
    assert.deepEqual(cycles, []);
  });

  test(`${platform}: no import cycle beyond the call-time-only HUD status one`, () => {
    const cycles = importCycles(platform).filter((cycle) => !cycle.every((file) => TOLERATED_CYCLE.has(file)));
    assert.deepEqual(cycles, []);
  });
}
