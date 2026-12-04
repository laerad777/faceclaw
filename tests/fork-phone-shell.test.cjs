const test = require('node:test');
const assert = require('node:assert/strict');
// The preview renderer's environment: this checkout's code with the native boundary replaced, Korean by default.
const preview = require('../scripts/render-fork-preview.cjs');

test('the iPhone assistant screen shows the bridge address as set and never the token', () => {
  const env = preview.createEnv(preview.REPO_ROOT);
  const { plainValue, secretValue } = env.load('app/phone-ui/fork-shell/values.ts');
  assert.equal(plainValue(' 100.64.0.7 '), '100.64.0.7');
  assert.equal(plainValue('wss://agent.example.ts.net'), 'wss://agent.example.ts.net');
  assert.equal(plainValue(''), '없음');
  const token = 'sk-bridge-0123456789';
  assert.equal(secretValue(token), '입력됨');
  assert.equal(secretValue(''), '없음');
});

test('the iPhone settings values read in Korean and fall back to English', () => {
  const env = preview.createEnv(preview.REPO_ROOT);
  const values = env.load('app/phone-ui/fork-shell/values.ts');
  assert.equal(values.screenTimeoutValue('30s'), '30초');
  assert.equal(values.screenTimeoutValue('never'), '안 함');
  assert.equal(values.newNotificationValue('until-dismissed'), '닫을 때까지');
  assert.equal(values.brightnessValue('auto'), '자동');
  assert.equal(values.brightnessValue('40'), '40%');
  assert.equal(values.bridgePhaseValue('idle'), '연결 안 됨');
  env.load('app/i18n/ko.ts').setUiLanguage('en');
  assert.equal(values.screenTimeoutValue('1m'), '1 minute');
  assert.equal(values.secretValue('x'), 'Entered');
});
