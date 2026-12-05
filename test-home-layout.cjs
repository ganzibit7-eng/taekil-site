const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { createHash } = require('node:crypto');
const path = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

const entry = readFileSync(__dirname + '/home-layout.js', 'utf8');
const layoutAt = path => {
  const location = new URL(path, 'https://taekilso.com/');
  const originalUrl = location.href;
  const dataset = {};
  runInNewContext(entry, { URLSearchParams, location, document: { documentElement: { dataset }, addEventListener() {} } });
  assert.equal(location.href, originalUrl);
  return dataset.homeLayout;
};

test('organic traffic and ordinary campaign visits open the service directory', () => {
  for (const path of ['/', '/#newyear', '/?utm_source=naver', '/?utm_source=naver&utm_medium=organic', '/?utm_source=instagram&utm_medium=cpc']) {
    assert.equal(layoutAt(path), 'directory', path);
  }
});

test('the explicit ad URL, legacy Naver ad links and guide links open the original consultation landing', () => {
  for (const path of [
    '/?landing=yeonwoo',
    '/?landing=yeonwoo&utm_source=naver&utm_campaign=brand#newyear',
    '/?n_media=27758&n_ad=nad-123&n_query=%EC%82%AC%EC%A3%BC',
    '/?utm_source=NAVER&utm_medium=CPC',
    '/?nclid=naver-click',
    '/?seo_landing=career-fortune#ai-chat',
    '/?seo_landing=career-fortune#newyear',
    '/#ai-chat'
  ]) {
    assert.equal(layoutAt(path), 'consultation', path);
  }
});

test('the drawer contains the former home shortcuts and the horizontal bar is absent', () => {
  const html=readFileSync(path.join(__dirname,'index.html'),'utf8');
  const drawer=readFileSync(path.join(__dirname,'site-menu.js'),'utf8');
  assert.doesNotMatch(html,/class="directory-sections"|data-directory-jump=/);
  const destinations=[...drawer.matchAll(/href="\/#(directory\w+Title)" data-menu-home-section/g)].map(([,id])=>id);
  assert.deepEqual(destinations,['directoryTopicsTitle','directoryChatTitle','directoryRelationshipsTitle',
    'directoryCareerTitle','directoryStudyTitle','directoryLifeTitle','directoryDatesTitle']);
  for(const id of destinations)assert.ok(html.includes('id="'+id+'" tabindex="-1"'));
  assert.match(drawer,/data-menu-basic-report>무료 사주 리포트/);
  assert.match(drawer,/data-menu-route="newyear">2027년 신년운세/);
  assert.match(drawer,/data-menu-route="topics">전체 주제/);
});

test('the FAQ has a dedicated home link and the ad landing still opens the shared answers inline', () => {
  const html = readFileSync(__dirname + '/index.html', 'utf8');
  const openingTag = html.match(/<details[^>]*\bid="homeFaqFold"[^>]*>/)?.[0];
  assert.ok(openingTag);
  assert.doesNotMatch(openingTag, /\bopen\b/);
  assert.match(html, /<a href="#faq">자주 묻는 질문<\/a>/);
  const faqPage = html.match(/<section id="view-faq"[\s\S]+?<\/section>/)?.[0];
  assert.ok(faqPage);
  assert.equal([...faqPage.matchAll(/class="faq-item"/g)].length,8);
  for (const path of ['/', '/?landing=yeonwoo']) {
    const copied = [];
    const inlineList = {replaceChildren(...items) { copied.push(...items); }, querySelectorAll() { return []; }};
    const faq = {open:false,querySelector() {return inlineList;}};
    const canonical = {children:[{cloneNode() {return 'answer';}}]};
    const document = {
      documentElement: {dataset:{}},
      addEventListener(type, handle) { assert.equal(type, 'DOMContentLoaded'); handle(); },
      querySelectorAll() { return []; },
      getElementById(id) { return id === 'homeFaqFold' ? faq : canonical; }
    };
    runInNewContext(entry, {URLSearchParams, location:new URL(path, 'https://taekilso.com'), document});
    assert.equal(faq.open, path.includes('landing=yeonwoo'));
    assert.equal(copied.length,faq.open ? 1 : 0);
  }
});

