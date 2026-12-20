const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const edition = require('./advisor-teaser-edition');
const guideContext = {window:{}, renderTodayGanji() {}};
const calendar = fs.readFileSync(require.resolve('./src/home/saju-calendar'),'utf8').split('function scoreDate')[0];
vm.runInNewContext(calendar+'\n'+fs.readFileSync(require.resolve('./report-pillar-guide'),'utf8'), guideContext);
const build = (topic,context) => edition.build(topic,context,guideContext.window.TaekilReportGuide);

const topics = ['love', 'wealth', 'reunion', 'career'];
const topicChoices = {love:3, wealth:3, reunion:2, career:3};
const fiveReadings = [
  ['甲戌', '비견', 'peer'], ['丙寅', '식신', 'expression'], ['戊辰', '편재', 'practical'],
  ['庚午', '편관', 'trust'], ['壬申', '편인', 'support']
];
function fixture([natal, term, family], choice = 0) {
  return { day:'甲子', known:false, pillars:{day:'甲子', month:natal},
    readings:[{location:'월간', natal, term, family}], choice };
}
function contents({headline, lead, chapters, closing, personalReading,focus}) {
  return [headline, lead, focus, ...chapters.flatMap(c => [c.title, ...c.paragraphs]), personalReading, closing];
}

test('all four previews contain seven substantial independent chapters even before a chart is present', () => {
  const published = new Set();
  for (const topic of topics) {
    const preview = build(topic);
    const passages = contents(preview);
    assert.equal(preview.chapters.length, 7);
    assert.ok(passages.join(' ').length >= 2750);
    for (const chapter of preview.chapters) {
      assert.ok(chapter.label && chapter.paragraphs.length >= 2);
      for (const paragraph of chapter.paragraphs) {
        assert.ok(paragraph.length > 45 && paragraph.length < 260);
        assert.ok(!published.has(paragraph), 'Paragraph repeated across previews: ' + paragraph);
        published.add(paragraph);
      }
    }
    assert.doesNotMatch(passages.join(' '), /\d+\s*[월일%]|undefined|NaN/);
  }
  assert.equal(edition.build('other'), null);
  assert.equal(edition.build('toString'), null);
});

test('fictional scenes, chosen dilemmas and verified signs occupy distinct sections in reading order', () => {
  for (const topic of topics) {
    const general = build(topic);
    const [scene, dilemma, signs] = general.chapters.slice(3,6);
    assert.deepEqual([scene.label,dilemma.label,signs.label],['가상 사례','고민의 갈림길','눈여겨볼 신호']);
    assert.equal(scene.paragraphs.length,3);
    assert.equal(general.chapters[6].paragraphs.some(p => p.includes('본편')),true);
    assert.deepEqual(build(topic,{choice:99}).chapters,general.chapters);
    const variants = new Set();
    for (let choice = 0; choice < topicChoices[topic]; choice++) {
      const withChoice = build(topic,{choice});
      const filled = build(topic,fixture(fiveReadings[1],choice));
      assert.deepEqual(filled.chapters[3],scene);
      assert.equal(filled.chapters[4].paragraphs.length,3);
      assert.deepEqual(withChoice.chapters[4],filled.chapters[4]);
      assert.deepEqual(withChoice.chapters[5],signs);
      assert.ok(filled.chapters[5].paragraphs[0].includes('병인(丙寅)에서 확인한 ‘식신’'));
      assert.ok(contents(filled).join(' ').length > 3000);
      for(const p of filled.chapters[4].paragraphs.slice(1)) {
        assert.ok(!variants.has(p),'A chosen concern needs a different response');
        variants.add(p);
      }
    }
    const signals = fiveReadings.map(r=>build(topic,fixture(r)).chapters[5].paragraphs[0]);
    assert.equal(new Set(signals.map(s=>s.split('관점에서는 ')[1])).size,5);
  }
});

