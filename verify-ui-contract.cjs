const fs=require('node:fs'),cp=require('node:child_process'),assert=require('node:assert/strict');
const baselineRef='d7bd53ed709f19d5ffb633b622dcae97158de697';
const baseline=cp.execFileSync('git',['show',baselineRef+':index.html'],{encoding:'utf8'}).replace(/\r\n/g,'\n');
const current=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const scripts=html=>[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].map(m=>[m[1],m[2]]);
for (const file of ['paid-brief.js','report-coupons.js','report-coupon-use.js','report-journey.js','report-purchase-folios.js','report-review.js']) {
  const mounts = scripts(current).filter(([attrs]) => attrs.includes('src="' + file + '?'));
  assert.equal(mounts.length,1,'Mount the report module exactly once: ' + file);
  new Function(fs.readFileSync(file,'utf8'));
}
// Verify the approved membership module, then compare the rest of the page to the existing contract.
const historyNoteHook = '  window.TaekilExperience?.attachHistoryNotes?.(host,list);\n';
assert(current.includes(historyNoteHook));
const firstReading='<script src="first-reading.js?v=pine-2"></script>';
assert.equal(current.split(firstReading).length,2);
new Function(fs.readFileSync('first-reading.js','utf8'));
const comparable = require('./admin-membership-ui-contract.cjs')(current.replace(historyNoteHook,'').replace(firstReading,''));
// The active payment SDK was replaced in place by local privacy controls.
const paySdk='https://lite.payapp.kr/public/api/v2/payapp-lite.js';
assert(!scripts(current).some(([attrs])=>attrs.includes(paySdk)));
assert(fs.readFileSync('checkout-availability.js','utf8').includes(paySdk));
const monthlyScript='<script src="topic-monthly-reading.js?v=4"></script>';
assert.equal(current.split(monthlyScript).length,2);
assert(current.indexOf(monthlyScript)<current.indexOf('<script src="seohwa-report.js?'));
new Function(fs.readFileSync('topic-monthly-reading.js','utf8'));
const originalScripts=scripts(comparable.replace('<script src="privacy-controls.js?v=modal-host-1"></script>','<script src="'+paySdk+'"></script>')).filter(([attrs])=>attrs!==' id="startup-recovery"'&&!['paid-brief.js','/daily-reading.js','report-art.js','report-journey.js','report-purchase-folios.js','annual-reading-layout.js','report-pages-preview.js','report-write-estimate.js','report-preview-stories.js','metrics-preference.js','consultation-experience-core.js','consultation-experience.js','checkout-availability.js','campaign-attribution-core.js','campaign-attribution.js','account-session-core.js','account-session.js','/account-age.js','/inquiry-queue.js','site-menu.js','yeonwoo-video.js','newyear-example.js','admin-payment-baseline.js','premium-motion.js','admin-analytics-core.js','admin-shortcuts.js','admin-stat-reads.js','admin-analytics.js','consultation-personas.js','consultation-draft-core.js','/eunwol/reading.js','consultation-stage.js','consultation-history-filters.js','navigation-stability.js','/home-layout.js','newyear-consultation.js','report-pillar-guide.js','free-report-handoff-core.js','free-report-handoff.js','preview-funnel.js','date-comparison.js','date-entry.js','date-report.js','opening-report.js','report-decision-core.js','account-report-client.js','relationship-report.js','birth-time-range.js','seohwa-reading-core.js','wealth-interactions.js','featured-report-core.js','seohwa-report.js','relationship-report-periods.js','topic-monthly-reading.js','topic-report-content.js','topic-report-choices.js','consultation-stories.js','consultation-additional-stories.js','navigation-refinement.js','profile-picker-controls.js','consultation-quality.js','support-channels.js','report-coupons.js','report-coupon-use.js','report-review.js'].some(src=>new RegExp('src="'+src.replaceAll('.', '\\.')+'(?:\\?[^"]*)?"').test(attrs)));
const accountChanges=JSON.parse(fs.readFileSync('account-ui-contract-changes.json','utf8'));
const normalizeAccounts=source=>accountChanges.slice().reverse().reduce((text,change)=>text.split(change.after).join(change.before),source);
const consultationChanges=JSON.parse(fs.readFileSync('consultation-ui-contract-changes.json','utf8'));
const normalizeConsultation=source=>consultationChanges.reduce((text,[after,before])=>text.split(after).join(before),source);
const normalizePaymentReturn=require('./payment-return-ui-contract.cjs');
const stripCheckout=source=>source.replace(/^ +\/\* CHECKOUT_START \*\/[\s\S]*?^ +\/\* CHECKOUT_END \*\/\n/gm,'');
const normalizeStandalone=require('./standalone-checkout-ui-contract.cjs');
const normalizeInsightPreview=source=>source
.replace(/^ +\/\* LUNAR_INPUT_START \*\/[\s\S]*?^ +\/\* LUNAR_INPUT_END \*\/\n/gm,'')
.replace('let maxDay = (!isLunar && y && m)', 'const maxDay = (!isLunar && y && m)')
  .replace(/^ +\/\* INSIGHT_PREVIEW_START \*\/[\s\S]*?^ +\/\* INSIGHT_PREVIEW_END \*\/\n/gm,'')
  .replace('window.calculateSajuInsight=function({restore=false}={})','window.calculateSajuInsight=function()');