test('the directory links straight to the annual report while the Yeonwoo landing still offers it', () => {
  const html = readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const directoryStart = html.indexOf('id="homeDirectory"');
  const adStart = html.indexOf('<div class="block home-first-block"', directoryStart);
  const directory = html.slice(directoryStart, adStart);
  const hero = directory.slice(0, directory.indexOf('</section>'));
  assert.match(hero, /id="directoryHeroTitle"/);
  assert.doesNotMatch(hero, /data-browse-advisors/);
  assert.equal((hero.match(/<button\b/g)||[]).length,1);
  assert.match(hero,/data-home-film-control/);
  assert.match(directory, /class="directory-feature" data-open-basic-report/);
  assert.doesNotMatch(hero, /연우의 AI 사주 상담|연애와 일, 돈과 관계|연우와 상담 시작하기|처음 가입하면 질문 3개 무료/);
  const season = directory.match(/<section class="directory-section directory-feature-with-preview" aria-labelledby="directoryNewyearTitle">([\s\S]+?)<\/section>/)?.[1];
  assert.match(season, /2027년 신년운세/);
  assert.match(season, /class="directory-feature directory-feature-year" href="#newyear"/);
  assert.match(season, /href="\/#newyear-example" data-newyear-preview/);
  assert.match(html.slice(adStart), /<button class="btn newyear-home-entry" data-open-newyear>2027 신년운세 알아보기<\/button>/);
});

test('the public career preview identifies the same specialist as its action', () => {
  const html = readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const preview = html.match(/<section class="directory-section directory-preview"[\s\S]+?<\/section>/)?.[0];
  assert.ok(preview);
  assert.match(preview, /<figcaption>무진의 답변<\/figcaption>/);
  assert.match(preview, /무진의 직업·이직 리포트 보기/);
  assert.match(preview, /이준의 재회운 리포트 보기/);
  assert.match(preview, /다온에게 소비 습관 상담하기/);
  assert.match(preview, /data-consultation-example="career"/);
  assert.equal([...html.matchAll(/data-consultation-topic="career"/g)].length, 1);
  assert.match(preview, /href="\/\?landing=yeonwoo#uiDemoTitle"/);
  assert.match(html, /id="uiDemoTitle"/);
});

test('the home shows a review banner only when approved reviews exist', () => {
  const html = readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const reviews = JSON.parse(readFileSync(path.join(__dirname, 'src/home/approved-reading-reviews.json'), 'utf8'));
  const banner = html.match(/<aside class="directory-banner"[\s\S]+?<\/aside>/)?.[0];
  assert.doesNotMatch(html, /class="directory-chat-start"/);
  if (!reviews.length) {
    assert.equal(banner, undefined);
    return;
  }
  assert.ok(banner);
  assert.match(html, /<\/aside>\s*<header class="directory-chat-intro">/);
  assert.ok(banner.includes('id="directoryBannerTitle">이용자 후기'));
  assert.equal(banner.includes('data-banner-fixed'), reviews.length > 0 && reviews.length < 3);
  for (const topic of reviews.map(review => review.topic)) {
    const anchor = topic === 'wedding' ? 'wedding' : 'directoryPreviewTitle';
    assert.ok(banner.includes('href="#' + anchor + '" data-banner-topic="' + topic + '"'));
  }
});

test('the directory displays direct links to paid date and relationship tools before chat', () => {
  const html = readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const cards = [...html.matchAll(/<a class="directory-feature directory-paid-tool" href="([^"]+)"([^>]*)>([\s\S]+?)<\/a>/g)];
  assert.deepEqual(cards.map(card=>card[1]),['#tool','#relationship-report']);
  assert.match(cards[0][2], /data-open-date-comparison data-direct-date-comparison/);
  assert.match(cards[0][3], /<strong>정밀 택일<\/strong>/);
  assert.match(cards[1][3], /<strong>두 사람 관계 리포트<\/strong>/);
  assert.ok(cards.every(card=>card.index<html.indexOf('id="directoryChatTitle"')&&!card[3].includes('원</')));
});

