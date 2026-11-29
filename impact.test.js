import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze } from './impact.js';
const graph = { core:{paths:['lib/core'],dependsOn:[]}, api:{paths:['api'],dependsOn:['core']},
  web:{paths:['web'],dependsOn:['api','core']}, docs:{paths:['docs'],dependsOn:[]} };

test('reverse closure and shortest explanations', () => {
  const result = analyze(graph, ['lib/core/types.js']);
  assert.deepEqual(result.affected,['core','api','web']);
  assert.deepEqual(result.reasons.web,['core','web']);
  assert.deepEqual(result.direct,['core']);
});
test('ownership respects directory boundaries', () => {
  const result = analyze(graph,['lib/core-extra/a.js','other']);
  assert.deepEqual(result.affected,[]); assert.equal(result.unowned.length,2);
});
test('independent changes combine without duplicate builds', () => {
  assert.deepEqual(analyze(graph,['api/x.js','web/x.js']).affected,['api','web']);
});
test('unknown dependencies and cycles fail visibly', () => {
  assert.throws(()=>analyze({a:{paths:['a'],dependsOn:['missing']}},[]),/Unknown/);
  assert.throws(()=>analyze({a:{paths:['a'],dependsOn:['b']},b:{paths:['b'],dependsOn:['a']}},[]),/cycle/);
});
test('traversal paths cannot silently bypass ownership', () => {
  assert.throws(()=>analyze(graph,['lib/../api/a.js']));
});
