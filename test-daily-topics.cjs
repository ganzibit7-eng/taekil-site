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

test('Every daily reading keeps the explanation, all topic texts, actions and color', () => {
  const {dailyFortuneReading, readings, colors} = vm.runInNewContext(
    fs.readFileSync(require.resolve('./daily-reading.js'), 'utf8') +
      '\n({dailyFortuneReading,readings:DAILY_STEM_READINGS,colors:DAILY_ELEMENT_DETAILS})',
    {CHEONGAN: [...'갑을병정무기경신임계'], ganjiFull: String,
      ohaengOf: n => '목목화화토토금금수수'[n % 10],
      GENERATES: {목:'화', 화:'토', 토:'금', 금:'수', 수:'목'},
      OVERCOMES: {목:'토', 화:'금', 토:'수', 금:'목', 수:'화'}}
  );
  for (let birth = 0; birth < 10; birth++) {
    for (let day = 0; day < 10; day++) {
      const paper = dailyFortuneReading(birth, day);
      const type = paper.match(/오늘의 흐름 · (\S+)<\/h4>/)[1];
      assert.ok(readings[type].every(line => paper.includes(line)));
      assert.ok(colors['목목화화토토금금수수'[day]].every(line => paper.includes(line)));
      for (const topic of ['work','people','money']) {
        assert.ok(paper.includes('aria-controls="daily-' + topic + '"'));
        assert.ok(paper.includes('<dd id="daily-' + topic + '">'));
      }
    }
  }
});
