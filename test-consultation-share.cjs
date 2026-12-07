const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const renderHome = require('./render-home.cjs');
const {pages, renderSharePage} = require('./render-consultation-share.cjs');
const origin = 'https://taekilso.com';
const home = renderHome();
const property = (html, key) => [...html.matchAll(new RegExp('<meta property="' + key + '" content="([^"]*)">', 'g'))].map(m => m[1]);

test('each public consultation gets one complete set of static sharing metadata', () => {
  const titles = new Set();
  assert.equal(Object.keys(pages).length, 24);
  for (const [topic, page] of Object.entries(pages)) {
    assert.match(topic, /^[a-z]+(?:-[a-z]+)*$/);
    const html = renderSharePage(home, topic);
    const head = html.slice(0, html.indexOf('</head>'));
    const url = origin + '/consultation/' + topic + '/';
    assert.deepEqual(property(head, 'og:title'), [page.title]);
    assert.deepEqual(property(head, 'og:description'), [page.description]);
    assert.deepEqual(property(head, 'og:url'), [url]);
    assert.deepEqual(property(head, 'og:image'), [origin + '/' + page.image]);
    assert.deepEqual(property(head, 'og:image:width'), [String(page.width)]);
    assert.deepEqual(property(head, 'og:image:height'), [String(page.height)]);
    assert.ok(head.includes('<link rel="canonical" href="' + url + '">'));
    assert.ok(head.includes('<base href="/">'));
    const bytes = fs.readFileSync(page.image);
    assert.equal(bytes.readUInt16BE(), 0xffd8, page.image + ' is a share-ready JPEG');
    assert.ok(page.width >= 300 && page.height >= 300);
    const route = topic === 'yeonwoo' ? 'home' : ['wedding','newyear'].includes(topic) ? topic : 'topic-' + topic;
    assert.ok(html.includes('data-share-route="' + route + '"') && html.includes('id="view-' + route + '"'));
    titles.add(page.title);
  }
  assert.equal(titles.size, Object.keys(pages).length);
  assert.equal(property(home,'og:title').length,1);
  assert.equal(property(home,'og:url').length,1);
  assert.ok(home.includes('href="#topic-reunion"'));
  assert.ok(renderSharePage(home,'yeonwoo').includes('data-share-path="/consultation/yeonwoo/" data-share-route="home"'));
});

test('a saved share address restores its story and explicit legacy hashes still work', () => {
  const nav = fs.readFileSync('src/home/navigation.js', 'utf8');
  const start = nav.indexOf('function safeRoute');
  const end = nav.indexOf('// Direct links may need',start);
  const source = nav.slice(start,end);
  const dataset = {sharePath:'/consultation/reunion/',shareRoute:'topic-reunion'};
  const document = {documentElement:{dataset}, getElementById:id=>['view-home','view-topic-reunion','view-history'].includes(id)};
  for (const [path, expected] of [
    ['/consultation/reunion/','topic-reunion'],
    ['/consultation/reunion','topic-reunion'],
    ['/consultation/reunion/#history','history'],
    ['/#topic-reunion','topic-reunion'],
    ['/#newyear-example','newyear-example'],
    ['/#newyear-personal','newyear-personal'],
    ['/#wealth','topic-wealth'],
    ['/#compatibility','relationship-report'],
    ['/','home']
  ]) {
    const context = {document, location:new URL(path,origin)};
    vm.runInNewContext(source,context);
    assert.equal(context.routeAtLocation(),expected,path);
  }
});

