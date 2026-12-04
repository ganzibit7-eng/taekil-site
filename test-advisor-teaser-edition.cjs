const { test } = require('node:test');
const assert = require('node:assert/strict');
const edition = require('./advisor-teaser-edition');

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
function contents({headline, lead, chapters, closing, personalReading}) {
  return [headline, lead, ...chapters.flatMap(c => [c.title, ...c.paragraphs]), personalReading, closing];
}

test('all four previews form substantial independent four-chapter readings even before a chart is present', () => {
  const published = new Set();
  for (const topic of topics) {
    const preview = edition.build(topic);
    const passages = contents(preview);
    assert.equal(preview.chapters.length, 4);
    assert.ok(passages.join(' ').length >= 1500);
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

test('existing calendar evidence and selected concern change separate parts of the editorial reading', () => {
  for (const topic of topics) {
    const firstChapters = new Set();
    const chartPassages = new Set();
    for (let choice = 0; choice < topicChoices[topic]; choice++) {
      const result = edition.build(topic, fixture(fiveReadings[0], choice));
      firstChapters.add(result.chapters[0].paragraphs.at(-1));
    }
    assert.equal(firstChapters.size, topicChoices[topic]);
    for (const reading of fiveReadings) {
      const context = fixture(reading);
      const result = edition.build(topic, context);
      const explanation = result.personalReading;
      assert.ok(explanation.includes(reading[0]) && explanation.includes(reading[1]));
      assert.equal(contents(result).filter(p => p === explanation).length, 1);
      chartPassages.add(explanation.split('주목해요. ')[1]);
      assert.deepEqual(edition.build(topic, context), result);
    }
    assert.equal(chartPassages.size, fiveReadings.length);
    assert.ok(!chartPassages.has(undefined));
  }
});

test('incomplete or inconsistent context reveals no invented chart details or mislabeled excerpts', () => {
  const reading = fiveReadings[1];
  const original = fixture(reading);
  const general = edition.build('reunion');
  for (const [location,natal,family] of [
    ['시지 지장간 丙','丙寅','expression'], ['월간','丙寅','trust'],
    ['월간','庚午','expression'], ['이름','丙寅','expression']
  ]) {
    const candidate = { ...original, pillars:{...original.pillars, hour:'丙寅'},
      readings:[{term:'식신',natal,family,location}], choice:99 };
    assert.deepEqual(edition.build('reunion', candidate), general);
  }
  const inferred = edition.build('love', {...original,readings:[
    {...original.readings[0],location:'월지 지장간 丙'}
  ]});
  assert.match(inferred.personalReading, /월지 안의 丙에 담긴 ‘식신’/);
  const onlyChoice = edition.build('love', {choice:1});
  assert.equal(onlyChoice.chapters[0].paragraphs.length, 3);
  assert.equal(onlyChoice.chapters[2].paragraphs.length, 2);
});
