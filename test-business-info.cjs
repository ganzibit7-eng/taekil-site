const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
const renderHome=require('./render-home.cjs');
test('home footer only presents the service brand and policy links',()=>{
 const html=renderHome();
 const footer=html.match(/<footer>[\s\S]*?<\/footer>/)?.[0];
 assert.ok(footer);
 assert.doesNotMatch(footer,/business-info|BUSINESS_INFO|footerBusinessTitle|TALEMORRA|<dl>|tel:|mailto:|\d{3}-\d{2}-\d{5}/i);
 assert.match(footer,/class="footer-brand"/);
 assert.deepEqual([...footer.matchAll(/<a .*?href="([^"]+)"/g)].map(m=>m[1]),['/#legal','/?privacy=policy#legal','/?privacy=ai#legal']);
 assert.ok(html.includes('<meta name="format-detection" content="telephone=no">'));
 assert.ok(html.includes("goTo('support')"));
});
const formerBusiness=/테일모라|talemorra|BUSINESS_INFO_START|택일소 사업자 안내|사업자등록번호|첨단연신로|\d{3}-\d{2}-\d{5}/i;
test('legal notices keep prior rights and a single privacy contact after sales end',()=>{
 const html=renderHome();
 assert.doesNotMatch(html,formerBusiness);
 const terms=html.split('id="terms-detail">')[1].split('</section>')[0];
 const policy=html.split('id="privacy-detail">')[1].split('</section>')[0];
 for(const section of [terms,policy]){
  assert.ok(section.includes('2027년 1월 1일'));
  assert.ok(section.includes('mailto:contact@taekilso.com'));
 }
 assert.ok(terms.includes('신규 판매를 종료'));
 assert.ok(terms.includes('청약철회·환불 및 과오금'));
 assert.doesNotMatch(terms,/tel:/);
 assert.match(policy,/개인정보 보호책임자[^<]+<br>전화 <a href="tel:\d+">/);
 assert.equal((html.match(/href="tel:/g)||[]).length,1);
 assert.ok(policy.includes('열람·정정·삭제·처리정지'));
 assert.ok(policy.includes('5년')&&policy.includes('3년'));
});
test('standalone guides link to the current policies without former seller details',()=>{
 const pages=cp.execFileSync('git',['ls-files','*.html'],{encoding:'utf8'}).trim().split('\n');let count=0;
 for(const file of pages){
  const html=fs.readFileSync(file,'utf8');
  assert.doesNotMatch(html,formerBusiness,file);
  assert.doesNotMatch(html,/href="tel:|010-?\d{4}-?\d{4}/,file);
  if(!html.includes('</body>')||file==='eunwol/index.html')continue;
  const footer=html.match(/<footer class="business-footer"[^>]*>[\s\S]*?<\/footer>/)?.[0];
  assert.ok(footer,file);
  assert.deepEqual([...footer.matchAll(/href="([^"]+)"/g)].map(m=>m[1]),['/#legal','/?privacy=policy#legal'],file);
  assert.ok(footer.includes('© 2026 택일소.'),file);
  assert.equal((html.match(/href="\/business-info\.css\?v=[\w-]+"/g)||[]).length,1,file);
  count++;
 }
 assert.ok(count>=72);
});