test('a new-year keyword ad opens the annual report and keeps explicit destinations and attribution', () => {
  const layout = fs.readFileSync('home-layout.js','utf8');
  const nav = fs.readFileSync('src/home/navigation.js','utf8');
  const router = nav.slice(nav.indexOf('function safeRoute'),nav.indexOf('// Direct links may need'));
  const ad = '/?utm_source=naver&utm_medium=cpc&utm_term=2027%20신년운세';
  for (const [path,expected] of [
    [ad,'newyear'], [ad+'#home','home'], [ad+'#profile','profile'],
    [ad+'&landing=yeonwoo','home'], [ad+'&seo_landing=career','home'],
    [ad+'&code=oauth','home'], [ad+'&premium=1','home'],
    ['/?n_media=1&n_ad=example&n_keyword=신년운세','newyear'], ['/?landing=newyear','newyear'],
    ['/?utm_source=naver&utm_medium=cpc&utm_term=무료사주','home'],
    ['/?n_media=1&n_ad=example&n_query=신년운세','home'],
    ['/consultation/reunion/'+ad.slice(1),'topic-reunion']
  ]) {
    const location = new URL(path,origin);
    const original = location.href;
    const dataset = path.startsWith('/consultation') ? {sharePath:'/consultation/reunion/',shareRoute:'topic-reunion'} : {};
    const document = {documentElement:{dataset},addEventListener(){},getElementById:id=>['view-newyear','view-home','view-profile','view-topic-reunion'].includes(id)};
    const context = {URLSearchParams,document,location};
    vm.runInNewContext(layout,context);
    vm.runInNewContext(router,context);
    assert.equal(context.routeAtLocation(),expected,path);
    assert.equal(location.href,original);
  }
});

test('the annual landing delivers the public reading with its price before checkout', () => {
  const html = renderSharePage(home,'newyear');
  const cover = html.match(/<header class="newyear-heading">([\s\S]*?)<\/header>/)[1];
  assert.match(cover,/6,900원/);
  assert.doesNotMatch(cover,/data-year-purchase-entry/);
  const sample = html.match(/<template id="annualPublicExample">([^<]*)<\/template>/)[1];
  const decoded = sample.replace(/&(quot|amp|lt|gt|#39);/g,(_,key)=>({quot:'"',amp:'&',lt:'<',gt:'>','#39':"'"}[key]));
  assert.deepEqual(JSON.parse(decoded),require('./content/newyear-example-1990.json'));
});

test('the public annual edition offers three different months from the same example', () => {
  const {pillars, report} = require('./content/newyear-example-1990.json');
  assert.equal(pillars.day, '丙寅');
  assert.ok(!pillars.hour);
  assert.equal(report.areas.length, 4);
  assert.equal(new Set(report.areas.map(area => area.title)).size, 4);
  const excerpts = [report.featured, ...report.seasons].sort((a, b) => a.month - b.month);
  assert.deepEqual(excerpts.map(excerpt => excerpt.month), [3, 7, 11]);
  for (const excerpt of excerpts) {
    assert.ok(excerpt.reading && excerpt.action && (excerpt.basis || excerpt.calculationNote));
    assert.ok(report.months.some(item => item.month === excerpt.month));
  }
  assert.equal(new Set(excerpts.map(excerpt => excerpt.reading)).size, 3);
  const comparison = report.seasonComparison;
  assert.deepEqual(comparison.rows.map(row => row.month), excerpts.map(excerpt => excerpt.month));
  comparison.rows.forEach((row, index) => {
    const source = excerpts[index].basis || excerpts[index].calculationNote;
    assert.ok(source.includes(row.month + '월 ' + row.day + '일'));
    assert.ok(source.includes(row.term));
    assert.ok(row.before && row.after && row.before !== row.after);
  });
});

test('the annual reader offers four separate report destinations after the annual account section', () => {
  const annual = home.slice(home.indexOf('<section id="view-newyear"'), home.indexOf('<section id="view-plans"'));
  const related = annual.match(/<nav class="annual-related-reports"[\s\S]*?<\/nav>/)[0];
  assert.ok(annual.indexOf(related) > annual.indexOf('data-year-content'));
  const links = [...related.matchAll(/href="\/consultation\/([a-z]+)\/"/g)].map(match => match[1]);
  assert.deepEqual(links, ['wealth','career','love','reunion']);
  for (const topic of links) {
    assert.ok(related.includes(pages[topic].image));
    assert.ok(renderSharePage(home,topic).includes('data-share-route="topic-' + topic + '"'));
  }
});
