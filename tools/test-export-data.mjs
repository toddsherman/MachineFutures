import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { cell, csv, exportData } from './export-data.mjs';

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  return rows;
}

test('cell neutralizes leading spreadsheet formula characters', () => {
  assert.equal(cell('=1+1'), "'=1+1");
  assert.equal(cell('+1+1'), "'+1+1");
  assert.equal(cell('+123'), "'+123");
  assert.equal(cell('-1+1'), "'-1+1");
  assert.equal(cell('-SUM(A1:A2)'), "'-SUM(A1:A2)");
  assert.equal(cell('@SUM(1,2)'), `"'@SUM(1,2)"`);
  assert.equal(cell('\tfoo'), "'\tfoo");
  assert.equal(cell('\rfoo'), `"'\rfoo"`);
});

test('cell neutralizes formula triggers preceded by whitespace', () => {
  assert.equal(cell(' =1+1'), "' =1+1");
  assert.equal(cell('   =HYPERLINK("https://example.com")'), `"'   =HYPERLINK(""https://example.com"")"`);
  assert.equal(cell('\t=1+1'), "'\t=1+1");
  assert.equal(cell('\r=1+1'), `"'\r=1+1"`);
  assert.equal(cell('\n=1+1'), `"'\n=1+1"`);
  assert.equal(cell('  -foo'), "'  -foo");
  assert.equal(cell('  +1'), "'  +1");
  assert.equal(cell('  @A1'), "'  @A1");
});

test('cell preserves genuine numeric values and numeric strings', () => {
  assert.equal(cell(0), '0');
  assert.equal(cell(12.5), '12.5');
  assert.equal(cell(-1.5), '-1.5');
  assert.equal(cell('0.0'), '0.0');
  assert.equal(cell('12.5'), '12.5');
  assert.equal(cell('-1.5'), '-1.5');
});

test('cell handles normal prose, empty values, quotes, commas, and newlines', () => {
  assert.equal(cell(null), '');
  assert.equal(cell(undefined), '');
  assert.equal(cell(''), '');
  assert.equal(cell('Normal prose without special characters.'), 'Normal prose without special characters.');
  assert.equal(cell('Contains, a comma'), '"Contains, a comma"');
  assert.equal(cell('Said "hello"'), '"Said ""hello"""');
  assert.equal(cell('Line 1\nLine 2'), '"Line 1\nLine 2"');
  assert.equal(cell('=1+1, "quoted"\nline 2'), `"'=1+1, ""quoted""\nline 2"`);
});

test('csv formats header and rows with formula neutralization and RFC 4180 quoting', () => {
  const output = csv(
    ['model', 'probability_pct', 'rationale'],
    [
      ['Model A', 12.5, '=1+1'],
      ['Model B', -1.5, 'Safe, "quoted" text'],
      ['Model C', '0.0', ' =2+2']
    ]
  );

  assert.equal(
    output,
    [
      'model,probability_pct,rationale',
      "Model A,12.5,'=1+1",
      'Model B,-1.5,"Safe, ""quoted"" text"',
      "Model C,0.0,' =2+2",
      ''
    ].join('\n')
  );
});

test('exportData neutralizes formula prefixes in rationales.csv and quality.csv', () => {
  const tempRoot = mkdtempSync(join(tmpdir(), 'mf-export-test-'));
  try {
    mkdirSync(join(tempRoot, 'public'), { recursive: true });
    mkdirSync(join(tempRoot, 'runs'), { recursive: true });

    const states = Array.from({ length: 11 }, (_, i) => ({
      id: i + 1,
      name: `State ${i + 1}`,
      family: 'Family',
      extinction: i < 3 ? 'gone' : i < 5 ? 'risk' : null,
      description: `Description ${i + 1}`
    }));
    const probabilities = Object.fromEntries(states.map((s, idx) => [s.id, idx === 0 ? 100 : 0]));
    const range = Object.fromEntries(states.map((s, idx) => [s.id, idx === 0 ? [100, 100] : [0, 0]]));
    const payload = {
      defaultHorizon: 'long-term',
      horizons: [{ id: 'long-term', label: 'Long-term', targetYear: 3000 }],
      states,
      datasets: {
        'long-term': {
          datasetDate: '01.01.26',
          leaderHistory: [],
          endStateRuns: {
            'test-model': {
              label: 'Test Model',
              provider: 'TestLab',
              date: '2026-01-01',
              sampleCount: 1,
              questionSet: 'v1',
              promptSha256: '0'.repeat(64),
              probabilities,
              range,
              quartiles: range,
              exposurePublished: { value: 100, se: 0 },
              rationales: { 1: '=1+1' }
            }
          }
        }
      }
    };
    writeFileSync(join(tempRoot, 'public', 'data.js'), `window.MF_DATA = ${JSON.stringify(payload)};\n`);

    const answers = Object.fromEntries(states.map((s, idx) => [`S${s.id}`, { value: idx === 0 ? 100 : 0, rationale: idx === 0 ? '=1+1' : 'ok' }]));
    const batch = {
      run_id: 'test-batch',
      prompt_family: 'end_states',
      asked_on: '2026-01-01',
      question_set: 'v1',
      model: { name: 'Test Model', api_string: 'test-model', provider: 'TestLab' },
      harness: {
        prompt_sha256: '0'.repeat(64),
        failures: [{ kind: 'permanent', reason: '=2+2' }]
      },
      samples: [{ sample: 1, answers }]
    };
    writeFileSync(join(tempRoot, 'runs', 'test-batch.json'), JSON.stringify(batch, null, 2));

    exportData(tempRoot);

    const rationaleRows = parseCsv(readFileSync(join(tempRoot, 'data', 'rationales.csv'), 'utf8'));
    const rationaleCol = rationaleRows[0].indexOf('rationale');
    assert.equal(rationaleRows[1][rationaleCol], "'=1+1");
    assert.doesNotMatch(rationaleRows[1][rationaleCol], /^[\t\r ]*[=+\-@]/);

    const qualityRows = parseCsv(readFileSync(join(tempRoot, 'data', 'quality.csv'), 'utf8'));
    const reasonCol = qualityRows[0].indexOf('rejection_reasons');
    assert.equal(qualityRows[1][reasonCol], "'=2+2");
    assert.doesNotMatch(qualityRows[1][reasonCol], /^[\t\r ]*[=+\-@]/);
  } finally {
    rmSync(tempRoot, { recursive: true, force: true });
  }
});
