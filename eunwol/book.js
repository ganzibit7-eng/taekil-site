const $=id=>document.getElementById(id);
const form=$('birth'), preview=$('preview'),book=$('book');
document.querySelector('.skip').onclick=event=>{
 event.preventDefault();
 $('start').focus({preventScroll:true});
 moveTo($('start'));
};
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
 document.querySelector('header').hidden=embedded||id==='book';
 for(const name of ['story','preview','book'])$(name).hidden=id!==name;
 $('back').hidden=id==='story';
 resize();
 if(host())host().scroll(0);else window.scrollTo(0,0);
}
$('back').onclick=()=>{if(book.hidden){show('story');moveTo(form)}else show('preview')};
document.querySelectorAll('[data-pick]').forEach(btn=>btn.onclick=()=>{
 document.querySelectorAll('[data-pick]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
 $('answer').textContent=btn.dataset.pick==='0'?'“떠나지 마세요!” 뱃사공을 붙잡고 나니 한 가지가 마음에 걸렸어요. 상단은 왜 삯을 안 적었을까요?':'당신도 그 매듭이 눈에 밟혔군요. 청록 실을 두 번 감고 끝을 짧게 자른 매듭. 어디서 본 걸까요?';
});
const p=s=>'<p>'+s+'</p>',quote=s=>'<blockquote>“'+s+'”</blockquote>',art=s=>'<div class="art '+s+'"></div>';
const badge=r=>'<small>'+(r.demo?'가상 인물　·　':'')+'양력 '+r.date.replaceAll('-','.')+'　·　'+(r.time||'시각 미상')+'</small>';
const line=(k,s)=>'<div class="line"><b>'+k+'</b>'+s+'</div>';
const num=i=>String(i).padStart(2,'0');

function free(r,input){
 const s=scenes[r.topic];
 preview.innerHTML='<section class="leaf"><small>무료 첫 장　 /　'+s[0]+'</small><h2>'+r.a[1]+'</h2>'+badge(r)+p(r.a[2])+p(r.a[3])+'<img class="reader-art" src="eunwol-reading.webp" width="1296" height="724" alt="찻잔을 건네며 이야기를 듣는 은월">'+line(s[1],s[2])+quote(s[4])+'<small>월간 '+r.chapters[1][0]+' · '+r.a[0]+'을 중심으로 읽었습니다.</small></section>'+
 '<article><small>전체 풀이에서 이어지는 이야기</small><h2>도움을 받기 전에<br>어디까지 맡길까요?</h2>'+p('내가 놓치기 쉬운 조건과 상대에게 건넬 말을 살펴보고, 2027년 열두 달의 부탁과 거절을 절기별로 짚습니다.')+
 '<button id="openBook" class="primary">'+(r.demo?'내 정보로 첫 장 읽기':'전체 리포트 열기')+'</button>'+
 (r.demo?'':'<p class="note">결제 또는 리포트 쿠폰으로 열 수 있어요.</p>')+'</article>';
 $('openBook').onclick=()=>{
  if(r.demo){show('story');moveTo(form);form.elements.ymd.focus({preventScroll:true});return;}
  if(host())host().offer(input);
  else location.href='/#eunwol';
 };
 show('preview');
}
form.onsubmit=ev=>{
 ev.preventDefault();const f=form.elements;
 try{
  read({ymd:f.ymd.value,cal:f.cal.selectedIndex,time:f.time.value,topic:f.topic.selectedIndex});
  $('error').textContent='';
 }
 catch(err){$('error').textContent=err.message}
};
function read(input,demo=false){
 const {ymd,cal,time,topic}=input;
 free({...readChart(ymd,cal,time,topic),demo},input);
}
$('demo').onclick=()=>read({ymd:'19930202',cal:0,time:'',topic:form.elements.topic.selectedIndex},true);
function build(report,expiresAtMs){
 const {edition,pages}=report||{};
 if(edition!==1||!Array.isArray(pages)||pages.length!==23)throw Error('리포트 지면을 불러오지 못했어요.');
 const expires=Number.isSafeInteger(expiresAtMs)?new Intl.DateTimeFormat('ko-KR',{dateStyle:'long',timeZone:'Asia/Seoul'}).format(expiresAtMs):'';
 const expiresLabel=expires?'<small>열람 기한 '+expires+'</small>':'';
 let last='',toc='';
 pages.forEach((v,i)=>{if(last!==v.group){toc+='<button class="toc" data-page="'+(i+3)+'"><span>'+v.group+'</span>'+num(i+3)+'</button>';last=v.group}});
 const wrap=(body,n,kind='')=>'<section class="leaf '+kind+'" id="p'+n+'">'+body+'<footer>'+num(n)+'</footer></section>';
 book.innerHTML='<nav><button data-page="2">목차</button><button id="closeBook">첫 장으로</button><button id="print">PDF 인쇄</button></nav>'+
 '<section class="cover" id="p1"><small>택일소　·　은월</small><h1>귀인운</h1>내 곁에 남길 인연'+expiresLabel+'</section>'+
 wrap('<small>은월의 귀인운　 /　 '+(pages.length+2)+'쪽</small><h2>목차</h2>'+toc+art('river'),2)+
 pages.map((v,i)=>wrap('<small>'+v.group+'</small><h2>'+v.title+'</h2>'+v.html,i+3)).join('');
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
 if('ResizeObserver' in window)new ResizeObserver(resize).observe(document.body);
 window.TaekilEunwolReader=Object.freeze({
  read,
  open(report,expiresAtMs){build(report,expiresAtMs);show('book')},
  clear(){book.replaceChildren();preview.replaceChildren();form.reset();show('story')}
 });
 resize();
}
