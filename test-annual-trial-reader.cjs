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

test('each topic offers two choices, with the time and reading tied to the saved period', () => {
  const topics=['연애·결혼','수입·자산','직업·사업','가족·건강관리'];
  const cases=topics.map(topic=>build({...saved,topic}).find(chapter=>chapter.type==='choice-case'));
  assert.equal(new Set(cases.map(scene=>scene.title)).size,4);
  for(const scene of cases){
    assert.match(scene.label,/가상/);
    assert.match(scene.paragraphs[1],/일간\(병화·丙\)을 기준으로 소서 뒤 정미월의 윗글자.*겁재/);
    assert.match(scene.closing,/소서 전 병오월.*비견/);
    assert.equal(scene.choices.length,2);
    assert.notEqual(scene.choices[0].title,scene.choices[1].title);
  }
  const early={...saved,period:{from:'2027-07-01 00:00:00 KST',untilExclusive:'2027-07-07 16:37:03 KST',yearGanZhi:'丁未',monthGanZhi:'丙午'}};
  const scene=build(early).find(chapter=>chapter.type==='choice-case');
  assert.match(scene.paragraphs[1],/소서 전 병오월의 윗글자.*비견/);
  assert.match(scene.closing,/소서 뒤 정미월.*겁재/);
  const qi=build({...saved,evidence:'상관'}).find(chapter=>chapter.type==='choice-case');
  assert.match(qi.paragraphs[1],/아랫글자의 중심 기운.*상관/);
});

test('all four fictional trial stories have two independent endings and local illustrations', () => {
  const fs=require('node:fs'),path=require('node:path');
  const scenes=['연애·결혼','수입·자산','직업·사업','가족·건강관리'].map(topic=>
    build({...saved,topic}).find(chapter=>chapter.type==='choice-case'));
  assert.equal(new Set(scenes.flatMap(({strip})=>[strip.art,strip.end])).size,8);
  for(const {choices,strip} of scenes){
    for(const asset of [strip.art,strip.end]){
      assert.match(asset,/^[a-z-]+$/);
      assert.ok(fs.statSync(path.join(__dirname,'assets',asset+'.webp')).size>0);
    }
    assert.ok(strip.alt&&strip.endAlt&&strip.line&&strip.pause&&strip.endLine);
    assert.equal(strip.turns.length,choices.length);
    for(const field of ['label','quote','outcome']){
      assert.ok(strip.turns.every(turn=>turn[field]));
      assert.equal(new Set(strip.turns.map(turn=>turn[field])).size,choices.length);
    }
  }
});

test('the trial index identifies both local start dates and highlights only the saved window', () => {
  const early={...saved,period:{from:'2027-07-01 00:00:00 KST',untilExclusive:'2027-07-07 16:37:03 KST',yearGanZhi:'丁未',monthGanZhi:'丙午'}};
  for (const [record,selected] of [[early,0],[saved,1]]) {
    const periods=build(record).filter(chapter=>chapter.starts);
    assert.deepEqual(periods.map(chapter=>chapter.starts),['7월 1일','7월 7일 16시 37분']);
    assert.deepEqual(periods.map(chapter=>chapter.selected),[selected===0,selected===1]);
  }
});

test('the two dialogue routes keep both date windows in order and match the readers actual stems',()=>{
  const topics=['연애·결혼','수입·자산','직업·사업','가족·건강관리'];
  for(const topic of topics){
    const first=new Set(),second=new Set();
    for(const day of ['甲子','乙丑','丙寅','丁卯','戊辰','己巳','庚午','辛未','壬申','癸酉']){
      const record={...saved,topic,pillars:{day}};
      const {timeline}=build(record).find(s=>s.type==='choice-case');
      assert.equal(timeline.boundary,'7월 7일 16시 37분');
      assert.deepEqual(timeline.periods.map(p=>p.label),['소서 전','소서 이후']);
      const [early,late]=timeline.periods;
      assert.match(early.basis,/^병오월 · 월간 /);
      assert.match(late.basis,/^정미월 · 월간 /);
      const prompts=[...early.prompts,...late.prompts];
      assert(prompts.every(s=>typeof s==='string'&&s.length>12));
      assert.equal(new Set(prompts).size,4);
      first.add(early.prompts[0]);second.add(early.prompts[1]);
    }
    assert.equal(first.size,5);assert.equal(second.size,5);
  }
});
test('an alternate source applies to the selected window only and does not reorder the dates',()=>{
  const pick=r=>build(r).find(s=>s.type==='choice-case').timeline.periods;
  const late=pick({...saved,evidence:'상관'});
  assert.deepEqual(late.map(s=>s.basis),['병오월 · 월간 비견','정미월 · 월지 본기 상관']);
  assert.match(late[1].prompts[0],/포장/);
  const early=pick({...saved,evidence:'겁재',period:{...saved.period,
    from:'2027-07-01 00:00:00 KST',untilExclusive:saved.period.from,monthGanZhi:'丙午'}});
  assert.deepEqual(early.map(s=>s.basis),['병오월 · 월지 본기 겁재','정미월 · 월간 겁재']);
  assert.deepEqual(pick({...saved,evidence:'invalid'}),pick(saved));
});
