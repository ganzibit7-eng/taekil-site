const $=id=>document.getElementById(id);
const form=$('birth'), preview=$('preview'),book=$('book');
const {readChart,scenes}=window.TaekilEunwolChart;
const embedded=window.parent!==window;
const host=()=>embedded?window.parent.TaekilEunwolAccess:null;

let intakeReady=false;
let intakeRequested=false;
function requestIntake(){
 if(!embedded){location.assign('/?eunwolIntake=1#eunwol');return;}
 if(host()?.startIntake){host().startIntake();return;}
 if(!intakeReady){intakeRequested=true;return;}
 window.dispatchEvent(new Event('eunwol:start-intake'));
}
window.addEventListener('eunwol:intake-ready',()=>{
 intakeReady=true;
 if(intakeRequested||location.hash==='#intake'){
  intakeRequested=false;
  if(location.hash==='#intake')history.replaceState(null,'',location.pathname+location.search);
  requestIntake();
 }
},{once:true});

const calmMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
if('IntersectionObserver' in window)for(const film of document.querySelectorAll('.hero-film')){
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
function show(id,mode=id){
 document.querySelector('header').hidden=embedded||id==='book'||id==='intake';
 for(const name of ['story','intake','preview','book'])$(name).hidden=id!==name;
 $('back').hidden=id==='story';
 host()?.setMode(mode);
 resize();
 if(host())host().scroll(0);else window.scrollTo(0,0);
}
$('back').onclick=()=>{if(book.hidden){show('story');moveTo($('start'))}else show('story')};
document.querySelectorAll('[data-pick]').forEach(btn=>btn.onclick=()=>{
 document.querySelectorAll('[data-pick]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
 const echo=$('letterEcho');
 if(echo)echo.textContent=btn.dataset.pick==='0'
   ?'처음엔 배를 잡아 준 분께 인사를 드리려 했어요. 그런데 편지를 다 쓰고 보니, 받는 이의 이름 옆에 작은 학 한 마리를 그리고 있었어요.'
   :'청록 실을 두 번 감고 끝을 짧게 잘랐어요. 그날 밤 내 손을 멈추게 했던 매듭 그대로요. 그 옆에 금실 한 가닥을 묶었어요.';
 $('answer').textContent=btn.dataset.pick==='0'?'“떠나지 마세요!” 뱃사공을 붙잡고 나니 한 가지가 마음에 걸렸어요. 상단은 왜 삯을 안 적었을까요?':'당신도 그 매듭이 눈에 밟혔군요. 청록 실을 두 번 감고 끝을 짧게 자른 매듭. 어디서 본 걸까요?';
});
const p=s=>'<p>'+s+'</p>',quote=s=>'<blockquote>“'+s+'”</blockquote>',art=s=>'<div class="art '+s+'"></div>';
const badge=(r,timeLabel)=>'<small>'+(r.demo?'가상 인물　·　':'')+'양력 '+r.date.replaceAll('-','.')+'　·　'+(r.time?(timeLabel||r.time):'시각 미상')+'</small>';
const line=(k,s)=>'<div class="line"><b>'+k+'</b>'+s+'</div>';
const num=i=>String(i).padStart(2,'0');

// The free reading uses the chart and the selected concern, never the paid payload.
const situations={
 비견:['지원서 두 장을 바꿔 읽고, 상대가 한 번에 이해하지 못한 문장만 고쳐 보세요.','각자 따로 견적을 받아 보세요. 한쪽에만 적힌 항목에서 차이가 드러납니다.','같은 일을 겪은 친구에게 그때 어떻게 말했는지 물어보세요.'],
 겁재:['여럿이 함께하는 제안이라면 나를 소개한 사람이 정작 누구와 일하게 해 줄지 물으세요.','함께할 사람이 늘 때마다 비용을 나누는 기준도 바뀌는지 확인하세요.','모임을 주선해 줄 사람이 있다면 누구와 어떤 이야기를 하고 싶은지 먼저 전하세요.'],
 식신:['일을 잘하는 사람의 완성본보다 첫 시안과 고쳐 쓴 흔적을 보세요.','한 번 만드는 데 드는 시간과 재료를 곁에서 짚어 주는 사람이 도움이 됩니다.','말로 위로하기 어렵다면 곁에서 같이 해 줄 작은 일 하나를 물어보세요.'],
 상관:['제안서를 보여 주고 어디서부터 설득력이 떨어졌는지 한 줄만 표시해 달라고 하세요.','견적에서 애매한 한 줄을 찾아내는 사람에게 추가 요금이 붙는 경우부터 물으세요.','내가 보낸 말이 상대에게는 어떻게 들릴지 다른 사람의 눈으로 읽어 보세요.'],
 편재:['새 자리를 알려 준 사람에게 그 일을 실제로 해 본 분을 소개해 달라고 하세요.','소개받은 조건을 다른 곳의 견적과 맞춰 보세요. 소개료가 들어가는지도 물어보세요.','새로운 모임을 권하는 친구에게 처음엔 잠깐만 들러도 되는지 물어보세요.'],
 정재:['제시된 보수에서 매주 들일 준비 시간까지 빼 보세요. 남는 시간을 짚어 줄 동료가 귀해요.','받을 금액 옆에 입금일과 먼저 내야 할 돈을 함께 써 보세요.','함께 떠날 계획이라면 각자가 편하게 쓸 수 있는 금액부터 이야기해 보세요.'],
 편관:['급히 맡아 달라는 일이 생기면 기존 일 중에서 무엇을 미룰지 정해 줄 사람을 찾으세요.','오늘까지 결정하라는 제안을 받았다면 기한을 넘길 때 실제로 잃는 것이 무엇인지 물어보세요.','급한 연락을 받았다면 지금 곁에 있어야 하는지, 잠시 통화하면 되는지 먼저 물어보세요.'],
 정관:['경험자에게 합격 비결보다 평가에서 가장 먼저 보는 한 가지를 물어보세요.','말로 들은 조건을 문서로 남길 권한이 누구에게 있는지 확인하세요.','서로 생각한 약속이 다를 때는 둘이 마지막으로 합의했던 말부터 꺼내세요.'],
 편인:['다들 좋은 자리라고 말한다면 그 자리에서 오래 버티기 어려웠던 이유도 들어보세요.','거래가 중간에 멈춘 사례를 물어보세요. 되돌려 받을 수 있는 비용이 보입니다.','답장이 늦었다면 이유를 짐작하기 전에 평소와 달라진 사정이 있는지 물어보세요.'],
 정인:['먼저 그 일을 시작한 사람에게 첫 주에 다시 한다면 무엇부터 바꿀지 물으세요.','전에 같은 계약을 해 본 사람에게 실제 정산 내역을 어떻게 확인했는지 물어보세요.','지난번에 마음이 풀렸을 때 상대가 어떤 말로 대화를 시작했는지 떠올려 보세요.']
};
const nextActions=[
 ['지금 떠오르는 사람에게 보낼 메시지','“전에 비슷한 일 맡으셨을 때 처음 한 달에 뭘 확인하셨어요? 15분만 여쭤봐도 될까요?”','답을 듣고 바로 승낙하기보다 실제로 내가 맡을 일과 권한을 한 줄로 남겨 두세요. 소개해 준 사람의 말과 일을 맡길 사람의 답이 다르면, 두 사람이 같은 자리에서 그 한 줄을 확인할 때까지 결정을 미루세요.'],
 ['돈 이야기를 시작할 때 건넬 말','“먼저 내는 비용이랑 나중에 돌려받는 돈을 따로 적어 볼까요? 중간에 그만두면 어디까지 부담하는지도 정하고 싶어요.”','조건이 복잡할수록 ‘돈이 들어오는 날’과 ‘내 돈이 나가는 날’을 따로 적으세요. 상대가 양쪽을 정확히 설명할 수 있는지 보면, 소개만 해 준 사람과 끝까지 책임질 사람이 구분돼요.'],
 ['가까운 사람에게 건넬 첫 마디','“내가 생각을 정리하도록 들어 줄 수 있어? 오늘은 해결책부터 듣기보다 어디서 막혔는지 같이 보고 싶어.”','대화를 마칠 때 내 마음이 조금이라도 또렷해졌는지 살펴보세요. 상대의 이야기를 듣느라 내 고민이 더 흐릿해졌다면, 다음번에는 10분만 부탁하고 무엇을 듣고 싶은지 처음에 말해 두세요.']
];
function free(r,input,displayName,timeLabel){
 const s=scenes[r.topic],a=r.a;
 const situation=situations[a[0]][r.topic];
 const hints=['제안을 건넨 사람과 실제로 일을 맡길 사람을 어떻게 구분할까요?','좋은 소개를 받아도 어느 조건까지 직접 확인해야 할까요?','마음을 털어놓을 사람과 부탁을 맡길 사람은 어떻게 다를까요?'];
 const cta=r.demo||!host()?'<button id="openBook" class="primary">'+(r.demo?'내 정보로 첫 장 읽기':'택일소에서 이어 읽기')+'</button>':'<button type="button" class="link" data-edit-eunwol>입력한 정보 수정</button>';
 preview.innerHTML='<section class="leaf preview-leaf"><small>은월의 귀인운 · '+(r.demo?'가상 인물 예시':'무료 첫 장')+'</small><h2>'+a[1]+'</h2><div class="reading-meta"><small class="reader-name" hidden></small>'+badge(r,timeLabel)+'</div>'+
  p(a[2])+p(a[3])+'<img class="reader-art" src="eunwol-reading.webp" width="1296" height="724" alt="찻잔을 건네며 이야기를 듣는 은월"><h3>'+s[0]+' · '+s[1]+'</h3>'+p(situation)+p(s[2])+quote(s[4])+
  line('이런 부탁에는 선을 그으세요',a[4])+
  '<details class="reader-basis"><summary>내 사주에서 이렇게 읽은 이유</summary>'+p('나를 나타내는 일간 '+r.chapters[2][0]+'와 태어난 달의 첫 글자 '+r.chapters[1][0]+' 사이의 관계를 ‘'+a[0]+'’이라 불러요. 이 관계에서 밖으로 드러나는 도움의 방식을 읽었어요.')+
  (r.time?'':p('출생 시각을 몰라 시주는 풀이에서 뺐어요.'))+'</details><footer aria-label="1쪽">01</footer></section>'+
  '<section class="leaf preview-leaf preview-followup"><small>은월의 귀인운 · 이어지는 풀이</small><h2>도움을 청할 한 사람을 골라 보세요</h2>'+
  p('처음에는 ‘'+a[1]+'’ 같은 사람이 길을 열어 줍니다. 그 사람에게 전부 기대기보다, 가까이에서 내 결정을 돌아봐 줄 이가 누구인지도 따로 보세요. 내 곁을 읽는 일지에서는 ‘'+r.z[1]+'’의 방식이 단서가 돼요.')+
  p(a[0]===r.z[0]?'소개를 받고 나서도 같은 기준을 써 보세요. '+a[7]:'처음 만났을 때는 '+a[7]+' 결정하기 직전에는 다른 질문도 해 보세요. '+r.z[7])+
  '<h3>'+nextActions[r.topic][0]+'</h3>'+quote(nextActions[r.topic][1].replace(/^[“]|[”]$/g,''))+p(nextActions[r.topic][2])+
  '<h3>이번 주에 해 볼 일</h3>'+p('지금 가장 부담스러운 결정 하나를 적으세요. 이번에는 ‘'+a[6]+'’에 초점을 맞춰 보세요. 도움이 될 사람 한 명에게만 짧게 연락해 보세요. 대화가 끝나면 달라진 선택 하나만 남겨 두면 됩니다.')+
  '<footer aria-label="2쪽">02</footer></section>'+
  '<article class="preview-next"><small>전체 리포트에서 공개</small><h2>'+hints[r.topic]+'</h2><dl><dt>나의 천을귀인</dt><dd>내 사주에서 도움의 단서가 되는 두 글자와 그 글자가 나타나는 자리를 짚어요.</dd><dt>인연의 경계</dt><dd>처음 손을 내밀 사람과 오래 곁에 둘 사람을 나눠 보고, 부담스러운 부탁에 답할 말도 골라요.</dd><dt>2027년 열두 달의 인연</dt><dd>안부를 건네기 좋은 달을 표시하고 매달 먼저 꺼낼 질문과 확인할 조건을 알려 드려요.</dd></dl>'+cta+'</article>';
 if(displayName){
  const name=preview.querySelector('.reader-name');
  name.textContent=displayName+'님의 첫 장';name.hidden=false;
 }
 if($('openBook'))$('openBook').onclick=()=>{if(r.demo)requestIntake();else location.href='/#eunwol';};
 show('preview',r.demo?'demo':'preview');
 if(!r.demo)host()?.offer(input);
 revealPages(preview);
}
function read(input,demo=false,displayName='',timeLabel=''){
 const {ymd,cal,time,topic}=input;
 free({...readChart(ymd,cal,time,topic),demo},input,displayName,timeLabel);
}
$('demo').onclick=()=>read({ymd:'19930202',cal:0,time:'',topic:0},true);
$('savedReadingLink').addEventListener('click',event=>{
 if(!host())return;
 event.preventDefault();
 host().showHistory();
});

const pageReveal='IntersectionObserver' in window?new IntersectionObserver(entries=>{
 for(const entry of entries)if(entry.isIntersecting){
  entry.target.classList.add('in');
  pageReveal.unobserve(entry.target);
 }
}):null;
function revealPages(root){
 pageReveal?.disconnect();
 if(calmMotion.matches)return;
 root.querySelectorAll('.leaf>p,.leaf>.line,.leaf>blockquote,.leaf>img,.leaf>.art,.preview-next dt').forEach(node=>pageReveal?.observe(node));
}
function wireQuestions(birth){
 if(!host()?.ask||!birth)return;
 // Both old and new editions print the normalized solar date on the first page.
 const match=/양력 (\d{4})\.(\d{2})\.(\d{2})\s*·\s*(?:(\d{2}):\d{2}|시각 미상)/.exec(birth.textContent);
 if(!match)return;
 const [_,year,month,day,hour]=match;
 const profile={y:Number(year),m:Number(month),d:Number(day),hourValue:hour===undefined?'unknown':String(Number(hour))};
 for(const page of book.querySelectorAll('.leaf:not(.contents-leaf)')){
  if(page.querySelector('.month'))continue;
  const title=page.querySelector('h2').textContent;
  const insight=page.querySelector('blockquote')||page.querySelector('p:not(.month-note)');
  const excerpt=insight?.textContent.trim().replace(/^[“]|[”]$/g,'').split(/(?<=[.!?])\s/)[0].slice(0,115);
  if(!excerpt)continue;
  const ask=document.createElement('button');
  ask.type='button';
  ask.className='ask-eunwol';
  ask.textContent='이 부분을 은월에게 물어보기';
  ask.setAttribute('aria-label',title+' · 은월에게 물어보기');
  ask.onclick=()=>host().ask(profile,'귀인운 리포트에서 “'+excerpt+'”라는 대목을 읽었어요. 제 사주에 맞춰 누구에게 어떻게 말을 건네면 좋을지 알려주세요.',page.id);
  page.querySelector('.to-months,footer').before(ask);
 }
}
function enhanceBook(pages){
 const cover=book.querySelector('.cover-title');
 const birth=book.querySelector('#p3 h2+small');
 if(birth){
  const sub=document.createElement('small');
  sub.className='cover-person';
  sub.textContent=birth.textContent;
  cover.querySelector('p').after(sub);
 }
 const toc=book.querySelector('.book-contents');
 toc.querySelectorAll('.toc').forEach((row,i)=>{
  const count=document.createElement('b');
  count.textContent=num(i+1);
  row.prepend(count);
 });
 const months=book.querySelectorAll('.month');
 const marked=[];
 for(const row of months){
  const target=$('p'+row.dataset.page);
  if(!target)continue;
  const match=row.textContent.includes('✦');
  if(match){
   row.classList.add('matched');
   marked.push(row);
   const note=document.createElement('p');
   note.className='month-note';
   note.textContent='천을귀인과 월지가 겹치는 달이에요. 이달에 먼저 연락할 한 사람을 떠올리며 읽어 보세요.';
   target.querySelector('h2+small')?.after(note);
  }
  const ret=document.createElement('button');
  ret.type='button';
  ret.className='to-months';
  ret.textContent='열두 달 한눈에 보기';
  ret.dataset.page=row.closest('.leaf').id.slice(1);
  target.querySelector('footer').before(ret);
 }
 if(marked.length){
  const jumps=document.createElement('div');
  jumps.className='month-jumps';
  const label=document.createElement('span');
  label.textContent='먼저 안부를 건넬 달';
  jumps.append(label);
  for(const row of marked){
   const button=document.createElement('button');
   button.dataset.page=row.dataset.page;
   button.textContent=row.querySelector('b').textContent+' ›';
   jumps.append(button);
  }
  toc.after(jumps);
 }
 const chapterStarts=new Map([...toc.querySelectorAll('.toc')].map((b,i)=>[b.dataset.page,i+1]));
 let currentChapter=0;
 pages.forEach((v,i)=>{
  const node=$('p'+(i+3));
  const n=chapterStarts.get(String(i+3));
  currentChapter=n||currentChapter;
  const key=node.firstElementChild;
  key.className='chapter-label';
  key.textContent=num(currentChapter)+'　·　'+v.group;
  if(n)node.classList.add('chapter-opening');
 });
 wireQuestions(birth);
 revealPages(book);
}
function build(report,expiresAtMs){
 const {edition,pages}=report||{};
 if(edition!==1||!Array.isArray(pages)||pages.length!==23)throw Error('리포트 지면을 불러오지 못했어요.');
 const expires=Number.isSafeInteger(expiresAtMs)?new Intl.DateTimeFormat('ko-KR',{dateStyle:'long',timeZone:'Asia/Seoul'}).format(expiresAtMs):'';
 const expiresLabel=expires?'<small>열람 기한 '+expires+'</small>':'';
 let last='',toc='';
 pages.forEach((v,i)=>{if(last!==v.group){toc+='<button class="toc" data-page="'+(i+3)+'"><span>'+v.group+'</span>'+num(i+3)+'</button>';last=v.group}});
 const wrap=(body,n,kind='')=>'<section class="leaf '+kind+'" id="p'+n+'">'+body+'<footer aria-label="'+n+'쪽">'+num(n)+'</footer></section>';
 book.innerHTML='<nav aria-label="리포트 도구"><button id="closeBook">‹ 돌아가기</button><button data-page="2">목차</button><button id="print">PDF 인쇄</button></nav>'+
 '<section class="cover" id="p1"><div class="cover-title"><small>택일소 · 은월의 사주 리포트</small><h1>은월의 귀인운</h1><p>내 곁에 남길 인연</p>'+expiresLabel+'</div></section>'+
 wrap('<small>은월의 귀인운 · '+(pages.length+2)+'쪽</small><h2>목차</h2><div class="book-contents">'+toc+'</div>'+art('river'),2,'contents-leaf')+
 pages.map((v,i)=>wrap('<small>'+v.group+'</small><h2>'+v.title+'</h2>'+v.html,i+3,i===pages.length-1?'closing-leaf':'')).join('');
 enhanceBook(pages);
 $('closeBook').onclick=()=>{book.replaceChildren();show('story')};
 $('print').onclick=()=>window.print();
}
book.onclick=e=>{const n=e.target.closest('[data-page]')?.dataset.page;if(n&&$('p'+n)){const page=$('p'+n);moveTo(page);page.tabIndex=-1;page.focus({preventScroll:true});}};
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
  start:requestIntake,
  resume(page){if(!book.hidden&&$(page)){resize();moveTo($(page));}},
  read(input,displayName='',timeLabel=''){
   window.dispatchEvent(new CustomEvent('eunwol:restore-intake',{detail:input}));
   read(input,false,displayName,timeLabel);
  },
  viewport(px){$('intake').style.setProperty('--entry-viewport',px+'px');},
  open(report,expiresAtMs){build(report,expiresAtMs);show('book')},
  clear(){book.replaceChildren();preview.replaceChildren();form.reset();window.dispatchEvent(new Event('eunwol:clear-intake'));show('story')}
 });
 host()?.setMode('story');
 resize();
}
