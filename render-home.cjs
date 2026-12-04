const fs = require('node:fs');
const path = require('node:path');
const source = path.join(__dirname, 'src', 'home');

const escapeText = text => String(text).replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;',
})[char]);
const content = file => JSON.parse(fs.readFileSync(path.join(__dirname, 'content', file), 'utf8'));
const profile = '1990년 4월 2일 양력 · 출생시간·성별 미상';

function annualRelatedReports() {
  const catalog = content('consultation-share-pages.json');
  const questions = [
    ['wealth', '내가 번 돈이 손에 남기 쉬운 달은 언제일까요?'],
    ['career', '지금 자리를 지킬 때와 옮길 때, 어떻게 다를까요?'],
    ['love', '새 인연과 가까워질 때 나는 어떤 신호를 보낼까요?'],
    ['reunion', '먼저 연락할 때와 조금 더 기다릴 때는 언제일까요?'],
  ];
  return questions.map(([topic, question]) => {
    const report = catalog[topic];
    const title = report.title.replace(/\s*\|\s*택일소$/, '');
    return '<li><a href="/consultation/' + topic + '/"><img src="/' + escapeText(report.image) +
      '" width="52" height="64" loading="lazy" decoding="async" alt=""><span><strong>' + escapeText(title) +
      '</strong><small>' + escapeText(question) + '</small></span></a></li>';
  }).join('\n');
}

const bannerTopics = new Map([
  ['wedding', { name: '정밀 택일', href: '#wedding' }],
  ['reunion', { name: '재회운', href: '#directoryPreviewTitle' }],
  ['saving', { name: '소비 습관', href: '#directoryPreviewTitle' }],
]);

function readingBanner(reviews) {
  if (!reviews.length) return '';
  const items = reviews.map(({ topic, quote }) => {
    if (!bannerTopics.has(topic)) throw new Error('지원하지 않는 홈 배너 주제입니다.');
    const { name, href } = bannerTopics.get(topic);
    if (typeof quote !== 'string' || !quote.trim() || quote.trim().length > 80) {
      throw new Error('홈에 공개할 후기 문구는 1~80자로 작성해 주세요.');
    }
    const copy = '“' + escapeText(quote.trim()) + '”';
    const action = '<span class="directory-banner-action">자세히 보기</span>';
    return '<li class="directory-banner-item"><a class="directory-banner-card" href="' + href +
      '" data-banner-topic="' + topic + '"><span class="directory-banner-topic">' + name + '</span>' +
      '<span class="directory-banner-copy">' + copy + '</span>' + action + '</a></li>';
  });
  const fixed = reviews.length <= 2 ? ' data-banner-fixed' : '';
  return '<aside class="directory-banner" aria-labelledby="directoryBannerTitle">' +
    '<p id="directoryBannerTitle">이용자 후기</p>' +
    '<ul class="directory-banner-rail"' + fixed + '>' + items.join('') + '</ul></aside>';
}

function evidence(items) {
  return '<details class="public-reading-evidence"><summary>풀이에 사용한 계산 근거</summary><ul>' +
    items.map(item => '<li><strong>' + escapeText(item.label) + '</strong> · ' + escapeText(item.value) + '</li>').join('') +
    '</ul></details>';
}

function sampleFigure(sample) {
  return '<figure><figcaption>' + escapeText(sample.advisor) + '의 답변</figcaption><blockquote>' +
    sample.excerpt.map(paragraph => '<p>' + escapeText(paragraph) + '</p>').join('') +
    '</blockquote><small class="public-reading-source">가상 사주 · ' + profile + ' · 실제 답변 일부</small>' +
    evidence(sample.evidence) + '</figure>';
}

function fullSample(sample, open) {
  const body = sample.answer.split('\n\n').map(block => {
    const heading = block.match(/^\*\*(.+?)\*\*\n/);
    if (!heading) return '<p>' + escapeText(block).replaceAll('\n','<br>') + '</p>';
    return '<h3 class="ai-chat-heading">' + escapeText(heading[1]) + '</h3><p>' +
      escapeText(block.slice(heading[0].length)).replaceAll('\n','<br>') + '</p>';
  }).join('');
  return '<details class="ui-demo ui-real-demo"' + (open ? ' open' : '') + '><summary><span class="ui-real-topic">' +
    escapeText(sample.advisor) + ' 상담</span><span class="ui-real-title">' +
    escapeText(sample.question) + '</span></summary><div class="ui-real-respondent"><img src="' +
    escapeText(sample.portrait) + '" width="32" height="32" alt=""><b>' + escapeText(sample.advisor) +
    '</b><span>실제 택일소 답변</span></div><div class="ui-real-lead"><p>' +
    escapeText(sample.excerpt[0]) + '</p><small>답변 일부</small></div>' +
    '<details class="ui-real-full"><summary><span class="when-closed">전체 답변 읽기</span><span class="when-open">답변 접기</span></summary>' +
    '<div class="ui-real-answer">' + body + '</div></details>' + evidence(sample.evidence) + '</details>';
}

function renderHome() {
  const read = name => fs.readFileSync(path.join(source, name), 'utf8').replace(/\r\n/g, '\n');
  const samples = content('home-consultation-previews.json').examples;
  const featured = content('consultation-examples.json').examples;
  const reviews = JSON.parse(read('approved-reading-reviews.json'));
  return read('page.template').replace(/^<!-- include ([\w.-]+) -->$/gm, (_, name) =>
    read(name).replace(/\n$/, ''))
    .replace('<!-- directory-reading-banner -->', () => readingBanner(reviews))
    .replace('<!-- annual-public-example -->', () => escapeText(JSON.stringify(content('newyear-example-1990.json'))))
    .replace('<!-- annual-related-reports -->', annualRelatedReports)
    .replace(/<!-- reading-sample ([\w-]+) -->/g, (_, topic) =>
      sampleFigure(samples.find(sample => sample.topic === topic)))
    .replace('<!-- story-reading-templates -->', samples.filter(sample => !['career','reunion','saving'].includes(sample.topic))
      .map(sample => '<template id="story-reading-' + sample.topic + '" data-question="' + escapeText(sample.question) + '">' +
        sampleFigure(sample) + '</template>').join('\n'))
    .replace('<!-- full-reading-examples -->', featured.map((sample, index) => fullSample(sample, index === 0)).join('\n'));
}

if (require.main === module) fs.writeFileSync(path.join(__dirname, 'index.html'), renderHome());
module.exports = renderHome;
