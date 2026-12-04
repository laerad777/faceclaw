const test = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('./helpers/load-typescript.cjs');

function launcherEnv(stored) {
  const settings = new Map(stored === undefined ? [] : [['launcher.hiddenApps', stored]]);
  const load = loader({}, {
    '../../native/settings-store': {
      getStringSetting: (key, fallback) => settings.get(key) ?? fallback,
      setStringSetting: (key, value) => settings.set(key, value),
    },
    '../../ui/shell/shell': { shell: {} },
    './launcher-app': {},
    '../evenhub/installed-apps': {
      getInstalledEvenHubApps: () => [{ packageId: 'com.example.reader', name: 'Reader', installedAt: 1 }],
      installedEvenHubAppId: (packageId) => `evenhub:${packageId}`,
      renderInstalledEvenHubIcon: () => null,
    },
  });
  const apps = [
    { appId: 'launcher', title: 'Apps', showInLauncher: false },
    { appId: 'timer', title: 'Timer' },
    { appId: 'pinball', title: 'Pinball' },
    { appId: 'compass', title: 'Compass' },
  ];
  const hidden = load('app/apps/launcher/hidden-apps.ts');
  const { launcherEntries } = load('app/apps/launcher/index.ts');
  return { settings, hidden, ids: () => Array.from(launcherEntries(apps), (entry) => entry.appId) };
}

test('hiding a built-in app takes it out of the launcher grid until it is shown again', () => {
  const env = launcherEnv();
  assert.deepEqual(env.ids(), ['timer', 'pinball', 'compass', 'evenhub:com.example.reader']);
  env.hidden.setAppHidden('pinball', true);
  env.hidden.setAppHidden('compass', true);
  assert.deepEqual(env.ids(), ['timer', 'evenhub:com.example.reader']);
  assert.equal(env.settings.get('launcher.hiddenApps'), '["compass","pinball"]');
  env.hidden.setAppHidden('pinball', false);
  assert.deepEqual(env.ids(), ['timer', 'pinball', 'evenhub:com.example.reader']);
});

test('an unreadable hidden-apps value hides nothing', () => {
  for (const stored of ['not json', '{"pinball":true}', '[1, null, ""]']) {
    assert.deepEqual(launcherEnv(stored).ids(), ['timer', 'pinball', 'compass', 'evenhub:com.example.reader'], stored);
  }
});
