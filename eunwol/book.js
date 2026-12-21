const $=id=>document.getElementById(id);
const form=$('birth'), preview=$('preview'),book=$('book');
const embedded=window.parent!==window;
const host=()=>embedded?window.parent.TaekilEunwolAccess:null;
const film=document.querySelector('.hero-film');
const calmMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
if(film&&'IntersectionObserver' in window){
 let visible=false;
 const playFilm=()=>{
  if(!visible||document.hidden||calmMotion.matches){
   film.pause();
   if(calmMotion.matches)film.classList.remove('playing');
   return;
  }
  if(film.ended)return;
  if(!film.hasAttribute('src'))film.src=film.dataset.src;
  film.muted=true;
  void film.play().catch(()=>film.classList.remove('playing'));
 };
 film.addEventListener('playing',()=>film.classList.toggle('playing',!calmMotion.matches));
 film.addEventListener('error',()=>{
  film.classList.remove('playing');
  if(film.getAttribute('src')===film.dataset.src){
   film.src=film.dataset.fallback;
   playFilm();
  }
 });
 document.addEventListener('visibilitychange',playFilm);
 calmMotion.addEventListener('change',playFilm);
 new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;
  playFilm();
 },{threshold:0.15}).observe(film);
}
function moveTo(el){
 if(host())host().scroll(el.getBoundingClientRect().top+window.scrollY);
 else el.scrollIntoView({block:'start'});
}
function resize(){
 if(host())host().height(Math.ceil(document.body.getBoundingClientRect().height));
}
function show(id){
 document.querySelector('header').hidden=embedded||id==='book'||id==='intake';
 for(const name of ['story','intake','preview','book'])$(name).hidden=id!==name;
 $('back').hidden=id==='story';
 resize();
 if(host())host().scroll(0);else window.scrollTo(0,0);
}
$('back').onclick=()=>{if(book.hidden){show('story');moveTo($('start'))}else show('preview')};
document.querySelectorAll('[data-pick]').forEach(btn=>btn.onclick=()=>{
 document.querySelectorAll('[data-pick]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
 $('answer').textContent=btn.dataset.pick==='0'?'“떠나지 마세요!” 뱃사공을 붙잡고 나니 한 가지가 마음에 걸렸어요. 상단은 왜 삯을 안 적었을까요?':'당신도 그 매듭이 눈에 밟혔군요. 청록 실을 두 번 감고 끝을 짧게 자른 매듭. 어디서 본 걸까요?';
});
const p=s=>'<p>'+s+'</p>',quote=s=>'<blockquote>“'+s+'”</blockquote>',art=s=>'<div class="art '+s+'"></div>';
const badge=r=>'<small>'+(r.demo?'가상 인물　·　':'')+'양력 '+r.date.replaceAll('-','.')+'　·　'+(r.time||'시각 미상')+'</small>';
const line=(k,s)=>'<div class="line"><b>'+k+'</b>'+s+'</div>';
const num=i=>String(i).padStart(2,'0');

function free(r,input,displayName){
 const s=scenes[r.topic];
 preview.innerHTML='<section class="leaf preview-leaf"><small>은월의 귀인운 · 무료 첫 장</small><h2>'+r.a[1]+'</h2><div class="reading-meta"><small class="reader-name" hidden></small>'+badge(r)+'</div><h3>'+s[0]+'</h3>'+p(r.a[2])+p(r.a[3])+'<img class="reader-art" src="eunwol-reading.webp" width="1296" height="724" alt="찻잔을 건네며 이야기를 듣는 은월">'+line(s[1],s[2])+quote(s[4])+'<details class="reader-basis"><summary>이 풀이의 계산 근거</summary><p>월간 '+r.chapters[1][0]+' · '+r.a[0]+'을 중심으로 읽었습니다.</p></details><footer aria-label="1쪽">01</footer></section>'+
 '<article class="preview-next"><small>전체 리포트에서 공개</small><h2>도움을 받기 전에<br>어디까지 맡길까요?</h2><dl><dt>나의 천을귀인</dt><dd>도움을 청하기 좋은 관계와 내 사주의 단서를 읽어요.</dd><dt>인연의 경계</dt><dd>누구에게 먼저 말할지, 어떤 부탁은 거절할지 살펴봐요.</dd><dt>2027년 열두 달의 인연</dt><dd>한 달씩 펼치며 먼저 건넬 말과 함께 살필 조건을 확인해요.</dd></dl>'+
 '<button id="openBook" class="primary">'+(r.demo?'내 정보로 첫 장 읽기':'전체 리포트 열기')+'</button>'+
 (r.demo?'':'<p class="note">25쪽 · 5,900원 · 리포트 쿠폰 사용 가능</p><button type="button" class="link" data-edit-eunwol>입력한 정보 수정</button>')+'</article>';
 if(displayName){
  const name=preview.querySelector('.reader-name');
  name.textContent=displayName+'님의 첫 장';name.hidden=false;
 }
 $('openBook').onclick=()=>{
  if(r.demo){$('startReading').click();return;}
  if(host())host().offer(input);
  else location.href='/#eunwol';
 };
 show('preview');
}
function read(input,demo=false,displayName=''){
 const {ymd,cal,time,topic}=input;
 free({...readChart(ymd,cal,time,topic),demo},input,displayName);
}
$('demo').onclick=()=>read({ymd:'19930202',cal:0,time:'',topic:0},true);
$('savedReadingLink').addEventListener('click',event=>{
 if(!host())return;
 event.preventDefault();
 host().showHistory();
});
function build(report,expiresAtMs){
 const {edition,pages}=report||{};
 if(edition!==1||!Array.isArray(pages)||pages.length!==23)throw Error('리포트 지면을 불러오지 못했어요.');
 const expires=Number.isSafeInteger(expiresAtMs)?new Intl.DateTimeFormat('ko-KR',{dateStyle:'long',timeZone:'Asia/Seoul'}).format(expiresAtMs):'';
 const expiresLabel=expires?'<small>열람 기한 '+expires+'</small>':'';
 let last='',toc='';
 pages.forEach((v,i)=>{if(last!==v.group){toc+='<button class="toc" data-page="'+(i+3)+'"><span>'+v.group+'</span>'+num(i+3)+'</button>';last=v.group}});
 const wrap=(body,n,kind='')=>'<section class="leaf '+kind+'" id="p'+n+'">'+body+'<footer aria-label="'+n+'쪽">'+num(n)+'</footer></section>';
 book.innerHTML='<nav aria-label="리포트 도구"><button data-page="2">목차</button><button id="closeBook">첫 장으로</button><button id="print">PDF 인쇄</button></nav>'+
 '<section class="cover" id="p1"><div class="cover-title"><small>택일소 · 은월의 사주 리포트</small><h1>은월의 귀인운</h1><p>내 곁에 남길 인연</p>'+expiresLabel+'</div></section>'+
 wrap('<small>은월의 귀인운 · '+(pages.length+2)+'쪽</small><h2>목차</h2><div class="book-contents">'+toc+'</div>'+art('river'),2,'contents-leaf')+
 pages.map((v,i)=>wrap('<small>'+v.group+'</small><h2>'+v.title+'</h2>'+v.html,i+3,i===pages.length-1?'closing-leaf':'')).join('');
 $('closeBook').onclick=()=>{book.replaceChildren();show(preview.childNodes.length?'preview':'story')};
 $('print').onclick=()=>window.print();
}
book.onclick=e=>{const n=e.target.closest('[data-page]')?.dataset.page;if(n)moveTo($('p'+n))};
if('IntersectionObserver' in window){
 const io=new IntersectionObserver(entries=>entries.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}}));
 document.querySelectorAll('#story article, #story .art, .episode figure, .episode .say, .episode .voice, .episode .pause, .episode .letter').forEach(el=>io.observe(el));
}

if(embedded){
 document.querySelector('header').hidden=true;
 if('ResizeObserver' in window){
  let pendingResize=0;
  new ResizeObserver(()=>{
   if(pendingResize)return;
   pendingResize=requestAnimationFrame(()=>{pendingResize=0;resize();});
  }).observe(document.body);
 }
 window.TaekilEunwolReader=Object.freeze({
  read(input){window.dispatchEvent(new CustomEvent('eunwol:restore-intake',{detail:input}));read(input);},
  viewport(px){$('intake').style.setProperty('--entry-viewport',px+'px');},
  open(report,expiresAtMs){build(report,expiresAtMs);show('book')},
  clear(){book.replaceChildren();preview.replaceChildren();form.reset();window.dispatchEvent(new Event('eunwol:clear-intake'));show('story')}
 });
 resize();
}
