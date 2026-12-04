// Loads the app's TypeScript sources from a checkout (this one, or an
// extracted upstream tree) into Node for scripts/render-fork-preview.cjs, the
// way tests/helpers/load-typescript.cjs does: production modules run as-is,
// and only the platform boundary is replaced. app/native/* (JNI/Objective-C
// bridges) become inert stubs unless `overrides` (keyed by app-relative path,
// e.g. "native/settings-store") provides a host port of one; `mocks` replaces
// bare package imports such as "@nativescript/core".
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

/** A value that absorbs any use: every property, call or construction yields another stub. */
function inert(name) {
  const target = function () {};
  return new Proxy(target, {
    get(_, property) {
      if (property === Symbol.toPrimitive) return () => '';
      if (property === 'then' || property === '__esModule' || property === 'prototype') return undefined;
      if (typeof property === 'symbol') return undefined;
      return inert(`${name}.${property}`);
    },
    apply: () => undefined,
    construct: () => inert(`new ${name}`),
  });
}

function createAppLoader({ root, globals = {}, mocks = {}, overrides = {} }) {
  const appRoot = path.join(root, 'app');
  const cache = new Map();
  const sandboxGlobals = { console, Uint8Array, Date, Math, JSON, Map, Set, WeakMap, setTimeout: () => 0, clearTimeout() {},
    setInterval: () => 0, clearInterval() {}, global: { isAndroid: true, isIOS: false }, ...globals };

  function resolveFile(base) {
    for (const candidate of [`${base}.ts`, path.join(base, 'index.ts'), base]) {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
    }
    return null;
  }

  function load(file) {
    if (cache.has(file)) return cache.get(file).exports;
    const module = { exports: {} };
    cache.set(file, module);
    const output = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText;
    const requireFrom = (name) => {
      let base;
      if (name.startsWith('~/')) base = path.join(appRoot, name.slice(2));
      else if (name.startsWith('.')) base = path.resolve(path.dirname(file), name);
      else return name in mocks ? mocks[name] : inert(name);
      const relative = path.relative(appRoot, base).split(path.sep).join('/');
      if (relative in overrides) return overrides[relative];
      if (relative.startsWith('native/')) return inert(relative);
      const resolved = resolveFile(base);
      if (!resolved) return inert(relative);
      return load(resolved);
    };
    vm.runInNewContext(output, { ...sandboxGlobals, exports: module.exports, module, require: requireFrom }, { filename: file });
    return module.exports;
  }

  return (relativeFile) => load(path.join(root, relativeFile));
}

module.exports = { createAppLoader, inert };
