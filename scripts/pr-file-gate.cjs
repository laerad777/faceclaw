#!/usr/bin/env node
// Firmware-change gate for a pull request: reads every changed path (one per
// line, as `gh api --paginate .../pulls/<n>/files` prints them) and fails when
// any of them is firmware. The PR file list API caps each page at 100 entries,
// so the caller must pass a fully paginated list; this script only classifies.
//
//   node scripts/pr-file-gate.cjs pr-files.txt
//   gh api --paginate .../pulls/1/files --jq '.[].filename' | node scripts/pr-file-gate.cjs -
//
// Firmware is what the fork ships as images or patch sets: the G2/io patch
// data, the G1 image bundle, flash/OTA code, and the firmware protocol files
// (natives, resource bundles, generators). App Kotlin in g2protocol/session is
// session logic, not firmware, so it is outside these patterns; the
// protocol/.kt counters are still printed for review.
const fs = require('node:fs');

/** Paths whose change means the PR touched firmware. Keep in sync with the item #813 hard gate. */
const FIRMWARE_PATTERNS = [
  /^app\/g2\/firmware/, // embedded CFW patch data and its builder
  /^app\/g1\/firmware/, // embedded g1v0 image
  /(^|\/)cfw-/, // custom-firmware patch sets (cfw-patches.ts, cfw.h, ...)
  /flash/i, // flash/OTA plans, prompts and workflows
  /^app\/rayneo\/firmware/, // RayNeo patch set and builder
  /^native\/[^/]*firmware/i,
  /^native\/kotlin\/shared\/(?:.*\/)?g2protocol\/[^/]+$/, // protocol files, not session subdirectories
  /^App_Resources\/.*(?:flash|firmware)/i,
  /^scripts\/[^/]*firmware/i,
];

/** Diagnostics the task asks the gate to count even when they are not firmware. */
const DIAGNOSTIC_PATTERNS = [
  ['firmware', /firmware/i],
  ['cfw', /cfw/i],
  ['flash', /flash/i],
  ['protocol', /protocol/i],
  ['.kt', /\.kt$/],
];

function isFirmwarePath(file) {
  return FIRMWARE_PATTERNS.some((pattern) => pattern.test(file));
}

function readFiles(source) {
  const text = source === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(source, 'utf8');
  return text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
}

function main(argv) {
  const source = argv[2];
  if (!source) {
    console.error('usage: pr-file-gate.cjs <pr-files.txt|->');
    return 2;
  }
  const files = readFiles(source);
  const firmware = files.filter(isFirmwarePath);
  console.log(`changed files: ${files.length}`);
  for (const [name, pattern] of DIAGNOSTIC_PATTERNS) {
    console.log(`  ${name} hits: ${files.filter((file) => pattern.test(file)).length}`);
  }
  if (firmware.length === 0) {
    console.log('firmware hits: 0');
    return 0;
  }
  console.log(`firmware hits: ${firmware.length}`);
  for (const file of firmware) console.log(`  ${file}`);
  return 1;
}

if (require.main === module) process.exitCode = main(process.argv);

module.exports = { FIRMWARE_PATTERNS, DIAGNOSTIC_PATTERNS, isFirmwarePath, readFiles };
