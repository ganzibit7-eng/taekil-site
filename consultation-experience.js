/* Reading tools and device-local annotations. Existing account/cloud history remains authoritative. */
(()=>{'use strict';
 const core=window.TaekilExperienceCore,store=window.accountStore;
 const KEY='taekilso_reading_library_v1';
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;};
 const btn=(text,fn,cls)=>{const b=el('button',text,cls);b.type='button';b.addEventListener('click',fn);return b;};
 const read=()=>{const data=core.parse(store.getItem(KEY));data.saved=Array.isArray(data.saved)?data.saved.filter(x=>x&&typeof x.id==='string'&&typeof x.text==='string').slice(0,50):[];if(!data.notes||typeof data.notes!=='object'||Array.isArray(data.notes))data.notes={};if(!data.positions||typeof data.positions!=='object'||Array.isArray(data.positions))data.positions={};return data;};
 const write=data=>{store.setItem(KEY,JSON.stringify(data));return store.getItem(KEY)===JSON.stringify(data);};
 const announce=text=>typeof showToast==='function'&&showToast(text);
 const token=()=>store.snapshot();
 const consultant=id=>window.TaekilConsultationPersonas.get(id);
 function editNote(container,key,title){
  const captured=token(),label=el('label',title),input=el('textarea');input.maxLength=1000;input.rows=3;input.placeholder='내가 확인한 상황과 앞으로 할 일을 적어두세요.';label.append(input);input.value=read().notes?.[key]||'';
  const status=el('span',null,'reading-muted');status.setAttribute('role','status');
  const save=btn('메모 저장',()=>{if(!store.current(captured)||!captured.owner)return;const data=read();data.notes={...data.notes,[key]:input.value.slice(0,1000)};if(!input.value.trim())delete data.notes[key];status.textContent=write(data)?'이 기기에 저장했어요.':'저장 공간을 확인해 주세요.';});
  const remove=btn('메모 지우기',()=>{if(!store.current(captured)||!captured.owner)return;const data=read();if(data.notes)delete data.notes[key];if(write(data)){input.value='';status.textContent='메모를 지웠어요.';}});
  container.append(label,save,remove,status);
 }
 function decorate(element,text){
  if(!element||!text||element.querySelector('.reading-answer-body'))return;
  const body=el('div',null,'reading-answer-body');while(element.firstChild)body.append(element.firstChild);element.append(body);
  // Use the existing answer, never invent an AI summary or trim its content.
  const boundary=[...body.childNodes].find(n=>n.nodeType===1&&(n.matches?.('.ai-chat-heading,hr')||n.tagName==='BR'));
  if(boundary&&boundary!==body.firstChild){const lead=el('div',null,'reading-answer-lead');while(body.firstChild&&body.firstChild!==boundary)lead.append(body.firstChild);while(body.firstChild?.nodeName==='BR')body.firstChild.remove();body.prepend(lead);}
 }
 function saveControl(element,text,evidence){
  if(!element||!text||element.querySelector('.reading-save')||!store.owner())return;
  const captured=token(),conversation=window.__aiConversationId,id=core.hash(conversation+'|'+text);
  const consultantId=consultant(window.__aiConsultantId).id;
  const history=window.__aiChatHistory||[],at=history.findIndex(x=>x.role==='assistant'&&x.content===text),question=at>0?history[at-1].content:'';
  const details=core.normalizeEvidence(evidence);
  const b=btn('',()=>{if(!store.current(captured))return;const data=read(),rows=Array.isArray(data.saved)?data.saved:[],exists=rows.some(x=>x.id===id);data.saved=exists?rows.filter(x=>x.id!==id):[{id,conversation,consultantId,question:String(question).slice(0,500),text:String(text).slice(0,12000),...(details.length?{evidence:details}:{}),at:Date.now()},...rows].slice(0,50);if(write(data)){sync();renderLibrary();announce(exists?'저장한 답변에서 해제했어요.':'이 기기의 상담 보관함에 저장했어요.');}else announce('저장 공간을 확인해 주세요.');},'reading-save');
  const sync=()=>{const yes=(read().saved||[]).some(x=>x.id===id);b.textContent=yes?'저장됨 · 해제':'답변 저장';b.setAttribute('aria-pressed',String(yes));};sync();element.append(b);
 }
 const profile=document.querySelector('#view-profile .pf-support'),library=el('section',null,'reading-library pf-panel');library.id='consultationLibrary';profile?.after(library);
 function addConversationNote(container,id){
  const note=el('details',null,'reading-conversation-note');
  note.append(el('summary','내 메모'));
  note.addEventListener('toggle',()=>{
   if(note.open&&!note.querySelector('textarea'))editNote(note,'chat:'+id,'상담을 읽고 남기는 내 메모');
  });
  container.append(note);
 }
 function attachHistoryNotes(host,records){
  Array.from(host.children).forEach((row,index)=>addConversationNote(row,records[index].id));
 }
 function recentConversation(){
  const records=typeof getAiConversationStore==='function'?getAiConversationStore():[];
  return records.reduce((latest,row)=>!latest||Number(row.updatedAtMs||0)>Number(latest.updatedAtMs||0)?row:latest,null);
 }
 function renderLibrary(){
  const keepSavedOpen=library.querySelector('.reading-saved-list')?.open===true;
  library.replaceChildren(el('h2','나의 상담 보관함'));
  if(!store.owner()){library.append(el('p','로그인하면 내 상담 기록을 확인할 수 있어요.'));return;}
  const rec=recentConversation();
  library.append(el('p','최근 상담','reading-muted'));
  if(rec){const row=el('div',null,'reading-library-row');const advisor=consultant(rec.consultantId);row.dataset.recordId=rec.id;row.dataset.updatedAt=String(rec.updatedAtMs);row.append(el('span',advisor.name+' 상담','reading-consultant'),btn(rec.title||'지난 상담 이어가기',()=>resumeAiConversation(rec.id)),el('small',new Date(rec.updatedAtMs).toLocaleDateString('ko-KR')));addConversationNote(row,rec.id);library.append(row);}
  else library.append(el('p','첫 상담을 마치면 이곳에서 이어갈 수 있어요.','reading-muted'));
  const links=el('div',null,'reading-library-links');links.append(btn('전체 보관함',()=>{goTo('history');switchHistoryTab('ai');}),btn('내 신년 리포트',()=>openNewyearConsultation()));library.append(links);
  const saved=el('details',null,'reading-saved-list'),items=read().saved,captured=token();
  saved.append(el('summary','저장한 답변 '+items.length+'개'));
  function showSaved(){
   if(!saved.open||!saved.isConnected||!store.current(captured))return;
   saved.removeEventListener('toggle',showSaved);
   for(const item of items){
    const row=el('article'),answer=el('div',null,'reading-saved-text'),advisor=consultant(item.consultantId);
    answer.innerHTML=formatAiReply(item.text);
    if(item.evidence?.length)window.dispatchEvent(new CustomEvent('taekilso:consultationEvidence',{detail:{element:answer,evidence:item.evidence}}));
    row.append(el('span',advisor.name+' 상담','reading-consultant'),el('h3',item.question||'저장한 답변'),answer,
     btn('저장 해제',()=>{if(!store.current(captured))return;const data=read();data.saved=data.saved.filter(x=>x.id!==item.id);write(data);renderLibrary();}));
    saved.append(row);
   }
  }
  saved.addEventListener('toggle',showSaved);
  library.append(saved,el('p','상담 기록은 기존 계정 보관함과 연결됩니다. 저장한 답변·메모·읽던 위치는 이 브라우저의 현재 계정에만 보관되며, 상담에 자동으로 사용되지 않습니다.','reading-muted'));
  saved.open=keepSavedOpen;
 }
 if(profile){
  const profileView=document.getElementById('view-profile');
  new MutationObserver(()=>{
   if(!profileView.classList.contains('visible'))return;
   const captured=token();
   renderLibrary();
   if(!captured.owner)return;
   syncAiConversationHistoryFromCloud().then(()=>{
    if(!profileView.classList.contains('visible')||!store.current(captured))return;
    const latest=recentConversation(),row=library.querySelector('.reading-library-row');
    if(latest?row?.dataset.recordId!==latest.id||row.dataset.updatedAt!==String(latest.updatedAtMs):row)renderLibrary();
   });
  }).observe(profileView,{attributes:true,attributeFilter:['class']});
 }
 const panel=document.getElementById('aiChatPanel'),stage=document.querySelector('.ai-chat-stage');
 const toolbar=el('div',null,'reading-toolbar'),focus=btn('읽기에 집중',()=>{const on=!stage.classList.contains('reading-focus');stage.classList.toggle('reading-focus',on);focus.setAttribute('aria-pressed',String(on));focus.textContent=on?'배경과 함께 보기':'읽기에 집중';window.dispatchEvent(new Event('taekilso:readingMode'));});focus.setAttribute('aria-pressed','false');
 let size=17;try{size=Number(localStorage.getItem('taekilso_reading_font'))===19?19:17;}catch(_){}
 const font=btn('글자 크게',()=>{size=size===17?19:17;applyFont();try{localStorage.setItem('taekilso_reading_font',String(size));}catch(_){} });
 function applyFont(){document.documentElement.style.setProperty('--consultation-reading-size',size+'px');font.textContent=size===19?'기본 글자':'글자 크게';font.setAttribute('aria-pressed',String(size===19));}applyFont();toolbar.append(focus,font);panel?.querySelector('.consultation-chat-meta')?.append(toolbar);
 function clearFailure(){document.querySelectorAll('.reading-failure').forEach(n=>n.remove());}
 if(panel)new MutationObserver(()=>{if(panel.style.display==='flex')return;stage.classList.remove('reading-focus');focus.setAttribute('aria-pressed','false');focus.textContent='읽기에 집중';window.dispatchEvent(new Event('taekilso:readingMode'));}).observe(panel,{attributes:true,attributeFilter:['style']});
 function failure(message,question){
  clearFailure();const captured=token(),conversation=window.__aiConversationId,box=el('div',null,'ai-chat-msg system-note reading-failure');box.setAttribute('role','status');box.append(el('p',question,'reading-failed-question'),el('p',message));
  box.append(btn('다시 보내기',()=>{if(!store.current(captured)||conversation!==window.__aiConversationId)return;const input=document.getElementById('aiChatInput'),send=document.getElementById('aiChatSendBtn');if(send.disabled)return;if(input.value.trim()&&input.value.trim()!==question){announce('입력 중인 질문이 있어요. 내용을 확인한 뒤 전송해 주세요.');input.focus();return;}input.value=question;input.dispatchEvent(new Event('input',{bubbles:true}));sendAiChatMessage();}));document.getElementById('aiChatWindow')?.append(box);
 }
 function report(content,data,ask){
  if(!store.owner())return;const captured=token(),key='year:'+core.hash(JSON.stringify([data.profile,data.report.overview]));
  const sections=[...content.querySelectorAll('[data-newyear-section]')];
  if(data.access)sections.forEach(section=>{
   if(!section.matches('.annual-report-overview,.newyear-areas,.newyear-months'))return;
   const title=section.querySelector('h2').textContent;
   const leaves=section.querySelectorAll(':scope > .annual-report-area-grid > .annual-report-area,:scope > .annual-report-quarter > .annual-report-month');
   const lastLeaf=leaves[leaves.length-1]||section;
   const month=Number(lastLeaf.dataset.reportMonth);
   const part=month?month+'월':lastLeaf.dataset.annualField||title;
   const clue=lastLeaf.querySelector('.annual-practice p,.annual-field-action p,.annual-month-lead,p')?.textContent?.trim();
   const excerpt=clue&&clue.length<=140?' “'+clue+'”라는 대목이 궁금해요.':'';
   lastLeaf.append(btn('이 부분을 연우에게 물어보기',()=>{
     if(store.current(captured))ask('신년 리포트의 「'+part+'」을 읽었어요.'+excerpt+' 먼저 정할 것과 기다릴 것을 짚어 주세요.');
   },'reading-report-ask'));
  });
  const note=el('details',null,'reading-report-note');note.append(el('summary','올해의 실천 메모'));editNote(note,key,'내가 선택한 계획');content.append(note,el('p',data.access?'메모와 읽던 위치는 이 기기에 저장됩니다. 이어 묻기를 누르면 질문을 미리 작성해요. 전송 전 일반 상담 잔여 횟수를 확인하세요.':'메모와 읽던 위치는 이 기기에 저장됩니다.','reading-muted'));

  // Pagination moves headings and creates continuation sheets. Bind to the final leaves.
  return ()=>trackAnnualReading(content,captured,key);
 }
 function trackAnnualReading(content,captured,key){
  window.__readingReportEvents?.abort();
  const events=new AbortController(),{signal}=events;
  window.__readingReportEvents=events;
  const book=content.querySelector('.annual-manuscript');
  const nav=book.querySelector('.newyear-report-contents');
  const pages=new Map();
  let field=0,previous;
  for(const leaf of book.querySelectorAll('.edition-leaf')){
   if(leaf===nav)continue;
   const heading=leaf.querySelector('h2,h3,.edition-continuation-label');
   if(!heading)continue;
   const page=Number(leaf.querySelector(':scope > .edition-page-number')?.textContent);
   if(leaf.classList.contains('edition-leaf-continuation')){
    if(previous){
     previous={...previous,leaf,heading,page,offset:previous.offset+1};
     pages.set(leaf,previous);
    }
    continue;
   }
   const section=leaf.closest('[data-newyear-section]')?.dataset.newyearSection;
   const month=Number(leaf.dataset.reportMonth)||null;
   const area=leaf.matches('.annual-report-area')?++field:null;
   const part=section!==undefined?Number(section):leaf.matches('.annual-pair')?'pair':leaf.matches('.annual-letter')?'letter':'guide';
   const label=month?month+'월 풀이':area?leaf.querySelector('h3').textContent:
    part==='guide'?'사주 읽는 법':part==='pair'?'두 달 비교':heading.textContent;
   previous={section:part,month,field:area,offset:0,leaf,heading,page,label};
   pages.set(leaf,previous);
  }
  const saved=read().positions[key];
  const matches=saved?[...pages.values()].filter(p=>p.section===saved.section&&
   p.month===(saved.month??null)&&(!saved.field||p.field===saved.field)):[];
  // A different screen width may have fewer pages in the same chapter.
  let current=matches.find(p=>p.offset===(saved?.offset||0))||matches[0];
  const valid=()=>!signal.aborted&&nav.isConnected&&store.current(captured);
  const resume=btn('',()=>{
   if(!valid()||!current)return;
   const target=current.heading;
   target.tabIndex=-1;
   target.focus({preventScroll:true});
   target.scrollIntoView({block:'start',behavior:'instant'});
  },'annual-report-resume');
  const marker=el('div',null,'annual-reading-marker');
  nav.querySelector('h3').after(marker);
  function refresh(){
   if(!current){
    marker.textContent='이 기기에서 읽던 쪽을 기억해요.';
    return;
   }
   const short=current.label==='분야별로 먼저 살펴볼 시기'?'분야별 시기':current.label;
   const label=short.length>10?'읽던 곳':short;
   resume.textContent=label+' 이어 읽기 · '+current.page+'쪽';
   resume.setAttribute('aria-label',current.label+' 이어 읽기, '+current.page+'쪽');
   if(!resume.isConnected)marker.replaceChildren(resume);
  }
  refresh();
  function remember(p){
   if(!p||p===current||!valid())return;
   // Browsing a quarter should not move the bookmark off the month being read.
   if(current?.month&&p.leaf.matches('.annual-calendar-leaf'))return;
   current=p;refresh();
   const {section,month,field,offset}=p;
   const value=read();
   value.positions[key]={section,month,field,offset};
   write(value);
  }
  let interacted=false,timer;
  for(const event of ['wheel','touchstart','keydown','pointerdown']){
   content.addEventListener(event,()=>{interacted=true;},{signal,passive:true});
  }
  book.addEventListener('focusin',event=>{
   if(!event.target.matches('h2,h3,.edition-continuation-label'))return;
   interacted=true;
   remember(pages.get(event.target.closest('.edition-leaf')));
  },{signal});
  // Wait until scrolling settles. Flying back to the contents must not
  // replace the reader's bookmark with every intervening page.
  function settled(){
   if(!valid()||!book.closest('#view-newyear.visible.has-report'))return;
   const y=Math.max(100,innerHeight*.32);
   for(const [leaf,p] of pages){
    const rect=leaf.getBoundingClientRect();
    if(rect.top>y)break;
    if(rect.bottom>=y){remember(p);break;}
   }
  }
  document.addEventListener('scroll',event=>{
   if(!interacted||!(event.target===document||event.target.contains?.(book)))return;
   clearTimeout(timer);
   timer=setTimeout(settled,240);
  },{signal,capture:true,passive:true});
  const cleanup=()=>{if(!valid())events.abort();};
  const lifecycle=new MutationObserver(cleanup);
  lifecycle.observe(content,{childList:true});
  window.addEventListener('taekilso:authChanged',cleanup,{signal});
  signal.addEventListener('abort',()=>{
   clearTimeout(timer);
   lifecycle.disconnect();
  },{once:true});
  return current?.month;
 }
 function removeConversation(id){const data=read();data.saved=(data.saved||[]).filter(x=>x.conversation!==id);if(data.notes)delete data.notes['chat:'+id];write(data);renderLibrary();}
 window.TaekilExperience={attachHistoryNotes,decorate,saveControl,failure,clearFailure,report,removeConversation};
 const chatWindow=document.getElementById('aiChatWindow');
 if(chatWindow)new MutationObserver(()=>{const typing=chatWindow.querySelector('.ai-chat-typing');if(!typing||typing.dataset.readingClock)return;typing.dataset.readingClock='true';const started=Date.now(),line=el('small','답변을 작성 중입니다.','reading-muted');typing.append(line);const timer=setInterval(()=>{if(!typing.isConnected){clearInterval(timer);return;}line.textContent='답변 작성 중 · '+Math.floor((Date.now()-started)/1000)+'초 경과';},1000);}).observe(chatWindow,{childList:true});
 window.addEventListener('taekilso:authChanged',()=>{library.replaceChildren();clearFailure();renderLibrary();});
 renderLibrary();
})();
