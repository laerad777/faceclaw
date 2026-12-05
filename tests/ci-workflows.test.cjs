// The two CI guards: the iOS device job must not occupy a macOS runner when
// signing secrets are absent, and the firmware gate must see every changed
// file rather than the 100-entry cap of `gh pr view --json files`.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { isFirmwarePath } = require('../scripts/pr-file-gate.cjs');
const { spawnSync } = require('node:child_process');
const os = require('node:os');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

test('the firmware gate classifies firmware paths and leaves app Kotlin alone', () => {
  for (const file of [
    'app/g2/firmware/cfw-patches.ts',
    'app/g1/firmware/g1v0-image.ts',
    'app/rayneo/firmware/cfw-patches.ts',
    'app/rayneo/firmware-builder.ts',
    'app/g2/firmware-builder.ts',
    'app/phone-ui/g1-flash-view-model.ts',
    'App_Resources/Android/src/main/java/com/faceclaw/app/FaceclawFlashPromptCommunicator.kt',
    'native/glassesfirmware/Firmware.kt',
    'native/kotlin/shared/src/commonMain/kotlin/com/faceclaw/app/g2protocol/BleProtocol.kt',
    'scripts/update_g1_firmware.sh',
  ]) {
    assert.equal(isFirmwarePath(file), true, file);
  }
  for (const file of [
    'app/i18n/ko.ts',
    'app/i18n/ko-parts/g2.ts',
    'native/kotlin/shared/src/commonMain/kotlin/com/faceclaw/app/g2protocol/session/GlassesSessionCore.kt',
    'native/kotlin/shared/src/commonMain/kotlin/com/faceclaw/app/audio/VoiceCaptureSession.kt',
    'tests/ko-session-status.test.cjs',
    '.github/workflows/firmware-gate.yml',
    'scripts/pr-file-gate.cjs',
    'apple-watch/Faceclaw/Screens.swift',
  ]) {
    assert.equal(isFirmwarePath(file), false, file);
  }
});

test('the gate script prints hit counts and exits 1 only for firmware', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'firmware-gate-'));
  try {
    const run = (files) => {
      const list = path.join(dir, 'files.txt');
      fs.writeFileSync(list, `${files.join('\n')}\n`);
      return spawnSync(process.execPath, [path.join(ROOT, 'scripts/pr-file-gate.cjs'), list], { encoding: 'utf8' });
    };
    const clean = run(['app/i18n/ko.ts', 'native/kotlin/shared/src/commonMain/kotlin/com/faceclaw/app/g2protocol/session/GlassesSessionCore.kt', 'apple-watch/Faceclaw/Screens.swift']);
    assert.equal(clean.status, 0, clean.stderr);
    assert.match(clean.stdout, /changed files: 3/);
    assert.match(clean.stdout, /firmware hits: 0/);
    assert.match(clean.stdout, /\.kt hits: 1/);
    const dirty = run(['app/g2/firmware/cfw-patches.ts', 'app/i18n/ko.ts']);
    assert.equal(dirty.status, 1);
    assert.match(dirty.stdout, /firmware hits: 1/);
    assert.match(dirty.stdout, /app\/g2\/firmware\/cfw-patches\.ts/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('the firmware gate enumerates every PR file with the paginated API', () => {
  const workflow = read('.github/workflows/firmware-gate.yml');
  assert.match(workflow, /^on:\n  pull_request:/m);
  assert.match(workflow, /gh api --paginate "repos\/\$\{REPO\}\/pulls\/\$\{PR\}\/files"/,
    'the REST file list is paginated, not the capped gh pr view');
  assert.doesNotMatch(workflow, /^\s*gh pr view[^\n]*--json files/m, 'the 100-file capped command is gone');
  assert.match(workflow, /--jq '\.\[\]\.filename'/);
  assert.match(workflow, /node scripts\/pr-file-gate\.cjs pr-files\.txt/);
  assert.match(workflow, /pull-requests: read/);
  assert.match(workflow, /contents: read/);
  assert.match(workflow, /name: Upload the enumerated file list[\s\S]*if: always\(\)/);
});

test('the iOS device job is gated off macOS until the ubuntu secret check says go', () => {
  const workflow = read('.github/workflows/ios-simulator.yml');
  // The secret gate is its own cheap runner, with a single boolean output.
  assert.match(workflow, /  signing-secrets:\n    name: Signing secrets\n    runs-on: ubuntu-latest/);
  assert.match(workflow, /outputs:\n      ready: \$\{\{ steps\.check\.outputs\.ready \}\}/);
  // The macOS job depends on it and is skipped before it queues.
  assert.match(workflow, /  device:\n    name: Signed device build \(optional\)\n    needs: signing-secrets\n    if: needs\.signing-secrets\.outputs\.ready == 'true'[\s\S]*?continue-on-error: true\n    runs-on: macos-latest/);
  // No per-step gate is left behind: those conditions are false without the old step.
  assert.doesNotMatch(workflow, /steps\.signing\.outputs\.ready/);
  assert.doesNotMatch(workflow, /id: signing/);
  // The secrets are only read in the ubuntu job's environment, never as a job-level `if`.
  const device = workflow.slice(workflow.indexOf('  device:'));
  assert.doesNotMatch(device, /^\s+if:.*\$\{\{\s*secrets/m);
});
