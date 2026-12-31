/* One directory for the public reports, free tools and the live consultation cards.
   All reading and checkout actions still go to their own application screens. */
(() => {
  'use strict';
  const directory=document.getElementById('homeDirectory');
  const menu=document.getElementById('siteMenu');
  const core=window.TaekilReadings;
  if(!core||!directory||!menu||!window.HTMLDialogElement?.prototype.showModal)return;

  const paths={
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
    close:'M5 5l14 14M19 5 5 19',
    bookmark:'M6 3h12a1 1 0 0 1 1 1v17l-7-4.8L5 21V4a1 1 0 0 1 1-1Z',
    arrow:'M4 12h16m-6-6 6 6-6 6',
    more:'m9 6 6 6-6 6',back:'m15 6-6 6 6 6',
    compare:'M3 4h6a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM15 4h6a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-6a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM5 8h2m10 0h2M5 11h2m10 0h2',
    calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18M8 14h1m3 0h1m3 0h1M8 17h1m3 0h1',
    book:'M12 6C8 4 5 4 2 5v14c3-1 6-1 10 1 4-2 7-2 10-1V5c-3-1-6-1-10 1Zm0 0v14',
    compass:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Zm-5-4-2.3 5.7L8 16l2.3-5.7L16 8Z',
    check:'m4.5 12 5 5 10-11',
    moon:'M17 17A10 10 0 0 1 7 4a9 9 0 1 0 13 12 10 10 0 0 1-3 1ZM16 3v7m-3.5-3.5h7',
    down:'m6 9 6 6 6-6',plus:'M12 4v16M4 12h16',
    chat:'M21 12a9 8 0 0 1-9 8 10 10 0 0 1-4-.8L3 21l1.5-4.6A7.5 7.5 0 0 1 3 12a9 8 0 0 1 18 0ZM8 10h8m-8 4h5'
  };
  const el=(tag,cls,text)=>{
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(text)node.textContent=text;
    return node;
  };
  function icon(name){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const line=document.createElementNS(svg.namespaceURI,'path');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    svg.classList.add('salon-icon');
    line.setAttribute('d',paths[name]);
    svg.append(line);
    return svg;
  }
  function button(cls,label,fn,mark,compact=false){
    const b=el('button',cls);
    b.type='button';
    if(mark)b.append(icon(mark));
    if(compact)b.setAttribute('aria-label',label);
    else b.append(el('span','',label));
    b.addEventListener('click',fn);
    return b;
  }
  function art(item){
    const pic=el('img','salon-art');
    pic.src=item.image;
    pic.alt='';
    pic.decoding='async';
    pic.loading='lazy';
    return pic;
  }
  const chats=[...directory.querySelectorAll('.directory-chat-mode a[data-story-topic]')].map(link=>{
    const key=link.dataset.storyTopic;
    const section=link.closest('section');
    const group=section.querySelector('.home-topic-label').textContent.trim();
    return {id:'chat-'+key,kind:'chat',route:link.hash.slice(1),image:link.querySelector('img').getAttribute('src'),
      title:link.querySelector('strong').textContent.trim(),guide:link.querySelector('.directory-card-copy > span').textContent.trim(),
      terms:(core.chatTerms[key]||'')+' '+group,group,question:core.chatQuestions[key]||section.querySelector('h3').textContent.trim()};
  });
  const items=[...core.reports,...core.free,...chats];
  const entry=id=>items.find(item=>item.id===id);
  const names={all:'전체',free:'무료',report:'리포트',chat:'채팅 상담'};
  const prices=item=>item.price.toLocaleString('ko-KR')+'원';
  function priced(node,book,prefix=''){
    // Same read-only wallet as the purchase screen. Don't request or reserve an order.
    window.TaekilReportCoupons?.previewPrice(node,book.price,prefix+'쿠폰가 {price}');
    return node;
  }
  const store=window.accountStore;
  const saveKey='taekilso_reading_pins_v1';
  let saved=[],marks={};
  function readSaved(){
    let data;
    try{data=JSON.parse(store.getItem(saveKey)||'[]');}catch{}
    ({ids:saved,marks}=core.sanitizeShelf(data,items));
  }
  readSaved();
  function save(ids,indices=marks){
    const shelf=core.sanitizeShelf({ids,marks:indices},items);
    if(ids.length)store.setItem(saveKey,JSON.stringify(shelf));
    else store.removeItem(saveKey);
    readSaved();
    return saved.join(',')===ids.join(',')&&JSON.stringify(marks)===JSON.stringify(shelf.marks);
  }
  function markSection(item,index,clear){
    readSaved();
    if(clear&&marks[item.id]!==index){setCount();return true;}
    const ids=saved.filter(id=>id!==item.id);
    if(!clear)ids.unshift(item.id);
    if(!save(ids,{...marks,[item.id]:index})){
      storageError();
      return false;
    }
    setCount();
    return true;
  }
  const root=el('dialog','salon');
  root.id='readingSalon';
  root.setAttribute('aria-labelledby','salon-title');
  const inner=el('div','salon-shell');
  const header=el('div','salon-head');
  const title=el('h2','salon-title');
  title.tabIndex=-1;
  title.id='salon-title';
  const back=button('salon-round','이전으로',()=>returnToList(),'back',true);
  const close=button('salon-round','닫기',()=>dismiss(),'close',true);
  header.append(back,title,close);
  const body=el('div','salon-body');
  const bottom=el('div','salon-bottom');
  const live=el('div','salon-announcement');
  live.setAttribute('role','status');
  const warning=el('div','salon-warning');
  warning.setAttribute('role','alert');
  function storageError(){
    warning.textContent='책갈피를 변경하지 못했어요. 브라우저 저장 설정을 확인해 주세요.';
  }
  inner.append(header,warning,body,bottom,live);
  root.append(inner);
  document.body.append(root);
  function updateReadingEdge(){
    const more=root.open&&!bottom.hidden&&body.scrollHeight-body.scrollTop-body.clientHeight>3;
    bottom.classList.toggle('has-more',more);
  }
  body.addEventListener('scroll',updateReadingEdge,{passive:true});
  if(window.ResizeObserver)new ResizeObserver(updateReadingEdge).observe(body);
  // WebKit can keep the layout viewport at full height when the keyboard is visible.
  const viewport=window.visualViewport;
  function fitKeyboard(){
    if(!root.open||!viewport)return;
    const space=Math.max(0,innerHeight-viewport.height-viewport.offsetTop);
    if(viewport.scale===1&&space>90){
      root.style.bottom=space+'px';
      root.style.maxHeight=viewport.height+'px';
    }else{
      root.style.removeProperty('bottom');
      root.style.removeProperty('max-height');
    }
  }
  const toolbar=document.querySelector('.nav-right');
  const readerSlot=el('div','salon-reader-slot');
  toolbar.querySelector('.site-menu-trigger').before(readerSlot);
  const searchBtn=button('salon-menu-action','풀이 검색',()=>open('find'),'search');
  const savedBtn=button('salon-menu-action','내 책갈피',()=>open('saved'),'bookmark');
  for(const btn of [searchBtn,savedBtn]){
    btn.setAttribute('aria-haspopup','dialog');
    btn.setAttribute('aria-controls',root.id);
  }
  function setCount(){
    warning.textContent='';
    savedBtn.classList.toggle('has-pins',saved.length>0);
    savedBtn.setAttribute('aria-label',saved.length?'내 책갈피 '+saved.length+'개':'내 책갈피');
    for(const b of document.querySelectorAll('[data-salon-pin]')){
      const on=saved.includes(b.dataset.salonPin);
      b.setAttribute('aria-pressed',String(on));
    }
  }

  let mode='',kind='all',query='',opener=null;
  const historyStack=[];
  let compass;
  let weekIndex=0,compareIds=['year','eunwol'];
  const closeMenu=()=>{if(menu.open)menu.querySelector('.site-menu-close').click();};
  function dismiss(){
    if(!root.open)return;
    root.close();
    viewport?.removeEventListener('resize',fitKeyboard);
    viewport?.removeEventListener('scroll',fitKeyboard);
    root.style.removeProperty('max-height');
    root.style.removeProperty('bottom');
    document.documentElement.classList.remove('salon-open');
    if(opener?.isConnected&&opener.getClientRects().length)opener.focus({preventScroll:true});
    opener=null;historyStack.length=0;
    body.replaceChildren();bottom.replaceChildren();live.textContent='';
    query='';mode='';
  }
  root.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
  root.addEventListener('click',e=>{
    if(e.target!==root)return;
    const r=root.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss();
  });
  window.addEventListener('popstate',dismiss);
  window.addEventListener('hashchange',dismiss);
  function open(target,filter='all',text=''){
    closeMenu();
    if(!root.open){
      opener=document.activeElement;
      document.documentElement.classList.add('salon-open');
      root.showModal();
      viewport?.addEventListener('resize',fitKeyboard);
      viewport?.addEventListener('scroll',fitKeyboard);
      fitKeyboard();
    }
    historyStack.length=0;
    kind=filter;query=text;weekIndex=0;
    draw(target);
    if(target==='find'&&filter==='all'&&!text&&matchMedia('(pointer:fine)').matches)body.querySelector('input')?.focus({preventScroll:true});
  }
  function subpage(target,focusId=''){
    historyStack.push({mode,scroll:body.scrollTop,focusId,section:[...body.querySelectorAll('details')].findIndex(n=>n.open)});
    draw(target);
  }
  function returnToList(){
    if(!historyStack.length)return dismiss();
    const {mode:prior,scroll,focusId,section}=historyStack.pop();
    draw(prior);
    const detail=body.querySelectorAll('details')[section];
    if(detail){detail.open=true;detail.querySelector('.salon-text')?.focus({preventScroll:true});}
    body.scrollTop=scroll;
    if(focusId)body.querySelector('[data-result="'+focusId+'"]')?.focus({preventScroll:true});
  }
  function draw(target){
    mode=target;
    title.textContent={find:'풀이 찾기',saved:'내 책갈피',compare:'리포트 비교',week:'일진 달력',guide:'고민별 길잡이',reader:'읽는 순서'}[target];
    back.hidden=!historyStack.length;
    root.dataset.page=target;
    body.replaceChildren();bottom.replaceChildren();live.textContent='';
    if(mode==='find')renderSearch();
    if(mode==='saved')renderSaved();
    if(mode==='compare')renderComparison();
    if(mode==='week')renderWeek();
    if(mode==='guide')renderGuide();
    if(mode==='reader')compass.render();
    bottom.hidden=!bottom.childElementCount;
    body.scrollTop=0;
    title.focus({preventScroll:true});
    setCount();
    updateReadingEdge();
  }
  const activate=id=>{
    const item=entry(id);
    if(!item)return;
    if(id==='week')return root.open?subpage('week',id):open('week');
    dismiss();
    if(id==='today')return openFortuneModal();
    if(id==='basic')return directory.querySelector('[data-open-basic-report]').click();
    if(id==='romance')return openSajuInsight('love');
    if(id==='calendar')return goTo('tool');
    if(id==='trial')return goTo('newyear-trial');
    if(id==='dream')return location.assign('/dream-guide/');
    if(id==='dates')return directory.querySelector('[data-direct-date-comparison]').click();
    goTo(item.route);
    if(id==='year')window.TaekilFocusAnnualExample?.();
  };
  function pin(item){
    const b=button('salon-pin',item.title+' 책갈피',()=>{
      readSaved();
      const removing=saved.includes(item.id);
      const chosen=removing?saved.filter(v=>v!==item.id):[item.id,...saved];
      if(!save(chosen)){storageError();return;}
      setCount();
      live.textContent=item.title+(removing?' 책갈피를 뺐어요.':'에 책갈피를 꽂았어요.');
      if(mode==='saved'){
        const pos=[...body.querySelectorAll('.salon-pin')].indexOf(b);
        const top=body.scrollTop;
        body.replaceChildren();bottom.replaceChildren();
        renderSaved();setCount();body.scrollTop=top;
        const pins=body.querySelectorAll('.salon-pin');
        (pins[Math.min(pos,pins.length-1)]||body.querySelector('button')||title).focus({preventScroll:true});
      }
    },'bookmark',true);
    b.dataset.salonPin=item.id;
    b.setAttribute('aria-pressed',String(saved.includes(item.id)));
    return b;
  }
  function row(item){
    const line=el('li','salon-row');
    const link=button('salon-result','',()=>activate(item.id));
    link.dataset.result=item.id;
    link.replaceChildren(art(item));
    const copy=el('span','salon-result-copy');
    const meta=item.kind==='report'?item.guide+' · '+prices(item):item.kind==='chat'?item.guide+' · 채팅 상담':'무료 풀이';
    const detail=el('small','',meta);
    if(item.kind==='report')priced(detail,item,item.guide+' · ');
    copy.append(detail,el('strong','',item.title),el('span','',item.question));
    link.append(copy);
    line.append(link,pin(item));
    if(mode==='saved'&&Number.isInteger(marks[item.id])&&compass){
      const index=marks[item.id];
      const resume=button('salon-resume',(index+1)+'번째 대목 이어 읽기',()=>{
        activate(item.id);
        compass.resume(item,index);
      },'book');
      resume.setAttribute('aria-label',item.title+' 미리보기 '+(index+1)+'번째 대목부터 이어 읽기');
      line.append(resume);
    }
    return line;
  }
  function listOf(rows){
    const list=el('ul','salon-list');
    list.append(...rows.map(row));
    return list;
  }
  function renderSaved(){
    if(!saved.length){
      const empty=el('div','salon-blank');
      empty.append(icon('bookmark'),el('h3','','다시 보고 싶은 풀이가 있나요?'),
        el('p','','풀이 목록에서 책갈피 모양을 누르면 여기에 모여요.'),
        button('salon-primary','풀이 찾아보기',()=>open('find','report')));
      body.append(empty);
    }else{
      const line=el('div','salon-section-line');
      const note=el('p','salon-note',store.owner()?'이 브라우저에서 내 계정으로만 보여요.':'로그인 전 책갈피는 이 탭에서만 보여요.');
      const clear=button('salon-text salon-clear-all','전체 삭제',()=>{
        line.replaceChildren(el('span','','책갈피를 모두 뺄까요?'),
          button('salon-text','취소',()=>draw('saved')),
          button('salon-text','삭제',()=>{if(save([]))draw('saved');else storageError();}));
        line.querySelector('button').focus();
      });
      line.append(el('h3','','저장한 풀이 '+saved.length),clear);
      body.append(note,line,listOf(saved.map(entry)));
    }
    const history=button('salon-link','구매한 리포트 보기',()=>{dismiss();openReportHistory();},'book');
    history.append(icon('more'));body.append(history);
  }
  function renderSearch(){
    const top=el('div','salon-search-block');
    const search=el('label','salon-search');
    const input=el('input');
    input.type='search';input.autocomplete='off';input.spellcheck=false;input.maxLength=50;
    input.setAttribute('aria-label','주제 또는 상담사 검색');
    input.placeholder='이직, 궁합, 도겸 등으로 검색';
    input.enterKeyHint='search';input.value=query;
    const clear=button('salon-clear','검색어 지우기',()=>{input.value='';filter();input.focus();},'close',true);
    search.append(icon('search'),input);
    const field=el('div','salon-field');field.append(search,clear);
    const nav=el('div','salon-tabs');
    nav.setAttribute('role','group');nav.setAttribute('aria-label','종류 선택');
    for(const [key,text] of Object.entries(names)){
      const tab=button('salon-tab',text,()=>{kind=key;filter();});
      tab.dataset.filter=key;nav.append(tab);
    }
    top.append(field,nav);
    const results=el('div','salon-results');
    const shortcuts=el('div','salon-shortcuts');
    shortcuts.append(button('salon-text','고민별 길잡이',()=>subpage('guide'),'compass'),
      button('salon-text','두 권 비교',()=>subpage('compare'),'compare'));
    body.append(top,shortcuts,results);
    function filter(){
      query=input.value;
      clear.hidden=!query;
      for(const b of nav.children)b.setAttribute('aria-pressed',String(b.dataset.filter===kind));
      const rows=core.find(items,query,kind);
      shortcuts.hidden=!!query.trim()||!['all','report'].includes(kind);
      live.textContent=rows.length+'개 검색 결과';
      results.replaceChildren();
      if(!rows.length){
        const other=kind!=='all'&&core.find(items,query).length;
        const empty=el('div','salon-blank');
        empty.append(icon('search'),el('h3','','일치하는 풀이가 없어요.'),
          el('p','',other?'다른 종류에 일치하는 결과가 있어요.':'짧은 단어나 상담사 이름으로 찾아보세요.'),
          button('salon-primary',other?'전체에서 검색':'전체 목록 보기',()=>{if(!other)input.value='';kind='all';filter();input.focus();}));
        results.append(empty);
      }else if(query.trim()&&rows.length===1&&rows[0].kind==='report'){
        const item=rows[0];
        const details=el('dl','salon-match');
        for(const [heading,text,showNote] of [['무료로 먼저 보기',item.preview,item.id==='year'],['전체 리포트',item.full,item.id!=='year']]){
          details.append(el('dt','',heading),el('dd','',text));
          if(showNote&&item.note)details.append(el('dd','salon-note',item.note));
        }
        if(['move','opening','dates'].includes(item.id))details.append(el('dd','salon-note',dateTerms));
        const compare=button('salon-link','다른 리포트와 비교',()=>{
          const pair=pairs.find(p=>p[2]===item.id||p[4]===item.id);
          const other=pair?(pair[2]===item.id?pair[4]:pair[2]):core.reports.find(r=>r.id!==item.id).id;
          compareIds=[item.id,other];
          subpage('compare',item.id);
        },'compare');
        compare.append(icon('more'));
        results.append(listOf(rows),details,compare);
      }else if(!query.trim()&&kind==='all'){
        for(const [group,caption] of [['report','사주 리포트'],['free','무료로 보는 풀이'],['chat','채팅 상담']]){
          const subset=rows.filter(r=>r.kind===group);
          results.append(el('h3','salon-group-name',caption+' · '+subset.length),listOf(subset));
        }
      }else if(kind==='chat'&&!query.trim()){
        const jump=el('nav','salon-categories');
        jump.setAttribute('aria-label','상담 주제');
        results.append(jump);
        for(const category of new Set(rows.map(item=>item.group))){
          const heading=el('h3','salon-group-name',category);
          heading.tabIndex=-1;
          const pick=button('salon-category',category.replace('중요한 결정을 앞두고','결정'),()=>{
            body.scrollTop+=heading.getBoundingClientRect().top-top.getBoundingClientRect().bottom;
            heading.focus({preventScroll:true});
          });
          jump.append(pick);
          results.append(heading,listOf(rows.filter(item=>item.group===category)));
        }
      }else results.append(listOf(rows));
      body.scrollTop=0;
    }
    input.addEventListener('input',filter);
    input.addEventListener('keydown',e=>{
      if(e.key==='Enter'&&!e.isComposing){e.preventDefault();input.blur();results.querySelector('button')?.focus({preventScroll:true});}
      if(e.key==='Escape'&&input.value){e.preventDefault();input.value='';filter();}
    });
    filter();
  }

  function comparePages(pair){
    if(!window.TaekilPurchaseFolios)return;
    const paper=el('section','salon-folios');
    let index=0;
    const counter=el('span');
    counter.setAttribute('aria-live','polite');
    const controls=el('div','salon-folio-controls');
    const previous=button('salon-round','이전 지면',()=>display(index-1),'back',true);
    const next=button('salon-round','다음 지면',()=>display(index+1),'more',true);
    controls.append(el('h3','','유료 지면 비교'),previous,counter,next);
    const plates=el('div','salon-pair');
    const note=el('p','salon-note','가상 인물로 작성한 예시예요.');
    paper.append(controls,plates,note);
    let pages;
    function display(n){
      // Extract only the public samples. The purchase gallery and its live reviews stay detached.
      if(!pages)pages=pair.map(x=>[...window.TaekilPurchaseFolios(core.folios[x.id]).querySelectorAll('li img')]);
      const length=Math.min(...pages.map(set=>set.length));
      if(!length){paper.hidden=true;return;}
      index=(n+length)%length;
      counter.textContent=(index+1)+' / '+length;
      plates.replaceChildren(...pages.map((set,i)=>{
        const picture=set[index];
        const frame=el('div');
        frame.setAttribute('role','group');
        frame.setAttribute('aria-label',pair[i].title);
        frame.append(picture);
        return frame;
      }));
    }
    let touch;
    plates.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null;},{passive:true});
    plates.addEventListener('touchend',e=>{
      if(!touch||!e.changedTouches.length)return;
      const dx=e.changedTouches[0].clientX-touch.clientX;
      if(Math.abs(dx)>42&&Math.abs(dx)>2*Math.abs(e.changedTouches[0].clientY-touch.clientY))display(index+(dx<0?1:-1));
      touch=null;
    },{passive:true});
    display(0);
    return paper;
  }
  const dateTerms='이사와 개업은 정밀 택일의 행사별 풀이예요. 1건권으로 한 행사의 후보일 2~5개를 비교해요.';
  function renderComparison(){
    const grid=el('div','salon-comparison');
    const head=el('div','salon-pair');
    const illustrations=el('div','salon-pair');
    const actions=el('div','salon-pair');
    const detail=el('div','salon-details');
    function update(){
      const pair=compareIds.map(entry);
      head.replaceChildren();illustrations.replaceChildren();actions.replaceChildren();detail.replaceChildren();
      pair.forEach((item,i)=>{
        const holder=el('label','salon-picker');
        const select=el('select');
        select.setAttribute('aria-label',(i?'두':'첫')+' 번째 리포트');
        for(const choice of core.reports){
          const option=new Option(choice.title,choice.id);
          option.disabled=choice.id===compareIds[1-i];
          select.add(option);
        }
        select.value=item.id;
        holder.append(select,icon('down'));head.append(holder);
        select.addEventListener('change',()=>{
          compareIds[i]=select.value;
          update();head.querySelectorAll('select')[i].focus({preventScroll:true});
          body.scrollTop=0;
          updateReadingEdge();
          live.textContent=compareIds.map(id=>entry(id).title).join(', ')+' 비교';
        });
        const pic=el('div','salon-plate');
        const caption=el('span','',item.guide);
        caption.append(priced(el('strong','',prices(item)),item));
        pic.append(art(item),caption,pin(item));illustrations.append(pic);
        const cta=button('salon-primary',item.title.replace('2027 ','')+' 보기',()=>activate(item.id));
        cta.setAttribute('aria-label',item.title+' 살펴보기');actions.append(cta);
      });
      const pages=comparePages(pair);
      for(const [field,label] of [['best','이럴 때 읽어보세요'],['preview','무료로 먼저 보기'],['full','전체 리포트']]){
        const row=el('div','salon-pair');
        const caption=el('h3','salon-criterion',label);
        if(pages&&field==='full'){
          const go=button('salon-goto-folios','지면 보기',()=>{
            body.scrollTop+=pages.getBoundingClientRect().top-head.getBoundingClientRect().bottom;
            pages.querySelector('button')?.focus({preventScroll:true});
          },'down');
          caption.append(go);
        }
        detail.append(caption,row);
        for(const book of pair){
          const p=el('p','',book[field]);
          if(book.note&&field===(book.id==='year'?'preview':'full'))p.append(el('small','',book.note));
          row.append(p);
        }
      }
      if(pair.some(book=>['move','opening','dates'].includes(book.id)))detail.append(el('p','salon-note',dateTerms));
      if(pages)detail.append(pages);
    }
    update();
    grid.append(head,illustrations,detail);
    body.append(grid,el('p','salon-note','한 번 결제하면 승인일부터 1년간 읽을 수 있어요. 할인 적용 전 가격이에요.'));
    bottom.append(actions);
  }

  const pairs=[
    ['내 연애 성향과 두 사람의 관계','내 연애 성향이 궁금해요','love','상대와의 차이가 궁금해요','pair'],
    ['다시 연락할 사람과 도움을 청할 사람','헤어진 뒤 연락을 고민해요','reunion','도움을 청할 사람이 궁금해요','eunwol'],
    ['일과 돈','일터를 옮길지 고민이에요','career','벌어도 돈이 남지 않아요','wealth'],
    ['날짜와 준비','이사할 날을 정하고 싶어요','move','개업 일정을 짜고 있어요','opening'],
    ['한 해와 중요한 날','한 해를 넓게 보고 싶어요','year','후보 날짜를 비교하고 싶어요','dates']
  ];
  function renderGuide(){
    const intro=el('div','salon-guide-intro');
    intro.append(el('h3','','지금 가장 마음에 걸리는 건 무엇인가요?'),
      el('p','','고민을 고르면 두 가지 풀이의 차이를 알려드려요.'));
    body.append(intro);
    for(const [label,a,idA,b,idB] of pairs){
      const section=el('details','salon-question');
      const summary=el('summary');
      summary.append(el('span','',label),icon('down'));
      section.append(summary);
      for(const [copy,id] of [[a,idA],[b,idB]]){
        const item=entry(id);
        const option=button('salon-guide-pick','',()=>activate(id));
        const text=el('span');
        text.append(el('small','',copy),el('strong','',item.title),el('span','',item.full));
        option.replaceChildren(art(item),text,icon('more'));
        section.append(option);
      }
      section.append(button('salon-text','무료 범위와 가격 비교',()=>{
        compareIds=[idA,idB];
        subpage('compare');
      },'compare'));
      section.addEventListener('toggle',()=>{
        if(!section.open)return;
        for(const sibling of body.querySelectorAll('details[open]'))if(sibling!==section)sibling.open=false;
        requestAnimationFrame(()=>{
          if(!section.open||!section.isConnected)return;
          const diff=section.getBoundingClientRect().bottom-body.getBoundingClientRect().bottom;
          if(diff>0)body.scrollTop+=Math.min(diff+12,section.getBoundingClientRect().top-body.getBoundingClientRect().top);
        });
      });
      body.append(section);
    }
    const free=button('salon-link','무료 풀이만 둘러보기',()=>open('find','free'),'moon');
    free.append(icon('more'));body.append(free);
  }

  // These are non-personal prompts for the ten day stems, not a ranking of lucky dates.
  const stemNotes={
    갑:['첫발','어디서 시작할지 정하는 날','보류해 둔 일 하나를 골라, 첫 단계를 달력에 적어 보세요. 끝내는 날보다 시작할 시간을 먼저 정해요.'],
    을:['연결','작은 계기를 만드는 날','배우고 싶은 일이 있다면 먼저 해 본 사람에게 한 가지 물어보세요. 막연한 부탁보다 구체적인 질문이 좋아요.'],
    병:['표현','내가 한 일을 보여주는 날','공들인 일 하나를 꺼내 처음과 지금을 나란히 놓아 보세요. 달라진 점을 한 문장으로 전해 보세요.'],
    정:['온기','마음을 한 사람에게 전하는 날','고마웠던 순간을 한 장면만 떠올려 보세요. “그때 그 말 덕분에 마음이 놓였어”처럼 작게 표현해 보세요.'],
    무:['중심','하나를 남기고 덜어내는 날','겹친 일정 중 내가 직접 해야 하는 일을 골라 보세요. 다른 사람과 나눌 수 있는 일은 오늘 미리 조율해요.'],
    기:['돌봄','익숙한 자리를 다듬는 날','자주 쓰는 자리 한 곳을 정리해 보세요. 매일 찾는 물건 하나만 제자리에 놓아도 내일이 편해져요.'],
    경:['결정','선택의 기준을 세우는 날','두 선택의 장점보다 포기하기 어려운 조건부터 적어 보세요. 그 조건을 지킬 수 있는 쪽부터 살펴요.'],
    신:['점검','작은 차이를 읽는 날','보내기 전 날짜와 수량을 한 번 더 대조해 보세요. 상대가 다르게 이해할 표현은 짧게 고쳐요.'],
    임:['여백','다른 방법을 들어보는 날','늘 같은 곳에서 막힌다면 동료가 그 일을 하는 순서를 물어보세요. 내 방식과 다른 한 단계만 찾아봐요.'],
    계:['정리','흩어진 생각을 모으는 날','다음 주에도 떠올리고 싶은 생각을 한 줄 남겨 보세요. 늦은 시간에 떠오른 결론은 아침에 다시 읽어요.']
  };
  const seasons={목:['나무','assets/reading-annual-example-blossom.webp'],화:['불','assets/almanac-lantern.webp'],토:['흙','assets/annual-overview-dawn-2027.webp'],금:['쇠','assets/free-date-sphere.jpg'],수:['물','assets/reading-annual-example-moonlight.webp']};
  // The exported postcard contains a public date and two sentences only.
  // Birth fields, profile data and the personal pillar explanation stay off the canvas.
  function installPostcard(){
    const result=document.getElementById('fortuneResult');
    if(!result||!HTMLCanvasElement.prototype.toBlob)return;
    const dateText=key=>key.split('-').map(Number).join(' . ');
    const serif='"Annual Maru Buri", Batang, "AppleMyungjo", "Noto Serif KR", serif';
    const sans='-apple-system, "Malgun Gothic", sans-serif';
    function wrap(ctx,text,max){
      const lines=[''];
      for(const word of text.split(/\s+/)){
        const line=lines.at(-1);
        const joined=line?line+' '+word:word;
        if(ctx.measureText(joined).width<=max)lines[lines.length-1]=joined;
        else if(!line)return null;
        else lines.push(word);
      }
      if(lines.some(l=>ctx.measureText(l).width>max))return null;
      return lines;
    }
    function write(ctx,text,top,size,space,maxLines,family){
      let lines;
      do{
        ctx.font='600 '+size+'px '+family;
        lines=wrap(ctx,text,900);
        if(lines&&lines.length<=maxLines)break;
        size-=2;
      }while(size>20);
      if(!lines||lines.length>maxLines)throw new Error('text too long');
      lines.forEach((s,i)=>ctx.fillText(s,90,top+i*space));
    }
    function compose(pic,key,heading,category,advice){
      const canvas=el('canvas');
      canvas.width=1080;canvas.height=1350;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#1e1a20';ctx.fillRect(0,0,1080,1350);
      if(pic.naturalWidth){
        const scale=Math.max(1080/pic.naturalWidth,780/pic.naturalHeight);
        const w=pic.naturalWidth*scale,h=pic.naturalHeight*scale;
        ctx.drawImage(pic,(1080-w)/2,(780-h)/2,w,h);
      }
      const shade=ctx.createLinearGradient(0,0,0,780);
      shade.addColorStop(0,'rgba(19,13,22,.72)');shade.addColorStop(.32,'rgba(19,13,22,.03)');
      shade.addColorStop(.5,'rgba(26,21,30,.36)');shade.addColorStop(.7,'rgba(30,26,32,.92)');
      shade.addColorStop(1,'#1e1a20');
      ctx.fillStyle=shade;ctx.fillRect(0,0,1080,780);
      ctx.fillStyle='#fff5e6';ctx.font='600 36px '+sans;
      ctx.fillText(dateText(key),90,116);ctx.textAlign='right';ctx.fillText('오늘의 운세',990,116);
      ctx.textAlign='left';
      write(ctx,heading,578,72,99,3,serif);
      ctx.fillStyle='#eaca96';ctx.font='600 41px '+sans;ctx.fillText(category,90,887);
      ctx.fillStyle='#fff6ed';write(ctx,advice,970,45,68,4,sans);
      ctx.fillStyle='#b49670';ctx.fillRect(90,1220,900,2);
      ctx.fillStyle='#eaca96';ctx.font='600 42px '+serif;ctx.fillText('택일소',90,1300);
      return canvas;
    }
    function mount(){
      const paper=result.querySelector('.fortune-result');
      if(!paper||paper.querySelector('.salon-postcard'))return;
      const heading=paper.querySelector('.daily-headline')?.textContent;
      const task=paper.querySelector('.daily-picks p')?.textContent;
      if(!task||!heading)return;
      const key=getKstDateKey();
      const {element}=window.TaekilAlmanacDay(key);
      const choices=[['오늘 해볼 일',task],...[...paper.querySelectorAll('.daily-areas dt')].map(dt=>[dt.textContent,dt.nextElementSibling.textContent])];
      const panel=el('details','salon-postcard');
      const trigger=el('summary');
      trigger.append(icon('bookmark'),el('span','','오늘의 조언 한 장 저장하기'),icon('down'));
      const rail=el('div','postcard-topics');
      rail.setAttribute('role','group');rail.setAttribute('aria-label','저장할 조언');
      const preview=el('div','postcard-preview');
      let latest=0;
      const image=new Image();
      const action=el('a','postcard-download','이미지 저장');
      action.download='taekilso-'+key+'.png';
      const status=el('p','postcard-tip','생년월일과 사주 정보는 이미지에 들어가지 않아요.');
      status.setAttribute('role','status');
      function show(i){
        const rev=++latest;
        const [topic,advice]=choices[i];
        rail.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
        action.removeAttribute('href');action.hidden=true;
        preview.replaceChildren(el('p','','이미지를 준비하고 있어요.'));
        function paintCard(){
          if(rev!==latest||!panel.isConnected)return;
          try{
            const canvas=compose(image,key,heading,topic,advice);
            const png=el('img');
            png.alt=[heading,topic,advice].join('. ');
            // A data URL stays local and also supports long-press saving in mobile webviews.
            action.href=png.src=canvas.toDataURL('image/png');
            action.hidden=false;
            preview.replaceChildren(png);
            status.textContent='생년월일은 담지 않았어요. 휴대폰에서는 이미지를 길게 눌러 저장할 수도 있어요.';
          }catch{
            preview.replaceChildren(el('p','',advice));
            status.textContent='이 브라우저에서는 이미지 저장이 어려워요. 위 문장을 길게 눌러 복사해 주세요.';
          }
        }
        if(!image.getAttribute('src')){
          image.onload=image.onerror=paintCard;
          image.src=seasons[element][1];
        }else if(image.complete)paintCard();
        else image.onload=image.onerror=paintCard;
      }
      choices.forEach(([title],i)=>rail.append(button('postcard-topic',title,()=>show(i))));
      panel.append(trigger,rail,preview,action,status);
      panel.addEventListener('toggle',()=>{
        if(panel.open&&!latest)show(0);
        if(panel.open)trigger.scrollIntoView({block:'start',behavior:'instant'});
      });
      paper.append(panel);
    }
    new MutationObserver(mount).observe(result,{childList:true});
  }
  installPostcard();
  function renderWeek(){
    const keys=core.weekKeys(getKstDateKey());
    const days=keys.map(window.TaekilAlmanacDay);
    const label=d=>(d.today.getMonth()+1)+'월 '+d.today.getDate()+'일';
    const range=el('p','salon-range',label(days[0])+' – '+label(days[6]));
    const rail=el('div','salon-week');
    rail.setAttribute('role','group');rail.setAttribute('aria-label','오늘부터 일주일');
    const scene=el('div','salon-day-scene');
    const read=el('div','salon-day-reading');
    read.setAttribute('aria-live','polite');
    function select(i){
      weekIndex=i;
      const day=days[i];
      Array.from(rail.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
      const [focus,heading,tip]=stemNotes[day.ganji[0]];
      const [name,image]=seasons[day.element];
      scene.replaceChildren(art({image}),el('small','',label(day)+' · '+name+'의 기운'),el('strong','',day.ganji+'일'));
      read.replaceChildren(el('div','salon-day-key',focus),el('h3','',heading),el('p','',tip));
    }
    for(const [index,d] of days.entries()){
      const weekday='일월화수목금토'[d.today.getDay()];
      const b=button('salon-week-day',label(d)+' '+weekday+'요일 '+d.ganji+'일',()=>select(index),null,true);
      b.append(el('span','',!index?'오늘':weekday),el('b','',String(d.today.getDate())),el('small','',d.element));
      rail.append(b);
    }
    select(weekIndex);
    body.append(range,rail,scene,read,el('p','salon-note','한국 날짜의 일진을 기준으로 읽는 짧은 제안이에요. 내 생년월일은 반영하지 않아요.'));
    bottom.append(button('salon-primary','내 사주로 오늘 운세 보기',()=>activate('today')));
  }
  document.addEventListener('taekilso:almanacChanged',()=>{
    if(root.open&&mode==='week'){weekIndex=0;draw('week');}
  });
  const syncSaved=()=>{
    readSaved();setCount();
    if(mode==='saved')draw('saved');
    if(mode==='reader')bottom.querySelector('.compass-mark')?.dispatchEvent(new Event('salon:sync'));
  };
  window.addEventListener('storage',e=>{if(!e.key||e.key===store.key(saveKey))syncSaved();});
  let shelfOwner=store.owner();
  window.addEventListener('taekilso:authChanged',()=>{
    const owner=store.owner();
    if(owner!==shelfOwner){
      shelfOwner=owner;
      dismiss();
      compareIds=['year','eunwol'];
    }
    syncSaved();
  });
  window.addEventListener('pageshow',syncSaved);

  // The public shelf is separate from the advertising, checkout and intake screens.
  function shortcuts(cls){
    const links=el('nav',cls);
    links.setAttribute('aria-label','풀이 바로가기');
    links.append(button('salon-quick','일진 달력',()=>open('week'),'calendar'),
      button('salon-quick','고민별 추천',()=>open('guide'),'compass'),
      button('salon-quick','리포트 비교',()=>open('compare'),'compare'),
      button('salon-quick','내 리포트',()=>{closeMenu();openReportHistory();},'book'));
    return links;
  }
  const menuReports=menu.querySelector('#siteMenuReadings').closest('section');
  function organizeLibrary(){
    const library=document.getElementById('view-history');
    const reports=library?.querySelector('#historyReportsPanel');
    const summary=library?.querySelector('.history-summary-grid');
    const header=library?.querySelector('.hero-inner');
    if(!reports||!summary||!header)return;
    const heading=header.querySelector('h1');
    heading.textContent='내 보관함';
    const savedLink=button('salon-bookshelf','책갈피',()=>open('saved'),'bookmark');
    heading.after(savedLink);
    const tabData=[
      ['Ai','상담','historyAiCount'],['Reports','리포트'],['Search','택일 기록','historySearchCount'],['Vault','사주','historyVaultCount']
    ];
    for(const [key,title,countId] of tabData){
      const tab=document.getElementById('historyTab'+key);
      if(!tab)continue;
      const full=tab.textContent;
      tab.textContent=title;
      tab.setAttribute('title',full);
      const count=countId&&document.getElementById(countId);
      if(!count)continue;
      const badge=el('span','salon-amount');
      tab.append(badge);
      const update=()=>{
        const n=Number(count.textContent);
        badge.textContent=n>99?'99+':String(n);
        badge.hidden=!(n>0);
      };
      new MutationObserver(update).observe(count,{childList:true,characterData:true,subtree:true});
      update();
    }
    const note=el('div','salon-library-note');
    const help=el('p');
    const signIn=button('salon-sign-in','로그인',()=>document.getElementById('authNavBtn')?.click(),'more');
    const explain=()=>{
      const signed=!!store?.owner();
      help.textContent=signed?'리포트 종류를 선택하면 이 계정에서 이용한 내역을 확인할 수 있어요.':'결제나 쿠폰 등록에 쓴 계정으로 로그인해 주세요.';
      signIn.hidden=signed;
    };
    explain();
    window.addEventListener('taekilso:authChanged',explain);
    window.addEventListener('pageshow',explain);
    note.append(help,signIn);
    reports.prepend(note);
    const covers={
      seohwaLibraryTitle:'love',savedAnnualReportTitle:'year',eunwolLibraryTitle:'eunwol',
      relationshipLibraryTitle:'pair',dateReportLibraryTitle:'dates'
    };
    for(const head of reports.querySelectorAll('.history-report-header')){
      const title=head.querySelector('h2');
      const key=covers[title?.id];
      const load=head.querySelector('button');
      if(!key||!load)continue;
      const pic=art(entry(key));
      head.prepend(pic);
      head.classList.add('salon-shelf-book');
      load.setAttribute('title',load.textContent.trim());
      head.append(icon('more'));
    }
    const emptyAction=library.querySelector('#historyEmpty button');
    if(emptyAction)emptyAction.onclick=()=>goTo('tool');
    const line=el('details','salon-library-help');
    const caption=el('summary','','리포트가 보이지 않나요?');
    caption.append(icon('down'));line.append(caption,
      el('p','','결제할 때 사용한 카카오 또는 구글 계정인지 확인해 주세요. 쿠폰으로 연 리포트도 쿠폰을 쓴 계정에서 확인할 수 있어요.'),
      el('p','','담원의 이사 날짜 비교와 기윤의 개업 준비는 ‘정밀 택일 리포트’에서 찾아보세요.'),
      el('p','','직접 저장한 웹툰은 위의 책갈피에서, 상담사와 나눈 대화는 상담 탭에서 이어 볼 수 있어요.'),
      button('salon-support','1:1 문의하기',()=>goTo('support'),'more'));
    reports.append(line);
    library.classList.add('salon-library');
  }
  organizeLibrary();
  const destinations=menuReports.querySelector('.site-menu-links');
  const compactHome=directory.querySelector('.daily-opening');
  compactHome.after(shortcuts('salon-quick-row'));
  const topMenu=el('div','salon-menu-tools');
  topMenu.append(searchBtn,savedBtn);
  menu.querySelector('.site-menu-account').after(topMenu);
  const extra=el('section','site-menu-group salon-menu-free');
  function allOf(filter){
    const link=button('salon-more','전체 보기',()=>open('find',filter));
    link.setAttribute('aria-label',({free:'무료 풀이',report:'사주 리포트',chat:'채팅 상담'})[filter]+' 전체 보기');
    return link;
  }
  const freeHeading=el('header','site-menu-section-head');
  freeHeading.append(el('h3','','무료 풀이'),allOf('free'));
  menuReports.querySelector('.site-menu-section-head a')?.replaceWith(allOf('report'));
  menu.querySelector('#siteMenuChat + a')?.replaceWith(allOf('chat'));
  extra.append(freeHeading);
  const freeList=el('div','site-menu-links');
  for(const id of ['today','week','basic','romance','trial','dream']){
    const item=entry(id);
    const link=id==='basic'?menu.querySelector('[data-menu-basic-report]'):button('',id==='trial'?'신년운세 한 달':item.title,()=>{closeMenu();activate(id);});
    freeList.append(link);
  }
  extra.append(freeList);
  menuReports.before(extra);
  const yearLink=destinations.querySelector('[data-menu-route="newyear-example"]');
  const pairLink=destinations.querySelector('[data-menu-route="relationship-report"]');
  pairLink.textContent='두 사람 궁합';
  for(const book of core.reports){
    if(book.id==='year'){destinations.append(yearLink);continue;}
    if(book.id==='pair'){destinations.append(pairLink);continue;}
    const jump=button('',book.title,()=>{closeMenu();activate(book.id);});
    if(!['dates','year'].includes(book.id))jump.dataset.menuRoute=book.route;
    destinations.append(jump);
  }
  menuReports.append(button('salon-menu-compare','두 권 비교하기',()=>open('compare'),'compare'));
  const profileLink=button('salon-menu-history','구매한 리포트',()=>{closeMenu();openReportHistory();},'book');
  menuReports.append(profileLink);
  menu.classList.add('salon-menu');
  for(const [id,type] of [['directoryFeaturedTitle','free'],['directoryTopicsTitle','report'],['directoryServicesTitle','dates'],['directoryChatTitle','chat']]){
    const h=document.getElementById(id);
    const compare=type==='dates';
    const link=button('salon-more',compare?'비교하기':'전체 보기',()=>{
      if(compare){compareIds=['dates','move'];open('compare');}
      else open('find',type);
    });
    link.setAttribute('aria-label',h.textContent.trim()+' '+link.textContent);link.append(icon('more'));
    const line=el('div','salon-heading-row');h.before(line);line.append(h,link);
  }
  // The same catalogue drives the comparison screen, home and report introductions.
  function showReadingScope(){
    const paths=directory.querySelector('.shelf-paths');
    if(paths)paths.append(button('shelf-more','다른 고민으로 찾기',()=>open('guide'),'compass'));
    const byRoute=new Map(core.reports.map(book=>[book.route,book]));
    const freeLabel=book=>book.id==='year'?'세 달 예시':book.id==='pair'?'기본 궁합':
      ['dates','move','opening'].includes(book.id)?'두 날짜 비교':'첫 장';
    for(const link of directory.querySelectorAll('.cover-volume a,.directory-character,.directory-paid-tool')){
      const book=byRoute.get(link.hash.slice(1));
      const caption=link.querySelector('.cover-caption,.directory-character-copy,.directory-feature-copy');
      if(!book||!caption||caption.querySelector('.shelf-scope'))continue;
      const label=freeLabel(book)+' 무료';
      const tag=el('span','shelf-scope');
      const compact=link.classList.contains('directory-paid-tool');
      const amount=el('span','','전체 '+prices(book));
      tag.append(el('b','',compact?'기본 무료':label),amount);
      caption.append(tag);
      if(link.hasAttribute('aria-label')){
        amount.dataset.shelfTitle=link.getAttribute('aria-label')+' · '+label;
        link.setAttribute('aria-label',amount.dataset.shelfTitle+' · '+amount.textContent);
      }
      priced(amount,book);
    }
    const placements={
      pair:'.relationship-hero-actions',move:'.moving-date-intro .hero-actions',
      opening:'.opening-cover .opening-actions',dates:'.tool-date-hero .hero-copy'
    };
    for(const book of core.reports){
      if(['eunwol','year'].includes(book.id))continue;
      const view=document.getElementById('view-'+book.route);
      const target=view?.querySelector(placements[book.id]||'.serial-hero .consultation-story-actions');
      if(!target)continue;
      const paid=placements[book.id]?(book.id==='pair'?'관계 리포트':'정밀 비교'):'본편·상담 3회';
      const free=placements[book.id]?freeLabel(book)+' 무료':'로그인 없이 첫 장 무료';
      const prefix=free+' · '+paid+' ';
      target.after(priced(el('span','story-scope',prefix+prices(book)),book,prefix));
    }
  }
  showReadingScope();
  directory.classList.add('salon-home');
  if(window.TaekilReadingCompass){
    compass=window.TaekilReadingCompass({
      readerSlot,button,el,body,bottom,open,dismiss,root,markSection,markFor:id=>marks[id],
      active:()=>root.open&&mode==='reader',reports:core.reports
    });
  }
  setCount();
})();
