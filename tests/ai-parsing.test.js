// AI output parsing: validation, hallucination flagging, and the sample documents.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { extractJson, parseChanges, mockCompare } from '../lib/changes.js';

const v1 = fs.readFileSync(new URL('../samples/alpha_project_a_v1.txt', import.meta.url), 'utf8');
const v2 = fs.readFileSync(new URL('../samples/alpha_project_a_v2.txt', import.meta.url), 'utf8');

test('extracts JSON wrapped in a markdown fence', () => {
  assert.deepEqual(extractJson('Here:\n```json\n{"changes":[]}\n```'), { changes: [] });
});

test('rejects responses without JSON or without a changes array', () => {
  assert.throws(() => extractJson('sorry, I cannot help'), /JSON/);
  assert.throws(() => parseChanges('{"foo":1}', v1, v2), /changes/);
});

test('valid change with real evidence is not marked uncertain', () => {
  const raw = JSON.stringify({ changes: [{
    field: 'Entrance facade', old_value: 'limestone', new_value: 'terracotta',
    evidence_old: 'Entrance facade: limestone', evidence_new: 'Entrance facade: terracotta',
    departments: ['Marketing', 'design'], suggested_action: 'Update renders', uncertain: false,
  }] });
  const [c] = parseChanges(raw, v1, v2);
  assert.equal(c.uncertain, false);
  assert.deepEqual(c.departments, ['marketing', 'design']);
});

test('invented change (evidence not in the documents) is flagged uncertain', () => {
  const raw = JSON.stringify({ changes: [{
    field: 'Swimming pool', old_value: 'none', new_value: 'rooftop pool',
    evidence_old: 'Pool: none', evidence_new: 'Pool: rooftop', departments: ['unknown-dept'],
  }] });
  const [c] = parseChanges(raw, v1, v2);
  assert.equal(c.uncertain, true);
  assert.match(c.uncertainty_note, /not found/);
  assert.deepEqual(c.departments, ['marketing']); // unknown department replaced and noted
});

test('mock comparer finds exactly the 3 changes in the Cedar Heights sample', () => {
  const changes = parseChanges(mockCompare(v1, v2), v1, v2);
  assert.deepEqual(changes.map((c) => c.field).sort(), ['Clubhouse area', 'Entrance facade', 'Sales gallery opening']);
  const date = changes.find((c) => c.field === 'Sales gallery opening');
  assert.equal(date.old_value, '15 March 2027');
  assert.equal(date.new_value, '22 March 2027');
  assert.ok(changes.every((c) => c.uncertain === false));
});
