const { loader } = require('./load-typescript.cjs');

// app/i18n/ko.ts as it behaves with the English UI language: every string unchanged.
exports.englishCopy = {
  tr: (text) => text,
  trHints: (text) => text,
  trStatus: (text) => text,
  trFormat: (text, ...values) => text.replace(/\{(\d+)\}/g, (slot, index) => (index < values.length ? String(values[index]) : slot)),
  uiLanguage: () => 'en',
};

// The real app/i18n/ko.ts over an in-memory settings store, in one UI language:
// for tests that load phone or settings code with their own module mocks.
exports.i18n = (language = 'en') => loader({}, {
  '../native/settings-store': {
    getStringSetting: (key, fallback) => (key === 'ui.language' ? language : fallback),
    setStringSetting() {},
  },
})('app/i18n/ko.ts');
