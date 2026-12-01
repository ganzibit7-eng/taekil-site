const fs = require('node:fs');
const path = require('node:path');
const origin = 'https://taekilso.com';
const library = 'reading-library';
const groups = [
  {id:'basic', name:'사주표 읽기', image:'assets/yeonwoo-reading.jpg', articles:require('./content/search-basic.json'),
    earlier:[['lunar-birthday-guide','양력·음력·윤달, 내 생일 입력하기'],['five-elements-reading','오행표에서 0개는 어떤 뜻일까?']]},
  {id:'dates', name:'달력과 택일', image:'assets/moving-date-courtyard.webp', articles:require('./content/search-dates.json'),
    earlier:[['son-eomneun-nal-2027','2027년 손없는날 달력과 주말 이사 날짜']]},
  {id:'readings', name:'고민별 풀이', image:'assets/portrait-love.jpg', articles:require('./content/search-readings.json'), earlier:[]}
];
const articles = groups.flatMap(group => group.articles);
const bySlug = new Map(articles.map(article => [article.slug, article]));
const sharedImages = require('./content/consultation-share-pages.json');
const illustrations = {
  '2027-ipchun-saju':'assets/newyear-hanok-dawn.webp',
  'shop-opening-first-day':'assets/share-opening-plan.jpg',
  'wedding-two-dates':'assets/topic-wedding-date-illustrated.jpg',
  'natal-vs-year-chart':'assets/moonlit-almanac.webp'
};
const contextual = {
  'blog':[library], 'saju-guide':[library], 'free-saju':['day-pillar-reading','birth-hour-boundary'],
  'lunar-birthday-guide':['birth-hour-boundary'], 'five-elements-reading':['day-pillar-reading','ten-gods-reading'],
  'birth-time-unknown-saju':['birth-hour-boundary'], 'daewoon-guide':['natal-vs-year-chart'], 'sewoon-guide':['natal-vs-year-chart','2027-ipchun-saju'],
  '2027-fortune':['2027-ipchun-saju'], '2027-monthly-fortune':['2027-ipchun-saju','natal-vs-year-chart'],
  'moving-date':['moving-contract-handover'], 'contract-date':['moving-contract-handover'], 'son-eomneun-nal-2027':['moving-contract-handover'],
  'wedding-date':['wedding-two-dates'], '2027-wedding-date':['wedding-two-dates'], 'opening-date':['shop-opening-first-day'],
  '2027-opening-date':['shop-opening-first-day'], 'wealth':['income-vs-saving-month'], '2027-money-fortune':['income-vs-saving-month'],
  'love-fortune':['dating-first-meeting-month'], '2027-love-fortune':['dating-first-meeting-month'], 'reunion-fortune':['reunion-contact-question'],
  'blog/jaehoe-timing':['reunion-contact-question'], 'job-change-fortune':['promotion-or-job-change'], '2027-career-fortune':['promotion-or-job-change']
};
const name = '사주·택일 읽는 법';
const slugPath = slug => '/' + slug + '/';
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link = (href,label) => {
  const url = new URL(href, origin);
  if (url.protocol !== 'https:' || (!href.startsWith('#') && !href.startsWith('/') && !href.startsWith('https://'))) throw Error('Unexpected guide URL '+href);
  return '<a href="'+escape(href)+'">'+escape(label)+'</a>';
};
const business = fs.readFileSync(path.join(__dirname,'lunar-birthday-guide/index.html'),'utf8').match(/<!-- BUSINESS_INFO_START -->[\s\S]+?<!-- BUSINESS_INFO_END -->/)[0];
function page({slug, title, description, body, image, kind}) {
  const url = origin + slugPath(slug);
  const schema = {'@context':'https://schema.org','@type':kind,name:title,description,url,inLanguage:'ko',image:origin+'/'+image};
  if (kind==='Article') Object.assign(schema,{headline:title,author:{'@type':'Organization', name:'택일소',url:origin+'/'}});
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)} | 택일소</title><meta name="description" content="${escape(description)}">
<link rel="canonical" href="${url}"><meta property="og:type" content="${kind==='Article'?'article':'website'}"><meta property="og:locale" content="ko_KR">
<meta property="og:site_name" content="택일소"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}">
<meta property="og:url" content="${url}"><meta property="og:image" content="${origin}/${image}">
<link rel="icon" href="/favicon.png"><link rel="stylesheet" href="/reading-guides.css"><link rel="stylesheet" href="/reading-library.css"><link rel="stylesheet" href="/business-info.css?v=home-only-1">
<link rel="alternate" type="application/rss+xml" title="택일소 사주·택일 읽는 법" href="/reading-guides.xml">
<script type="application/ld+json">${JSON.stringify(schema).replace(/</g,'\\u003c')}</script></head>
<body><header class="masthead">${link('/','택일소')}</header><main class="guide">
<nav class="crumbs" aria-label="현재 위치">${link('/','홈')} ／ ${kind==='Article'?link(slugPath(library),name):name}</nav>
${body}</main>${business}</body></html>`;
}
function tableMarkup({headers,rows}) {
  const header = headers.map(h=>'<th scope="col">'+escape(h)+'</th>').join('');
  const body = rows.map(row=>'<tr>'+row.map((text,index)=>index===0?'<th scope="row">'+escape(text)+'</th>':'<td>'+escape(text)+'</td>').join('')+'</tr>').join('');
  return '<table><thead><tr>'+header+'</tr></thead><tbody>'+body+'</tbody></table>';
}
function renderArticle(entry,group) {
  const sections = entry.sections.map(s=>'<section><h2>'+escape(s.heading)+'</h2>'+s.paragraphs.map(p=>'<p>'+escape(p)+'</p>').join('')+(s.table?tableMarkup(s.table):'')+'</section>').join('\n');
  const image = illustrations[entry.slug] || sharedImages[entry.action.href.split('/')[2]]?.image || group.image;
  const body = '<article><header><h1>'+escape(entry.heading)+'</h1><p>'+escape(entry.intro)+'</p></header>'+sections+
    '<p class="guide-action">'+link(entry.action.href,entry.action.label).replace('<a ','<a class="action" ')+'</p></article>'+
    '<nav class="related" aria-label="이어서 읽기"><h2>이어서 읽기</h2>'+entry.related.map(item=>link(item.href,item.label)).join('')+link('/reading-library/#'+group.id,group.name+' 전체 보기')+'</nav>';
  return page({...entry,body,image,kind:'Article'});
}
function renderIndex() {
  const menu=groups.map(g=>link('#'+g.id,g.name)).join('');
  const sections=groups.map(g=>'<section id="'+g.id+'" class="library-group"><h2>'+g.name+'</h2><ul>'+
    [...g.articles.map(a=>[a.slug,a.heading]),...g.earlier].map(([slug,label])=>'<li>'+link(slugPath(slug),label)+'</li>').join('')+'</ul></section>').join('');
  const description='내 일주와 태어난 시간을 읽는 법부터 연애·재물·이직 풀이와 이사·예식 날짜 비교까지, 궁금한 질문을 골라보세요.';
  const body='<article><header class="library-cover"><div><h1>'+name+'</h1><p>'+description+'</p></div><img src="/assets/almanac-lantern.webp" alt="" width="960" height="720"></header><nav class="library-jumps" aria-label="주제 선택">'+menu+'</nav>'+sections+'</article><nav class="related" aria-label="기존 글">'+link('/blog/','택일소 블로그 전체 보기')+'</nav>';
  return page({slug:library,title:name,description,body,image:'assets/almanac-lantern.webp',kind:'CollectionPage'});
}
function withRelated(html,slug) {
  if (!Object.hasOwn(contextual,slug)) return html;
  const items=contextual[slug].map(key=>link(slugPath(key),key===library?name:bySlug.get(key).heading));
  if (!html.includes('</main>')) throw Error('Missing guide link container '+slug);
  return html.replace('</main>', '<nav class="links related library-next" aria-label="이 주제 더 읽기"><strong>이 주제 더 읽기</strong>'+items.map(item=>'<p>'+item+'</p>').join('')+'</nav></main>');
}
function feed() {
  const items=articles.map(a=>{const url=origin+slugPath(a.slug);return '<item><title>'+escape(a.heading)+'</title><description>'+escape(a.description)+'</description><link>'+url+'</link><guid>'+url+'</guid></item>';});
  return '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>택일소 사주·택일 읽는 법</title><link>'+origin+slugPath(library)+'</link><description>새로 발행한 사주와 택일 가이드</description><language>ko</language>'+items.join('\n')+'</channel></rss>';
}
module.exports={groups,articles,library,contextual,renderArticle,renderIndex,withRelated,feed};
