// The two CI guards: the iOS device job must not occupy a macOS runner when
// signing secrets are absent, and the firmware gate must see every changed
// file rather than the 100-entry cap of `gh pr view --json files`.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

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
