const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const home = require('./render-home.cjs')();
const notes = vm.runInNewContext(fs.readFileSync(require.resolve('./daily-reading.js'), 'utf8') + '\nDAILY_HOME_NOTES');

test('Each day stem has one distinct reading per home topic', () => {
  const topics = Array.from(home.matchAll(/data-day-topic="(\w+)"/g), m => m[1]);
  assert.deepEqual(topics, ['work', 'people', 'money']);
  assert.deepEqual(Object.keys(notes), [...'갑을병정무기경신임계']);
  const tips = new Set();
  const headings = new Set();
  for (const day of Object.values(notes)) {
    assert.deepEqual(Object.keys(day), topics);
    for (const lines of Object.values(day)) {
      assert.equal(lines.length, 3);
      assert.ok(lines.every(s => typeof s === 'string' && s.trim()));
      headings.add(lines.slice(0, 2).join(' '));
      tips.add(lines[2]);
    }
  }
  assert.equal(headings.size, 30);
  assert.equal(tips.size, 30);
});
