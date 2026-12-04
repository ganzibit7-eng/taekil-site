const test = require('node:test');
const assert = require('node:assert/strict');
const {build} = require('./annual-trial-reader.js');

const saved = {
  year:2027, month:7, topic:'수입·자산', pillars:{year:'己巳',month:'丙子',day:'丙寅'},
  period:{from:'2027-07-07 16:37:03 KST',untilExclusive:'2027-08-01 00:00:00 KST',yearGanZhi:'丁未',monthGanZhi:'丁未'},
  reading:'서버에 저장된 원래 원고',action:'서버에 저장된 개인 조언'
};
const text = sections => sections.flatMap(section => section.paragraphs).join(' ');

test('saved report content stays intact and each trial topic gets its own case and closing', () => {
  const snapshot = structuredClone(saved);
  const topics = ['연애·결혼','수입·자산','직업·사업','가족·건강관리'];
  const readings = topics.map(topic => build({...saved,topic}));
  assert.deepEqual(saved,snapshot);
  assert.equal(new Set(readings.map(sections => sections[1].paragraphs[1])).size,4);
  assert.equal(new Set(readings.map(sections => sections.at(-1).paragraphs[1])).size,4);
  for (const sections of readings) {
    const prose = text(sections);
    assert.match(prose,/소서 이후/);
    assert.match(prose,/7월 7일 16시 37분/);
    assert.match(prose,/병오\(丙午\)/);
    assert.match(prose,/정미\(丁未\)/);
    assert.ok(!prose.includes(saved.reading) && !prose.includes(saved.action));
    assert.equal(new Set(sections.flatMap(s => s.paragraphs)).size,sections.flatMap(s => s.paragraphs).length);
  }
});

test('different day stems and branch contacts change the actual paragraphs; incompatible records have no fabricated extension', () => {
  const alone = build({...saved,pillars:{day:'丙寅'}});
  const contact = build({...saved,pillars:{day:'壬午'}});
  assert.notEqual(alone[0].paragraphs[0],contact[0].paragraphs[0]);
  assert.notEqual(alone[2].paragraphs[1],contact[2].paragraphs[1]);
  assert.equal(contact.length,alone.length+1);
  assert.match(text(contact),/육합/);
  assert.doesNotMatch(text(alone),/태어난 시각/);
  assert.deepEqual(build({...saved,period:{...saved.period,monthGanZhi:'癸卯'}}),[]);
  assert.deepEqual(build({...saved,topic:'다른 주제'}),[]);
  assert.deepEqual(build(null),[]);
});