test('home and story previews quote current recorded answers for all specialist topics', () => {
  const html = readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const { examples } = JSON.parse(readFileSync(path.join(__dirname, 'content/home-consultation-previews.json'), 'utf8'));
  assert.equal(examples.length,22);
  for (const {topic,advisor,excerpt:original} of examples) {
    const featured = ['career','reunion','saving'].includes(topic);
    const section = featured ? 'data-preview-panel="' + topic + '"[^>]*>' : '<template id="story-reading-' + topic + '"[^>]*>';
    const panel = html.match(new RegExp(section + '([\\s\\S]*?)</figure>'))?.[1];
    assert.ok(panel, topic);
    assert.ok(panel.includes('<figcaption>' + advisor + '의 답변</figcaption>'));
    const excerpt = panel.match(/<blockquote>([\s\S]+?)<\/blockquote>/)?.[1];
    assert.ok(excerpt);
    const paragraphs = [...excerpt.matchAll(/<p>(.+?)<\/p>/g)].map(match => match[1]);
    assert.ok(paragraphs.length >= 2);
    const decode = text => text.replaceAll('&amp;','&').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&quot;','"').replaceAll('&#39;',"'");
    assert.deepEqual(paragraphs.map(decode),original);
    assert.ok(panel.includes('풀이에 사용한 계산 근거'));
    if (featured) assert.match(html,new RegExp('data-consultation-example="' + topic + '"'));
    assert.equal([...html.matchAll(new RegExp('data-consultation-topic="' + topic + '"','g'))].length, 1);
  }
});

test('the displayed wedding example matches the existing couple scoring and calendar dates', () => {
  const html = readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const part=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
  const score=runInNewContext(
    part('const CHEONGAN =','renderTodayGanji();') +
    part('function scoreDate','const dowNames') +
    part('function buildTaekilCandidate','function getAiInlineTaekilTop') +
    part('function to100','/* ---------- RESULT CARDS') +
    `function getAiChatPrimaryOhaeng(){return ohaengOf(dayGanjiIndex(new Date(1990,0,1)))}
     function getAiChatPartnerOhaeng(){return ohaengOf(dayGanjiIndex(new Date(1992,3,18)))}
     // The deployed lunar calendar returns day 10 and day 11 for these two dates.
     function getLunarInfo(date){return {isSonEomneun:date.getDate()===15}}
     day=>{const row=buildAiInlineCandidate(new Date(2027,4,day),'결혼식');return [to100(row.score),row.ganji,row.ganjiHanja]}`);
  const example=html.match(/<article class="directory-date-example"[\s\S]+?<\/article>/)?.[0];
  assert.ok(example);
  assert.match(example, /data-video-src="assets\/sodam-date-comparison\.mp4"/);
  for (const day of [15,16]) {
    const [value,ganji,hanja]=score(day);
    assert.match(example,new RegExp('datetime="2027-05-'+day+'"[^<]*>[^<]*</time><strong>'+value+'점</strong></dt><dd>'+ganji+'\\('+hanja+'\\)'));
  }
});

test('character cards open introductory views before the existing consultation or date form', () => {
  const html = readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const storyCards = [...html.matchAll(/<a href="#topic-([a-z-]+)"[^>]*data-story-topic="([a-z-]+)"[^>]*>/g)];
  assert.equal(storyCards.length, 21);
  for (const [card, route, topic] of storyCards) {
    assert.equal(route, topic);
    assert.doesNotMatch(card, /data-home-consultation/);
    assert.ok(html.includes('id="view-topic-' + route + '" class="view consultation-story-view"'));
  }
  const weddingCard = html.match(/<a href="#wedding" class="directory-card"[^>]*>/)?.[0];
  assert.ok(weddingCard);
  assert.match(weddingCard, /data-story-topic="wedding"/);
  assert.match(weddingCard, /data-consultation-topic="wedding"/);
  assert.doesNotMatch(weddingCard, /data-home-consultation/);
  const wedding = html.slice(html.indexOf('id="view-wedding"'), html.indexOf('id="view-moving"'));
  assert.match(wedding, /id="weddingStoryIntro"/);
  assert.match(wedding, /data-wedding-preview-video/);
  assert.match(wedding, /data-open-date-comparison/);
});

