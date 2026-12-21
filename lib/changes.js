// Parsing and validating the AI's change list, plus a deterministic "mock" comparer.
import { DEPARTMENTS } from './policy.js';

const norm = (s) => String(s ?? '').toLowerCase().replace(/\s+/g, ' ').trim();

// Pull a JSON object out of a model reply (handles ```json fences or extra text).
export function extractJson(text) {
  if (typeof text !== 'string' || !text.trim()) throw new Error('Empty AI response');
  try { return JSON.parse(text); } catch { /* fall through */ }
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('AI response did not contain JSON');
  try { return JSON.parse(text.slice(start, end + 1)); }
  catch { throw new Error('AI response JSON could not be parsed'); }
}

// Validate and clean the change list. Anything the AI says that we cannot find in the
// documents is kept but marked uncertain, so a reviewer sees it was not verified.
export function parseChanges(raw, oldText, newText) {
  const data = typeof raw === 'string' ? extractJson(raw) : raw;
  const list = Array.isArray(data) ? data : data?.changes;
  if (!Array.isArray(list)) throw new Error('AI response has no "changes" array');

  const oldN = norm(oldText);
  const newN = norm(newText);

  return list
    .filter((c) => c && typeof c === 'object' && String(c.field || '').trim())
    .map((c) => {
      const notes = [];
      const evidenceOld = String(c.evidence_old ?? '').trim();
      const evidenceNew = String(c.evidence_new ?? '').trim();
      if (evidenceOld && !oldN.includes(norm(evidenceOld))) notes.push('old evidence not found in version text');
      if (evidenceNew && !newN.includes(norm(evidenceNew))) notes.push('new evidence not found in version text');
      if (!evidenceOld && !evidenceNew) notes.push('no evidence quoted');

      let departments = (Array.isArray(c.departments) ? c.departments : [c.departments])
        .map((d) => norm(d))
        .filter((d) => DEPARTMENTS.includes(d));
      if (!departments.length) { departments = ['marketing']; notes.push('department inferred by default'); }

      const aiUncertain = c.uncertain === true || c.uncertain === 'true';
      if (aiUncertain && c.uncertainty_note) notes.unshift(String(c.uncertainty_note));
      else if (aiUncertain) notes.unshift('AI marked this impact as inferred');

      return {
        field: String(c.field).trim().slice(0, 200),
        old_value: c.old_value == null ? null : String(c.old_value).slice(0, 1000),
        new_value: c.new_value == null ? null : String(c.new_value).slice(0, 1000),
        evidence_old: evidenceOld.slice(0, 1000) || null,
        evidence_new: evidenceNew.slice(0, 1000) || null,
        departments,
        suggested_action: String(c.suggested_action ?? '').slice(0, 500) || null,
        uncertain: aiUncertain || notes.length > 0,
        uncertainty_note: notes.length ? notes.join('; ') : null,
      };
    });
}

// ---- Mock comparer (AI_PROVIDER=mock): splits "Key: value." sentences and diffs them ----

function toFields(text) {
  const map = new Map();
  for (const part of String(text).split(/\.\s+|\n+/)) {
    const idx = part.indexOf(':');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim().replace(/\.$/, '');
    if (key) map.set(key, { value, sentence: part.trim().replace(/\.$/, '') });
  }
  return map;
}

const MOCK_RULES = [
  [/facade|elevation|material/i, ['design', 'marketing'], 'Update renders and brochure visuals'],
  [/area|sqm|size/i, ['marketing', 'sales'], 'Update area figures in sales collateral'],
  [/opening|date|launch/i, ['marketing', 'sales'], 'Reschedule launch communications and customer visits'],
  [/mix|bhk|unit/i, ['sales'], 'Update inventory and price list'],
];

export function mockCompare(oldText, newText) {
  const a = toFields(oldText);
  const b = toFields(newText);
  const keys = new Set([...a.keys(), ...b.keys()]);
  const changes = [];
  for (const key of keys) {
    const o = a.get(key);
    const n = b.get(key);
    if (o?.value === n?.value) continue;
    const rule = MOCK_RULES.find(([re]) => re.test(key));
    changes.push({
      field: key,
      old_value: o?.value ?? null,
      new_value: n?.value ?? null,
      evidence_old: o?.sentence ?? '',
      evidence_new: n?.sentence ?? '',
      departments: rule ? rule[1] : ['marketing'],
      suggested_action: rule ? rule[2] : 'Review the change with the project team',
      uncertain: !rule,
      uncertainty_note: rule ? undefined : 'Department impact inferred (no matching rule)',
    });
  }
  return { changes };
}