const normalizeReport=source=>normalizeAccounts(normalizeConsultation(stripCheckout(normalizePaymentReturn(require('./inquiry-ui-contract.cjs')(source.replace(/^ +\/\* (?:SEOHWA_SCOPE|BIRTH_TIME)_START \*\/[\s\S]*?^ +\/\* (?:SEOHWA_SCOPE|BIRTH_TIME)_END \*\/\n/gm,'').replaceAll("window.TaekilBirthTime?.range(p.hourValue)?.label || (p.hourValue==='unknown'?'시간 모름':String(p.hourValue).padStart(2,'0')+'시')","p.hourValue==='unknown'?'시간 모름':String(p.hourValue).padStart(2,'0')+'시'"))))))
.replace(/\/\/ KASI civil dates[^\n]*\nconst koreanMonthStarts2027 = \[[\s\S]*?\]\.map\([^\n]+\n/, '')
.replace(/(function getLunarInfo\(date\) \{\n  try \{\n)    if \(date.getFullYear\(\) === 2027\) \{[^}]+\};\n    \}\n/, '$1')
.replace(/^[ ]*\/\* STARTUP_READY \*\/[\s\S]*?\/\* END_STARTUP_READY \*\/\n/gm,'')
.replaceAll('https://taekilso-api-jhqz3vlila-du.a.run.app','https://taekilso-backend-lemon.vercel.app') // Approved host migration only; API paths and handler logic remain invariant.
.replace('// 서버의 ADMIN_DELETE_PASSWORD Secret과 서버에서만 비교합니다.','// Vercel의 ADMIN_DELETE_PASSWORD Secret과 서버에서만 비교합니다.')
.replace(/^ +<!-- CHECKOUT_START -->[\s\S]*?^ +<!-- CHECKOUT_END -->\n/gm,'')
.replaceAll(' data-checkout-action','')
.replace('authDomain: "auth.taekilso.com"','authDomain: "taekilso.firebaseapp.com"')
.replaceAll('하루 10개','하루 15개') // Explicitly authorized daily premium policy change; retain all other script invariants.
.replace('const limit = extra && Number.isFinite(Number(extra.premiumDailyLimit)) ? Number(extra.premiumDailyLimit) : 10;', 'const limit = extra && Number.isFinite(Number(extra.premiumDailyLimit)) ? Number(extra.premiumDailyLimit) : 15;')
.replace(/\/\* VISITOR_POLICY_START \*\/[\s\S]*?\/\* VISITOR_POLICY_END \*\/\n/,'')
.replace(/  \/\* VISITOR_GUARD_START \*\/[\s\S]*?  \/\* VISITOR_GUARD_END \*\//,'  if (isAdmin()) return;')
.replace(/  \/\* TRAFFIC_GUARD_START \*\/[\s\S]*?  \/\* TRAFFIC_GUARD_END \*\//,'  if(!db || isAdmin()) return;')
.replace(/  \/\* SEO_ADMIN_GUARD_START \*\/[\s\S]*?  \/\* SEO_ADMIN_GUARD_END \*\/\n/,'')
.replace(/        \/\* QUALITY_PAYLOAD_START \*\/[\s\S]*?        \/\* QUALITY_PAYLOAD_END \*\/\n/,'')
.replace(/    \/\* QUALITY_RESPONSE_START \*\/[\s\S]*?    \/\* QUALITY_RESPONSE_END \*\/\n/,'')
.replace(/  \/\* REPORT_MANUAL_OPTION_START \*\/[\s\S]*?  \/\* REPORT_MANUAL_OPTION_END \*\/\n/,'')
.replace(/      \/\* REPORT_SIGNUP_EVENT_START \*\/[\s\S]*?      \/\* REPORT_SIGNUP_EVENT_END \*\/\n/,'')
.replace(/    \/\* REPORT_QUESTION_EVENT_START \*\/[\s\S]*?    \/\* REPORT_QUESTION_EVENT_END \*\/\n/,'')
.replace(/    \/\* REPORT_RESULT_EVENT_START \*\/[\s\S]*?    \/\* REPORT_RESULT_EVENT_END \*\/\n/,'')
.replace('function startAiChat(reportOptions)', 'function startAiChat()')
.replace('if (!reportManual && getPendingPaidAiQuestion())','if (getPendingPaidAiQuestion())')
.replace("const storedTodayQuestion = reportManual ? '' : takeTodayFortunePendingQuestion();",'const storedTodayQuestion = takeTodayFortunePendingQuestion();')
.replace("const pendingQuestion = reportManual ? '' : (window.__pendingCategoryQuestion || storedTodayQuestion);",'const pendingQuestion = window.__pendingCategoryQuestion || storedTodayQuestion;');
const normalizeSeasonal=source=>normalizeReport(source).replace(/        \/\* NEWYEAR_SCOPE_START \*\/[\s\S]*?        \/\* NEWYEAR_SCOPE_END \*\/\n/,'').replace(/      \/\* NEWYEAR_RESPONSE_START \*\/[\s\S]*?      \/\* NEWYEAR_RESPONSE_END \*\/\n/,'').replace("goodname: '2027 신년운세 · 30일 이용권'","goodname: '택일소 프리미엄 30일 이용권'");
function historicalAttributes(attrs) {
  if (!attrs.includes(' integrity=')) return attrs;
  assert.match(attrs, /^ src="https:\/\/[^"]+" integrity="sha384-[\w+/]{64}" crossorigin="anonymous"$/);
  const src = attrs.split(' integrity=')[0];
  return src.includes('t1.kakaocdn.net') ? src + ' crossorigin="anonymous"' : src;
}
// Exact approved changes to pricing and premium quota displays.
const pricingChanges=JSON.parse(fs.readFileSync('pricing-ui-contract-changes.json','utf8'));
const reportLibraryChanges=JSON.parse(fs.readFileSync('report-library-ui-contract-changes.json','utf8'));
const adminDetailChanges=JSON.parse(fs.readFileSync('admin-detail-ui-contract-changes.json','utf8'));
const dateConsultationChanges=JSON.parse(fs.readFileSync('date-consultation-ui-contract-changes.json','utf8'));
const normalizedScripts=originalScripts.map(([a,b])=>[historicalAttributes(a),normalizeSeasonal(normalizeStandalone(normalizeInsightPreview(b.replace("    <div class=\"checkout-connection\"><span role=\"status\">구매 가능 여부를 확인하고 있어요.</span><span role=\"status\">구매 가능 여부를 확인하지 못했어요.</span><button type=\"button\" onclick=\"TaekilCheckout.retry()\">다시 확인</button></div>\n",''))))]);
for(const [after,before] of [...pricingChanges,...reportLibraryChanges,...adminDetailChanges,...dateConsultationChanges]){
 const entries=normalizedScripts.filter(([,body])=>body.includes(after));
 assert.equal(entries.length,1,'Expected one recorded UI change: '+after.slice(0,160));
 assert.equal(entries[0][1].split(after).length,2,'Approved change must match only once');
 entries[0][1]=entries[0][1].replace(after,()=>before);
}
// Printing uses the browser's native print dialog in all three entry points.
const retiredPrintScripts = new Set([
  ' src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"',
  ' src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"'
]);
const scopedObserver = "  const dateCards = document.getElementById('dateCards');\n  if (dateCards) mo.observe(dateCards, {childList:true});";
assert(current.includes(scopedObserver));
assert(!scripts(current).some(([attrs]) => /html2canvas|jspdf/i.test(attrs)));
const eunwolScript=' src="eunwol-access.js?v=journey-1"';
assert.equal(normalizedScripts.filter(([attrs])=>attrs===eunwolScript).length,1);
new Function(fs.readFileSync('eunwol-access.js','utf8'));
const salonScripts=[' src="/reading-salon-core.js?v=edition-price-1"',' src="/reading-compass.js?v=1"',' src="/reading-salon.js?v=reader-18a"'];
assert.deepEqual(normalizedScripts.slice(-salonScripts.length),salonScripts.map(attrs=>[attrs,'']));
for(const file of ['reading-salon-core.js','reading-compass.js','reading-salon.js'])new Function(fs.readFileSync(file,'utf8'));
const beforeObserverChange = normalizedScripts.slice(0,-salonScripts.length).filter(([attrs])=>attrs!==eunwolScript).map(([attrs, body]) => [attrs,
  body.replace(scopedObserver, '  mo.observe(document.body,{subtree:true,childList:true});')]);
assert.deepEqual(beforeObserverChange,scripts(baseline).filter(([attrs]) => !retiredPrintScripts.has(attrs)),'Preserve all other existing inline and external scripts');
new Function(fs.readFileSync('premium-motion.js','utf8'));
new Function(fs.readFileSync('site-menu.js','utf8'));
const hooks=html=>[...html.matchAll(/\bon(?:click|change|input|keydown|submit)="[^"]*"/g)].map(m=>m[0]);
// UI controls may move to a new view. Only a leading return-to-home navigation was
// added to controls that previously lived on home; their original action remains.
const revisedStarterHooks=new Map([["onclick=\"prepareAiQuestion('관계에서 제가 자주 겪는 어려움과 먼저 바꿔볼 소통 방식을 알려주세요.')\"","onclick=\"quickAskAiChat('연애·궁합이 궁금해요')\""],["onclick=\"prepareAiQuestion('돈이 잘 모이지 않을 때 제 소비와 저축 습관에서 무엇부터 점검하면 좋을까요?')\"","onclick=\"quickAskAiChat('돈, 재물운이 궁금해요')\""],["onclick=\"prepareAiQuestion('이직을 고민하고 있어요. 제 사주를 참고해 지금 직장과 새 환경을 비교할 기준을 알려주세요.')\"","onclick=\"quickAskAiChat('직업, 사업운이 궁금해요')\""]]);
const normalizeHook=hook=>(revisedStarterHooks.get(hook)||hook).replace(/^onclick="goTo\('home'\);(?=handleHomeCategoryClick|openHomeDailyConsult|document\.querySelector)/,'onclick="');
const hookCounts=new Map();for(const hook of hooks(current)){const value=normalizeHook(hook);hookCounts.set(value,(hookCounts.get(value)||0)+1);}
// The bottom Home item now follows a real URL. History remains in the full menu.
const tabbar=current.match(/<nav[^>]*id="bottomTabbar"[^>]*>([\s\S]*?)<\/nav>/)[1];
assert(tabbar.includes('data-site-home data-tab="home" href="/"'));
const menuSource=fs.readFileSync('site-menu.js','utf8');
assert(menuSource.includes('data-menu-route="history"') && menuSource.includes('goTo(button.dataset.menuRoute)'));
for(const route of ['home','history']){
  const hook=`onclick="goTo('${route}')"`;
  hookCounts.set(hook,(hookCounts.get(hook)||0)+1);
}
// The footer's policy controls now link directly to the relevant legal section.
for(const href of ['/#legal','/?privacy=policy#legal']){
  assert(current.includes('class="footer-link" href="'+href+'"'));
  const legalHook='onclick="goTo(\'legal\')"';
  hookCounts.set(legalHook,(hookCounts.get(legalHook)||0)+1);
}
// Support remains in the profile. The duplicate footer link was retired.
assert(current.includes('onclick="goTo(\'support\')">고객센터 · 1:1 문의'));
const originalControls=baseline.replace(/<footer\b[\s\S]*?<\/footer>/,part=>part.replace('onclick="goTo(\'support\')"',''))
  .replace(/<button[^>]* id="adminPerm(?:Grant|Revoke)Tab"[^>]*>[^<]*<\/button>/g,'')
  .replace('<button class="btn" type="button" onclick="closeAdminPermissionModal()">취소</button>','');
for(const hook of hooks(originalControls)){if(hook==='onclick="payPremium()"')continue;assert((hookCounts.get(hook)||0)>0,'Missing original action: '+hook);hookCounts.set(hook,hookCounts.get(hook)-1);}
// Match actual id attributes, not data-id/data-reply-id in dynamic templates.
const ids=html=>[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
const currentIds=ids(current);
const retiredControls = new Set(['profileUpgradeBtn','profilePremiumPriceNote','adminDeletePasswordInput','adminDeletePasswordError','adminDeletePasswordCancel','adminDeletePasswordOk','adminPermGrantTab','adminPermRevokeTab','adminPermCreditDesc',
  'funnelVisitsRate','funnelFortuneRate','funnelAiCtaRate','funnelSignupRate','funnelFirstAiRate','funnelFreeDoneRate','funnelPurchaseRate','adminFunnelHint']);
for(const id of ids(baseline))if(!retiredControls.has(id))assert(currentIds.includes(id==='statActiveToday'?'statNewMembersToday':id),'Missing existing element: '+id);
assert(current.includes("dialog.id = 'adminWithdrawalDialog'") && current.includes('me.reauthenticateWithPopup(getGoogleProvider())'));
const segment=(html,start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)));
const stripBrand=html=>html.replace(/<svg\b(?=[^>]*\bdata-brand-symbol\b)[\s\S]*?<\/svg>/g,'');
const currentHeader=stripBrand(segment(current,'<div class="topbar">','<!-- ============ AUTH MODAL'));
const homeLink=/<a class="brand" href="\/" data-site-home aria-label="택일소 홈">([\s\S]*?)<\/a>/;
assert.match(currentHeader,homeLink,'The brand links back to the main directory even on campaign pages');
const normalizedHeader=currentHeader.replace(homeLink,(_,contents)=>`<div class="brand" onclick="goTo('home')">${contents}</div>`);
assert.equal(normalizedHeader,segment(baseline,'<div class="topbar">','<!-- ============ AUTH MODAL'),'Other header actions remain unchanged');
const profile=html=>segment(html,'<div class="ai-chat-topbar-overlay">','<!-- STEP 0:').replace('<small>당신의 운을 함께 봐드리는 AI예요.</small>','').replace(/^[\t ]+$/gm,'');
assert.equal(profile(current),profile(baseline).replace('<img src="ai-consultant-poster.jpg" alt="연우">','<img src="ai-consultant-poster.jpg" alt="연우" loading="lazy" decoding="async">'),'Original Yeonwoo profile image and name must remain unchanged');
assert(current.includes('privacy-controls.js?v=modal-host-1'));
assert(current.includes('api/ai-chat'));
for(const [,source]of scripts(current)){if(source.trim()&&!source.trim().startsWith('{'))new Function(source);}
assert(current.includes('id="view-plans"')&&current.includes('id="view-services"'));
const homeStart=current.indexOf('<section id="view-home"');const scan=/<section\b[^>]*>|<\/section>/gi;scan.lastIndex=homeStart;let depth=0,match,homeEnd;
while((match=scan.exec(current))){depth+=match[0].startsWith('</')?-1:1;if(depth===0){homeEnd=scan.lastIndex;break;}}
const home=current.slice(homeStart,homeEnd);assert(!home.includes('class="pricing-grid premium-plans"'),'Price table must be in its dedicated view');assert(!home.includes('id="home-date-section"'),'Date tools must be in their dedicated view');
assert(current.indexOf('class="seo-service-hub"')<current.indexOf('<footer>'),'Service guide must precede copyright/footer');
assert(!home.includes('당신의 운을 함께 봐드리는 AI예요.')&&!home.includes('class="home-conversion-kicker"'),'Requested video labels must be removed');
console.log('PASS: original scripts/actions, IDs, profile image/name, authentication, API and PG references preserved; home/utility separation and footer order verified.');
const detailFiles=cp.execFileSync('git',['ls-files','*.html'],{encoding:'utf8'}).trim().split('\n').filter(f=>f.endsWith('/index.html')||f==='404.html');
const anchors=html=>[...html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/gi)].map(m=>m[1]);
for(const file of detailFiles){
 if(file==='eunwol/index.html'){
   const page=fs.readFileSync(file,'utf8');
   assert.equal((page.match(/<h1>/g)||[]).length,1);
   assert.match(page,/<video class="hero-film" data-src="eunwol-river\.mp4\?v=2" data-fallback="eunwol-river\.webm\?v=2" muted playsinline preload="none"/);
   assert.equal((page.match(/\bdata-entry-step\b/g)||[]).length,5);
   assert.match(page,/src="entry\.js\?v=7"/);
   assert.doesNotMatch(page, /class="entry-film"/);
   assert.ok(fs.statSync('eunwol/eunwol-river.mp4').size<1024*1024);
   assert.ok(fs.statSync('eunwol/eunwol-river.webm').size<1024*1024);
   continue;
 }
 const readingSlugs = ['lunar-birthday-guide', 'five-elements-reading', 'son-eomneun-nal-2027'];
 if (readingSlugs.some(slug => file === slug + '/index.html')) {
   const page=fs.readFileSync(file,'utf8');
   assert(page.includes('href="https://taekilso.com/'+file.replace('index.html','')+'"'));
   assert(page.includes('href="/reading-guides.css"'));
   assert.equal((page.match(/<h1>/g)||[]).length,1);
   continue;
 }
 let original=cp.execFileSync('git',['show',baselineRef+':'+file],{encoding:'utf8'}).replace(/\r\n/g,'\n');
 original=original.replaceAll('© 2026 택일소. All rights reserved.','© 2026 TALEMORRA. All rights reserved.');
 if(file==='404.html')original=original.replace('href="/taekil-site/"','href="/"');
 if(['compatibility','wealth','moving-date','opening-date','wedding-date'].includes(file.split('/')[0])){
   original=original.replaceAll('href="/#view-home"','href="/consultation/yeonwoo/"');
   if(file==='wealth/index.html')original=original.replaceAll('href="https://taekilso.com/#wealth"','href="/consultation/wealth/"');
   if(file==='compatibility/index.html')original=original.replaceAll('href="https://taekilso.com/#compatibility"','href="/#relationship-report"');
 }
 // The approved static business footer adds public identity/contact details only.
 // Strip that separately verified block when comparing the original article.
 let updated=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n').replace(/<!-- BUSINESS_INFO_START -->\n[\s\S]*?\n<!-- BUSINESS_INFO_END -->\n/g,'');
 const relatedLinks=updated.match(/<nav class="links" aria-label="함께 읽는 가이드">.*?<\/nav>/);
 if(relatedLinks){
   assert(anchors(relatedLinks[0]).every(href=>readingSlugs.some(slug=>href==='/'+slug+'/')));
   updated=updated.replace(relatedLinks[0],'');
 }
 if(file==='blog/index.html'){
   const latest=updated.match(/<h2>생일과 이사 날짜, 직접 확인해 보세요<\/h2><div class="grid">.*?<\/div><h2>상담과 택일 이야기<\/h2>/);
   assert.deepEqual(anchors(latest[0]),readingSlugs.map(slug=>'/'+slug+'/'));
   updated=updated.replace(latest[0],'<h2>최신 글</h2>');
 }
 if(file==='blog/isa-sonobneun-nal-guide/index.html'){
   original=original.replace('/?seo_landing=blog-isa-sonobneun-nal-guide#ai-chat">이사 날짜 비교하기','/#moving">이사 날짜 찾아보기');
 }
 const guideRoutes={'wealth':'wealth','2027-money-fortune':'wealth','2027-love-fortune':'love','2027-reunion-fortune':'reunion','2027-career-fortune':'career','2027-fortune':'newyear','free-saju':'love'};
 const guideTopic=guideRoutes[file.split('/')[0]];
 if(guideTopic){
   const blocks=updated.match(/<section class="guide-reading">[^]*?<\/section>/g)||[];
   assert.equal(blocks.length,1,file+': contextual product guide');
   assert(blocks[0].includes('href="/consultation/'+guideTopic+'/"') && blocks[0].includes('href="/?start=basic"'));
   updated=updated.replace(blocks[0],'');
 }
 if(file==='dream-guide/index.html'){
   assert(updated.includes('href="/premium-detail.css"'),file+': shared base styles');
   assert(updated.includes('id="dream-form"') && updated.includes('id="dream-result"'));
   assert(updated.includes('rel="canonical" href="https://taekilso.com/dream-guide/"'));
   const activeScripts=scripts(updated);
   assert.deepEqual(activeScripts.filter(([attrs])=>!attrs.includes('application/ld+json')),[[' defer src="/dream-reading.js?v=moon-bowl-dec10"','']]);
   new Function(fs.readFileSync('dream-reading.js','utf8'));
   for(const href of anchors(original).filter(href=>href.startsWith('/dream-guide/')))assert(anchors(updated).includes(href),file+': missing existing dream article');
   const schema=JSON.parse(activeScripts.find(([attrs])=>attrs.includes('application/ld+json'))[1]);
   assert.equal(schema['@type'],'BreadcrumbList');
   continue;
 }
 const dreamSlug=file.match(/^dream-guide\/([^/]+)\/index\.html$/)?.[1];
 const dreamTopics={"teeth-falling-dream":"teeth","money-dream":"money","water-dream":"water","snake-dream":"snake","deceased-dream":"deceased","pregnancy-dream":"birth"};
 if(dreamTopics[dreamSlug]){
   const entry='<p class="dream-guide-entry"><a href="/dream-guide/?dream='+dreamTopics[dreamSlug]+'#dream-form">내 꿈의 장면으로 무료 풀이 보기</a></p>';
   assert.equal(updated.split(entry).length,2,file+': one interactive dream entry');
   updated=updated.replace(entry,'');
 }
 assert(updated.includes('href="/premium-detail.css"'),file+': shared detail theme missing');
 const seasonalGuide = ['2027-fortune/index.html','2027-money-fortune/index.html'].includes(file);
 const originalScripts = scripts(original);
 const updatedScripts = scripts(updated);
 if(seasonalGuide){
   assert.equal(updatedScripts[0][0],' type="application/ld+json"');
   const oldData=JSON.parse(originalScripts[0][1]);
   const newData=JSON.parse(updatedScripts[0][1]);
   const oldArticle=oldData['@graph']?.[0] || oldData;
   const newArticle=newData['@graph']?.[0] || newData;
   assert.equal(newArticle['@type'],'Article');
   assert.equal(newArticle.description,updated.match(/<meta name="description" content="([^"]+)"/)[1]);
   assert.match(newArticle.headline,/2027년/);
   if(file==='2027-money-fortune/index.html'){
     assert(updated.includes('<p>'+newArticle.description+'</p>'),file+': article introduction');
     updated=updated.replace('<p>'+newArticle.description+'</p>','<p>'+oldArticle.description+'</p>');
   }
   newArticle.description=oldArticle.description;
   newArticle.headline=oldArticle.headline;
   assert.deepEqual(newData,oldData,file+': article schema changed beyond editorial copy');
   assert.deepEqual(updatedScripts.slice(1),originalScripts.slice(1),file+': existing script changed');
 }else{
   assert.deepEqual(updatedScripts,originalScripts,file+': existing script changed');
 }
 assert.deepEqual(anchors(updated),anchors(original),file+': navigation changed');
 const body=html=>stripBrand(html.slice(html.search(/<body\b/i))).replace(' class="premium-article"','').replace(/\bpremium-article\s*/,'');
 assert.equal(body(updated),body(original),file+': article content or FAQ markup changed');
}
console.log('PASS: '+detailFiles.length+' detail pages retain their original content, links, structured data and scripts.');
const actualExamples=JSON.parse(fs.readFileSync('content/consultation-examples.json','utf8'));
assert.equal(actualExamples.examples.length,3);
assert.deepEqual(actualExamples.birth,{calendar:'solar',year:1990,month:4,day:2,time:'unknown',gender:'unknown'});
const answers=[...home.matchAll(/<div class="ui-real-answer">([\s\S]*?)<\/div><\/details>/g)].map(m=>m[1]);
assert.equal(answers.length,3);
const entities={'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'",'&nbsp;':' '};
const textOnly=html=>html.replace(/<[^>]+>/g,' ').replace(/&(amp|lt|gt|quot|#39|nbsp);/g,m=>entities[m]);
const words=text=>text.replace(/^#+\s*/gm,'').replace(/---|\*\*/g,'').replace(/\s+/g,'');
actualExamples.examples.forEach((example,i)=>assert.equal(words(textOnly(answers[i])),words(example.answer),'Actual answer wording changed: '+example.topic));
for(const name of ['welcome','reading','moonlight'])assert(fs.statSync('assets/yeonwoo-'+name+'.jpg').size>0);
assert.equal((current.match(/src="premium-motion.js"/g)||[]).length,1);
console.log('PASS: three actual consultation answers preserve all wording; story assets and presentation-only motion are present.');

for(const file of ['admin-analytics-core.js','admin-shortcuts.js','admin-stat-reads.js','admin-analytics.js'])new Function(fs.readFileSync(file,'utf8'));
assert.equal((current.match(/src="admin-analytics-core\.js(?:\?[^" ]*)?"/g)||[]).length,1);
assert.equal((current.match(/src="admin-analytics\.js(?:\?[^"]*)?"/g)||[]).length,1);
assert(current.includes('id="adminAnalytics" hidden'));
const analytics=fs.readFileSync('admin-analytics.js','utf8');
for(const [file,source]of [['index.html',current],['admin-analytics.js',analytics]]){
 assert(!source.includes('https://taekilso-backend-lemon.vercel.app'),file+': old production backend reference remains');
 assert(source.includes('https://taekilso-api-jhqz3vlila-du.a.run.app/api/'),file+': expected Cloud Run backend missing');
}
assert(!/\.(set|update|delete|add)\(/.test(analytics),'Reporting must not mutate database documents');
assert(analytics.includes('isAdmin()')&&analytics.includes("TaekilStatReads.create") && fs.readFileSync('admin-stat-reads.js','utf8').includes("documents"));
assert.equal((current.match(/src="admin-stat-reads\.js\?v=[^" ]+"/g)||[]).length,1);
console.log('PASS: new administrator analytics scripts compile, mount once behind the existing admin gate, and contain no database write calls.');

new Function(fs.readFileSync('consultation-stage.js','utf8'));

new Function(fs.readFileSync('navigation-stability.js','utf8'));

new Function(fs.readFileSync('newyear-consultation.js','utf8'));
assert(current.includes("consultationScope: window.__newyearChatContext ? 'newyear' : undefined"));
assert(current.includes("data.error === 'NEWYEAR_PASS_REQUIRED'"));

for(const f of ['free-report-handoff-core.js','free-report-handoff.js'])new Function(fs.readFileSync(f,'utf8'));

const footer=current.slice(current.indexOf('<footer>'),current.indexOf('</footer>'));assert.equal((footer.match(/class="footer-link"/g)||[]).length,3);for(const label of ['이용약관','개인정보처리방침','개인정보 이전 안내'])assert(footer.includes(label));assert(!footer.includes('이용권 안내')&&!footer.includes('서비스 안내'));new Function(fs.readFileSync('navigation-refinement.js','utf8'));

assert(current.includes('id="aiChatDeleteProfile"'));new Function(fs.readFileSync('profile-picker-controls.js','utf8'));
