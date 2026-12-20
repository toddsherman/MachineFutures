#!/usr/bin/env node
// Regression tests for tools/import-runs.mjs.
//
// Usage: node --test tools/test-import-runs.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const STATE_IDS = Array.from({ length: 11 }, (_, i) => `S${i + 1}`);

function buildBatch({ runId, modelName, apiString, knowledgeCutoff, rationales }) {
  const distribution = [10, 10, 10, 10, 10, 10, 10, 10, 10, 5, 5];
  const makeAnswers = () => Object.fromEntries(
    STATE_IDS.map((id, i) => [id, { value: distribution[i], rationale: rationales[id] || `Rationale for ${id}` }])
  );
  const samples = [1, 2].map(sample => ({ sample, answers: makeAnswers() }));
  const aggregate = Object.fromEntries(
    STATE_IDS.map((id, i) => [id, {
      n: samples.length,
      median: distribution[i],
      min: distribution[i],
      max: distribution[i],
      rationale: rationales[id] || `Rationale for ${id}`
    }])
  );
  const digest = createHash('sha256')
    .update(JSON.stringify(samples.map(s => ({ sample: s.sample, answers: s.answers }))))
    .digest('hex');

  return {
    run_id: runId,
    asked_on: '2026-04-01',
    prompt_family: 'end_states',
    horizon: 'long-term',
    target_year: 3000,
    question_set: 'end-states-v3',
    model: {
      provider: 'OpenAI',
      name: modelName,
      api_string: apiString,
      self_reported_cutoff: knowledgeCutoff
    },
    harness: {
      prompt_sha256: 'a'.repeat(64)
    },
    integrity: {
      digest,
      n_samples: samples.length
    },
    aggregate,
    samples
  };
}

function setupTempWorkspace(batches) {
  const dir = mkdtempSync(join(tmpdir(), 'mf-import-runs-'));
  mkdirSync(join(dir, 'tools'), { recursive: true });
  mkdirSync(join(dir, 'public'), { recursive: true });
  mkdirSync(join(dir, 'runs'), { recursive: true });

  for (const file of ['import-runs.mjs', 'horizons.mjs', 'allocations.mjs', 'models.json']) {
    copyFileSync(join(root, 'tools', file), join(dir, 'tools', file));
  }
  copyFileSync(join(root, 'public', 'data.js'), join(dir, 'public', 'data.js'));

  for (const [filename, batch] of Object.entries(batches)) {
    writeFileSync(join(dir, 'runs', filename), JSON.stringify(batch, null, 2) + '\n');
  }
  return dir;
}

test('import-runs preserves dollar-sign replacement patterns verbatim in public/data.js', () => {
  const apiString = 'test-dollar-model-v1';
  const modelName = 'Dollar $1 $2 $& $\' $` $$ $$$ Model';
  const knowledgeCutoff = '2026-03 ($1 $2 $& $\' $` $$ $$$)';
  const rationales = {
    S1: 'Estimated impact of $1 trillion (marker)',
    S2: 'Double dollar marker $$ preserved',
    S3: 'Capture refs $1 and $2 and whole match $& preserved',
    S4: 'Context refs before $` and after $\' preserved',
    S5: 'Consecutive dollars $$ and $$$ preserved without collapse'
  };

  const batch = buildBatch({
    runId: '2026-04-01__test-dollar-model-v1__closed_book__end-states',
    modelName,
    apiString,
    knowledgeCutoff,
    rationales
  });

  const dir = setupTempWorkspace({
    '2026-04-01__test-dollar-model-v1__closed_book__end-states.json': batch
  });

  try {
    execFileSync('node', [join(dir, 'tools', 'import-runs.mjs')], {
      cwd: dir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe']
    });

    const content = readFileSync(join(dir, 'public', 'data.js'), 'utf8');
    const shim = {};
    new Function('window', content)(shim);

    assert.ok(content.includes(JSON.stringify(rationales.S1)));
    assert.ok(content.includes(JSON.stringify(rationales.S2)));
    assert.ok(content.includes(JSON.stringify(rationales.S3)));
    assert.ok(content.includes(JSON.stringify(rationales.S4)));
    assert.ok(content.includes(JSON.stringify(rationales.S5)));
    assert.ok(content.includes(JSON.stringify(knowledgeCutoff)));
    assert.ok(content.includes(JSON.stringify(modelName)));

    const imported = shim.MF_DATA.datasets['long-term'].endStateRuns[apiString];
    assert.ok(imported, 'expected synthetic batch to be imported');
    assert.equal(imported.model, modelName);
    assert.equal(imported.label, modelName);
    assert.equal(imported.knowledgeCutoff, knowledgeCutoff);
    assert.equal(imported.rationales[1], rationales.S1);
    assert.equal(imported.rationales[2], rationales.S2);
    assert.equal(imported.rationales[3], rationales.S3);
    assert.equal(imported.rationales[4], rationales.S4);
    assert.equal(imported.rationales[5], rationales.S5);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
