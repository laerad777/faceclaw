// The glasses session and the voice session compose their states at runtime
// ("Glasses charging. Battery 42%.", "Voice control failed: ..."), so the
// exact-key table cannot hold them. trStatus() matches those shapes, puts the
// values back into the Korean sentence, and leaves every fixed line to tr().
// The Kotlin sources are checked here too: the shapes and the fixed lines must
// still be the ones the session actually emits.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { i18n } = require('./helpers/i18n.cjs');

const ROOT = path.join(__dirname, '..');
const SESSION = 'native/kotlin/shared/src/commonMain/kotlin/com/faceclaw/app/g2protocol/session';
const korean = i18n('ko');
const english = i18n('en');

const hangulOnly = /^[\x20-\x7e\uac00-\ud7a3]+$/;

test('trStatus keeps the runtime values inside the Korean sentence', () => {
  for (const battery of [0, 1, 42, 99, 100]) {
    const englishCopy = `Glasses charging. Battery ${battery}%.`;
    assert.equal(korean.trStatus(englishCopy), `안경 충전 중. 배터리 ${battery}%.`, `${battery}%`);
  }
  assert.equal(korean.trStatus('Voice control failed: microphone busy'), '음성 제어 실패: microphone busy');
  assert.equal(korean.trStatus('Voice control failed: line one\nline two'), '음성 제어 실패: line one\nline two',
    'a multiline error keeps all of its text');
  assert.equal(korean.trStatus('Could not open the recording: EACCES'), '녹음을 열지 못했습니다: EACCES');
  assert.equal(korean.trStatus('Connected. Retrying in 3s.'), '연결됨. 3초 후 다시 시도합니다.');
  assert.equal(korean.trStatus('Reconnecting after transport failure'), 'transport failure 때문에 다시 연결하는 중');
});

test('the unpairing states keep the address and the pairing instructions', () => {
  const address = 'AA:BB:CC:DD:EE:FF';
  assert.equal(korean.trStatus(`The glasses (${address}) are not paired with this phone. Use "Pair glasses" to pair them again, then connect.`),
    `안경(${address})이 이 휴대폰과 페어링되어 있지 않습니다. "안경 페어링"으로 다시 페어링한 뒤 연결하세요.`);
  assert.equal(korean.trStatus('The glasses are not paired with this phone. Put them in their charging case with the lid open,'
    + ' then connect: they only pair in the case. A fully charged arm can take up to 5 minutes to notice it\'s in the case.'),
  '안경이 이 휴대폰과 페어링되어 있지 않습니다. 안경을 충전 케이스에 넣고 뚜껑을 연 뒤 연결하세요.'
    + ' 안경은 케이스에서만 페어링됩니다. 완전히 충전된 안경다리는 케이스에 있다는 것을 인식하는 데 최대 5분이 걸릴 수 있습니다.');
  assert.equal(korean.trStatus("The glasses aren't accepting this phone yet. Put them in pairing mode: on the charger,"
    + ' hold the button about 5 seconds until the light blinks blue.'),
  '안경이 아직 이 휴대폰을 받아들이지 않습니다. 페어링 모드로 전환하세요.'
    + ' 충전기에 올려 두고 표시등이 파란색으로 깜박일 때까지 버튼을 약 5초간 누르세요.');
});

test('fixed session lines go through the table, and tr() itself is unchanged', () => {
  assert.equal(korean.trStatus('Glasses charging.'), '안경 충전 중.');
  assert.equal(korean.trStatus('Pairing with the glasses...'), '안경과 페어링하는 중...');
  assert.equal(korean.trStatus('Pairing with the glasses again.'), '안경과 다시 페어링하는 중.');
  assert.equal(korean.trStatus('The glasses firmware is not compatible with this version of Faceclaw.'
    + ' Install the custom firmware, then connect.'),
  '안경 펌웨어가 이 버전의 Faceclaw와 호환되지 않습니다. 커스텀 펌웨어를 설치한 뒤 연결하세요.');
  // tr() still matches exactly; it does not learn the shapes.
  assert.equal(korean.tr('Glasses charging. Battery 42%.'), 'Glasses charging. Battery 42%.');
  assert.equal(korean.tr('Pairing with the glasses...'), '안경과 페어링하는 중...');
  // The keys this work did not touch read as before.
  assert.equal(korean.tr('Connected.'), '연결됨.');
  assert.equal(korean.tr('Disconnected.'), '연결 안 됨.');
  assert.equal(korean.tr('Connecting to the glasses...'), '안경에 연결하는 중...');
  assert.equal(korean.trStatus('Nothing in the table'), 'Nothing in the table');
});

