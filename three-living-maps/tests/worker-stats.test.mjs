import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/src/worker.mjs';

const NODE_EVIDENCE = { '已核实': 116, '部分核实': 20, '推断': 1, '待核实': 5 };
const REL_EVIDENCE = { '已核实': 184, '部分核实': 25, '推断': 24, '待核实': 5 };

function makeDb() {
  return {
    prepare(sql) {
      let args = [];
      return {
        bind(...nextArgs) { args = nextArgs; return this; },
        async first() {
          if (sql.includes('FROM eval_runs')) {
            return { total: 14, passed: 7, run_at: '2026-11-01T05:07:57.879Z', model: 'glm-4.7-flash', channel: 'zhipu' };
          }
          if (sql.includes('FROM nodes')) {
            if (sql.includes('evidence_status=?')) return { c: NODE_EVIDENCE[args[0]] ?? 0 };
            if (sql.includes("map_type='domain'")) return { c: 67 };
            if (sql.includes("map_type='ecosystem'")) return { c: 45 };
            if (sql.includes("map_type='cognition'")) return { c: 30 };
            if (sql.includes('fast_variable=1')) return { c: 28 };
            return { c: 142 };
          }
          if (sql.includes('FROM relations')) {
            if (sql.includes('evidence_status=?')) return { c: REL_EVIDENCE[args[0]] ?? 0 };
            return { c: 238 };
          }
          if (sql.includes('FROM sources')) return { c: 44 };
          if (sql.includes('FROM update_log')) return { c: 7 };
          if (sql.includes('FROM feedback')) return { c: 0 };
          if (sql.includes('FROM candidate_content')) return { c: 0 };
          if (sql.includes('FROM eval_items')) return { c: 14 };
          if (sql.includes('FROM ai_usage')) return { c: 89 };
          throw new Error('unexpected SQL: ' + sql);
        }
      };
    }
  };
}

test('Worker /api/meta 返回与 Express 一致的核实状态和评测摘要', async () => {
  const res = await worker.fetch(
    new Request('https://example.test/api/meta'),
    { DB: makeDb(), API_RATE_PER_MIN: '1000' }
  );
  const body = await res.json();
  assert.equal(res.status, 200, JSON.stringify(body));
  assert.deepEqual(body.stats.nodes_by_evidence, NODE_EVIDENCE);
  assert.deepEqual(body.stats.relations_by_evidence, REL_EVIDENCE);
  assert.deepEqual(body.stats.eval_latest, {
    total: 14,
    passed: 7,
    pass_rate: 50,
    run_at: '2026-11-01T05:07:57.879Z',
    model: 'glm-4.7-flash',
    channel: 'zhipu'
  });
});