test('each concern and chart family selects an original, non-repeated opening', () => {
  const openingReadings = new Set();
  for (const topic of topics) {
    for (let choice = 0; choice < topicChoices[topic]; choice++) {
      for (const reading of fiveReadings) {
        const context = fixture(reading,choice);
        const result = build(topic,context);
        assert.ok(result.personalReading.includes(reading[0]) && result.personalReading.includes(reading[1]));
        assert.match(result.personalReading,/갑목/);
        assert.ok(result.focus.length >= 60 && !openingReadings.has(result.focus));
        openingReadings.add(result.focus);
        assert.equal(contents(result).filter(p => p === result.focus).length,1);
        assert.deepEqual(build(topic,context),result);
      }
    }
  }
  assert.equal(openingReadings.size,55);
});

test('incomplete or inconsistent context reveals no invented chart details or mislabeled excerpts', () => {
  const reading = fiveReadings[1];
  const original = fixture(reading);
  const general = build('reunion');
  for (const [location,natal,family] of [
    ['시지 지장간 丙','丙寅','expression'], ['월간','丙寅','trust'],
    ['월간','庚午','expression'], ['이름','丙寅','expression']
  ]) {
    const candidate = { ...original, pillars:{...original.pillars, hour:'丙寅'},
      readings:[{term:'식신',natal,family,location}], choice:99 };
    assert.deepEqual(build('reunion', candidate), general);
  }
  const inferred = build('love', {...original,readings:[
    {...original.readings[0],location:'월지 지장간 丙'}
  ]});
  assert.match(inferred.personalReading,/태어난 달.*병인\(丙寅\).*아랫글자에 담긴 병\(丙\).*식신/);
  const onlyChoice = build('love', {choice:1});
  assert.match(onlyChoice.focus,/다툰 뒤/);
  assert.equal(onlyChoice.chapters[0].paragraphs.length,2);
  assert.equal(onlyChoice.chapters[2].paragraphs.length, 2);
});

test('three real calculated unknown-hour profiles differ at the opening or at a second verified natal anchor', () => {
  // Snapshots of TaekilSeohwaReading.timeSlots using the same lunar-javascript calendar as the site.
  const cases=[
    ['1990-01-01','丙寅','丙子','비견','peer','癸','정관','trust','병화','병자'],
    ['1992-04-18','甲子','甲辰','비견','peer','戊','편재','practical','갑목','갑진'],
    ['2004-09-24','丙午','癸酉','정관','trust','辛','정재','practical','병화','계유']
  ];
  for(const topic of topics) {
    const rendered=cases.map(([,day,month,term,family,hidden,secondTerm,secondFamily,hangulDay,hangulMonth])=>{
      const readings=[{natal:month,location:'월간',term,family},
        {natal:month,location:'월지 지장간 '+hidden,term:secondTerm,family:secondFamily}];
      const r=build(topic,{known:false,day,pillars:{day,month},choice:0,readings});
      assert.ok(r.personalReading.includes(hangulDay) && r.personalReading.includes(hangulMonth+'('+month+')'));
      assert.ok(r.chapters[2].paragraphs[1].includes('아랫글자에 담긴 ‘'+secondTerm+'’'));
      assert.ok(r.chapters[5].paragraphs[0].includes(hangulMonth+'('+month+')에서 확인한 ‘'+secondTerm+'’'));
      assert.doesNotMatch(contents(r).join(' '),/태어난 시간|시주|시지/);
      return r;
    });
    assert.notEqual(rendered[1].focus,rendered[2].focus);
    assert.equal(rendered[0].focus,rendered[1].focus); // Both share 比肩 for their primary anchor.
    assert.notEqual(rendered[0].chapters[2].paragraphs[1],rendered[1].chapters[2].paragraphs[1]);
  }
});

test('opening advice changes with verified evidence and falls back to the general essay',()=>{
  const all=new Set();
  for(const topic of topics){
    for(const reading of fiveReadings){
      const verified=fixture(reading);
      const {lead}=build(topic,verified);
      assert.ok(lead.length>55 && lead.length<180 && !all.has(lead));
      assert.doesNotMatch(lead,/undefined|NaN|반드시|무조건|확률/);
      all.add(lead);
      verified.readings[0].natal='not-in-chart';
      assert.equal(build(topic,verified).lead,build(topic).lead);
    }
  }
  assert.equal(all.size,20);
});