test('English mode passes every status through, shapes included', () => {
  for (const text of ['Glasses charging. Battery 42%.', 'Voice control failed: boom', 'Pairing with the glasses...',
    'The glasses (AA) are not paired with this phone. Use "Pair glasses" to pair them again, then connect.']) {
    assert.equal(english.trStatus(text), text);
  }
});

test('every translated status keeps only characters the lens font draws', () => {
  const samples = [
    korean.trStatus('Glasses charging. Battery 100%.'),
    korean.trStatus('Glasses charging.'),
    korean.trStatus('Voice control failed: boom'),
    korean.trStatus('Could not open the recording: boom'),
    korean.trStatus('Connected. Retrying in 12s.'),
    korean.trStatus('Reconnecting after transport failure'),
    korean.trStatus('The glasses (AA:BB) are not paired with this phone. Use "Pair glasses" to pair them again, then connect.'),
    korean.trStatus('The glasses are not paired with this phone. Put them in their charging case with the lid open,'
      + ' then connect: they only pair in the case. A fully charged arm can take up to 5 minutes to notice it\'s in the case.'),
    korean.trStatus("The glasses aren't accepting this phone yet. Put them in pairing mode: on the charger,"
      + ' hold the button about 5 seconds until the light blinks blue.'),
  ];
  for (const sample of samples) {
    assert.match(sample, hangulOnly, sample);
    assert.match(sample, /[\uac00-\ud7a3]/, sample);
  }
});

test('the Kotlin session still emits exactly the lines trStatus translates', () => {
  const read = (file) => fs.readFileSync(path.join(ROOT, SESSION, file), 'utf8');
  const core = read('GlassesSessionCore.kt');
  assert.ok(core.includes('"Glasses charging. Battery $battery%."'), 'chargingStatusText still composes the percentage line');
  assert.match(core, /"Glasses charging\."/);

  const g1 = read('GlassesSessionG1.kt');
  assert.ok(g1.includes('setStateDisplay("connecting", "Pairing with the glasses...")'));
  assert.ok(g1.includes('"Pairing with the glasses again."'));
  assert.ok(g1.includes('"The glasses are not paired with this phone. Put them in their charging case"'));
  assert.ok(g1.includes('" with the lid open, then connect: they only pair in the case. " + G1_CASE_DELAY_HINT)'));
  const caseDelayHint = /private const val G1_CASE_DELAY_HINT = "([^"]+)"/.exec(g1)[1];
  const g1Unpaired = 'The glasses are not paired with this phone. Put them in their charging case'
    + ' with the lid open, then connect: they only pair in the case. ' + caseDelayHint;
  assert.match(korean.trStatus(g1Unpaired), /^안경이 이 휴대폰과 페어링되어 있지 않습니다\./);

  const controls = read('GlassesSessionControls.kt');
  assert.ok(controls.includes('"The glasses (" + address + ") are not paired with this phone."'));
  assert.ok(controls.includes('"The glasses firmware is not compatible with this version of Faceclaw."'));

  const voice = fs.readFileSync(path.join(ROOT,
    'native/kotlin/shared/src/commonMain/kotlin/com/faceclaw/app/audio/VoiceCaptureSession.kt'), 'utf8');
  assert.ok(voice.includes('emitStatus("Voice control failed: " + error.message)'));
  assert.ok(voice.includes('emitStatus("Could not open the recording: " + error.message)'));
});