test('consultation cards come before utility cards, and the dates hub retains all calculators', () => {
  const html = readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const section=id=>html.match(new RegExp('aria-labelledby="'+id+'">([\\s\\S]+?)</section>'))?.[1]||'';
  function cards(id) {
    return [...section(id).matchAll(/<(?:a|button)\b[^>]*class="directory-card(?: [^"]*)?"[^>]*>/g)]
      .map(([card])=>card.match(/data-story-topic="([^"]+)"/)?.[1]||card.match(/href="([^"]+)"/)?.[1]||'calculator');
  }
  assert.deepEqual(cards('directoryRelationshipsTitle'),['first-date','wedding','marriage','calculator']);
  assert.deepEqual([...section('directoryTopicsTitle').matchAll(/data-story-topic="([a-z-]+)"/g)].map(m=>m[1]),['love','wealth','reunion','career']);
  assert.deepEqual(cards('directoryDatesTitle'),['move-planning','opening-plan','contract-prep','#date-tools']);
  assert.deepEqual(cards('directoryStudyTitle'),['study-routine','exam-planning','major-choice','new-learning']);
  assert.deepEqual(cards('directoryLifeTitle'),['first-home','family-boundaries','work-rest','friendships']);
  const hub=section('dateToolHubTitle');
  assert.match(hub,/openFortuneModal\(\)/);
  for(const route of ['tool','wedding','moving','opening','contract'])assert.ok(hub.includes('href="#'+route+'"'),route);
});

test('report and chat sections identify the format once, with exceptions marked on tool cards', () => {
  const html = readFileSync(path.join(__dirname,'index.html'),'utf8');
  const start=html.indexOf('class="directory-section directory-report-mode"');
  const chat=html.indexOf('class="directory-section directory-chat-mode"',start);
  const examples=html.indexOf('class="directory-section directory-preview"',chat);
  assert.ok(start>=0&&chat>start&&examples>chat);
  const reports=html.slice(start,chat), chats=html.slice(chat,examples);
  assert.doesNotMatch(reports + chats, /\d[\d,]*원/);
  assert.match(reports, /id="directoryTopicsTitle"[^>]*>사주 리포트</);
  assert.match(chats, /id="directoryChatTitle"[^>]*>채팅 상담</);
  assert.equal([...reports.matchAll(/data-story-topic=/g)].length, 4);
  assert.equal([...chats.matchAll(/data-story-topic=/g)].length, 18);
  assert.equal([...chats.matchAll(/data-mode="tool">계산 도구</g)].length,2);
  assert.doesNotMatch(reports + chats, /data-mode="(?:report|chat)"/);
});

test('every additional story connects its distinct advisor and choice questions to the existing flow', () => {
  const stories=require('./consultation-additional-stories.js');
  const personas=require('./consultation-personas.js');
  const {normalizeTopic}=require('./consultation-draft-core.js');
  const unique=new Set();
  for(const [topic,story] of Object.entries(stories)){
    const advisor=personas.forTopic(topic);
    assert.equal(normalizeTopic(topic),topic);
    assert.equal(story.feature.media,advisor.id);
    assert.notEqual(advisor.id,'yeonwoo');
    assert.ok(!unique.has(advisor.id));
    unique.add(advisor.id);
    assert.equal(story.feature.chapters.length,3);
    assert.equal(story.feature.choices.length,3);
    assert.deepEqual(advisor.questions,story.feature.choices.map(choice=>choice.slice(0,2)));
    assert.ok(story.feature.choices.every(([,question])=>question.length<=200));
    assert.ok(readFileSync(path.join(__dirname,story.feature.chapterImage)).length>0);
  }
  assert.equal(unique.size,11);
});

test('the public home uses a separate image for every displayed hero, portrait and topic', () => {
  const html = readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const start = html.indexOf('id="homeDirectory"');
  const end = html.indexOf('<div class="block home-first-block"', start);
  const images = [...html.slice(start, end).matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)].map(([, src]) => src);
  assert.ok(images.length >= 19);
  assert.equal(new Set(images).size, images.length);
  const hashes = images.map(src => createHash('sha256').update(readFileSync(path.join(__dirname, src))).digest('hex'));
  assert.equal(new Set(hashes).size, images.length);
});
