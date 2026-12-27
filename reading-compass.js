/* In-page index of published preview sections. Does not inspect personal readings. */
'use strict';
window.TaekilReadingCompass = ({readerSlot,button,el,body,bottom,open,dismiss,root,active,reports,markSection,markFor})=>{
  const bar=readerSlot.closest('.topbar');
  const scopes=[
    ['year','#view-newyear.annual-public-preview'],
    ...['love','wealth','career','reunion'].map(key=>[key,'#view-topic-'+key+'.report-story-landing']),
    ['pair','#view-relationship-report.has-service-story'],['move','#view-moving.has-service-story'],
    ['opening','#view-opening.has-service-story'],['eunwol','#view-eunwol']
  ].map(([key,selector])=>({item:reports.find(x=>x.id===key),selector,view:document.querySelector(selector.split('.')[0])}));
  const byView=new Map(scopes.filter(x=>x.view).map(x=>[x.view,x]));
  let current,dirty=false,scrollFrame=0,lastJump=null;
  const trigger=button('compass-trigger','목차',()=>{
    refresh();
    if(!current)return;
    // Measure before the modal locks the page and changes sticky positioning.
    current.fraction=progress();
    current.selected=0;
    current.marks.forEach(({node},i)=>{if(relative(current,node)<80)current.selected=i;});
    if(current.fraction===1)current.selected=current.marks.length-1;
    // Several headings can share the same last scroll position on a tall screen.
    if(lastJump&&(Math.abs(position(current)-lastJump.y)<2||atSharedEnd(current))){
      const index=current.marks.findIndex(m=>m.node===lastJump.node);
      if(index>=0&&relative(current,lastJump.node)>=-2&&relative(current,lastJump.node)<innerHeight)current.selected=index;
    }
    open('reader');
  },'book');
  trigger.setAttribute('aria-haspopup','dialog');
  trigger.setAttribute('aria-controls',root.id);
  const line=el('div','compass-progress');
  line.setAttribute('aria-hidden','true');
  const ink=el('i');
  line.append(ink);
  const visible=node=>!!node?.getClientRects().length;
  const clean=node=>node.innerText.trim().replace(/\s*\n+\s*/g,' · ').replace(/\s+/g,' ');

  function contents({item,view}){
    const marks=[];
    const frame=item.id==='eunwol'?view.querySelector('iframe'):null;
    const area=frame?frame.contentDocument?.querySelector('#story:not([hidden])'):view;
    if(!visible(area)||!visible(view))return;
    const add=(node,title,group)=>{
      if(visible(node)&&!marks.some(m=>m.node===node))marks.push({node,title:title||clean(node),group});
    };
    if(item.id==='year'){
      add(view.querySelector('.annual-paper-heading'),'처음으로','무료 예시');
      for(const n of view.querySelectorAll('.annual-case-section h4,.postcard-winter h4'))add(n,'','엽서 한 장의 계절');
      for(const n of view.querySelectorAll('.annual-sample-spread:not(.annual-access-sheet) > h3,.annual-sample-month > h3,.month-reading-leaf > h4'))add(n,'','연우의 해설');
      add(view.querySelector('.annual-access-sheet h3'),'내 사주로 이어서 읽기','다음 이야기');
      add(view.querySelector('.annual-purchase-choices h2'),'열두 달 리포트 안내','다음 이야기');
    }else if(frame){
      for(const n of area.querySelectorAll('h1,h2,h3'))add(n,'','은월의 이야기');
    }else{
      const first=area.querySelector('.serial-scene');
      if(!visible(first))return;
      add(area.querySelector('h1'),'','이야기');
      for(const n of area.querySelectorAll('.serial-time'))add(n,'','이야기');
      const more=[
        '.consultation-report-comparison h2','.consultation-story-example h2','.story-first-reading h2',
        '.consultation-report-outline h2','.paid-page-sample > h3','.moving-report-intro > h2',
        '.moving-editorial > h3','.moving-edition-note > h3','.opening-editorial > h2',
        '.opening-edition-preview > h2','.opening-next > h2'
      ];
      for(const n of area.querySelectorAll(more.join(',')))add(n,'','풀이 미리보기');
    }
    if(marks.length<2)return;
    const box=view.querySelector('.newyear-shell');
    const scroll=box&&/auto|scroll/.test(getComputedStyle(box).overflowY)?box:window;
    return {item,view,marks,scroll,frame};
  }
  const offset=({scroll})=>scroll===window?Math.max(0,bar.getBoundingClientRect().bottom):scroll.getBoundingClientRect().top;
  const position=({scroll})=>scroll===window?window.scrollY:scroll.scrollTop;
  const relative=(state,node)=>node.getBoundingClientRect().top+(state.frame?.getBoundingClientRect().top||0)-offset(state);
  function atSharedEnd(state){
    if(!lastJump||progress()!==1||!visible(lastJump.node))return false;
    const y=relative(state,lastJump.node);
    return y>=-2&&y<innerHeight-offset(state);
  }
  function progress(){
    const scroller=current.scroll===window?document.scrollingElement:current.scroll;
    const range=scroller.scrollHeight-scroller.clientHeight;
    if(range<1)return 0;
    const y=position(current);
    return y>=range-1?1:Math.max(0,y/range);
  }
  function update(){
    scrollFrame=0;
    if(current){
      if(lastJump&&Math.abs(position(current)-lastJump.y)>=2&&!atSharedEnd(current))lastJump=null;
      ink.style.transform='scaleX('+progress()+')';
    }
  }
  function paint(){
    if(!scrollFrame)scrollFrame=requestAnimationFrame(update);
  }
  function jump(state,index){
    dismiss();
    const mark=state.marks[index];
    if(!visible(mark.node)||!visible(state.view))return;
    const top=index===0?0:Math.max(0,position(state)+relative(state,mark.node)-16);
    state.scroll.scrollTo({top,behavior:'instant'});
    const heading=mark.node;
    if(!heading.hasAttribute('tabindex')){
      heading.tabIndex=-1;
      heading.addEventListener('blur',()=>heading.removeAttribute('tabindex'),{once:true});
    }
    heading.focus({preventScroll:true});
    // Focusing an element in a tall iframe can also move the parent on iOS.
    if(state.frame)state.scroll.scrollTo({top,behavior:'instant'});
    lastJump={node:heading,y:position(state)};
    paint();
  }
  function render(){
    const state=current;
    if(!state)return;
    const {marks,item,selected}=state;
    const head=el('div','compass-head');
    const cover=el('img');
    cover.src=item.image;cover.alt='';
    const info=el('div');
    info.append(el('h3','',item.title),el('p','','미리보기 · '+Math.round(state.fraction*100)+'% 지점'));
    const mark=button('compass-mark','여기 저장',()=>{
      if(markSection(item,selected,mark.getAttribute('aria-pressed')==='true'))syncMark();
    },'bookmark');
    const syncMark=()=>{
      const saved=markFor(item.id);
      mark.setAttribute('aria-pressed',String(saved===selected));
      mark.querySelector('span').textContent=saved===selected?'저장 해제':'여기 저장';
      body.querySelectorAll('.compass-link').forEach((link,i)=>{
        link.querySelector('.compass-saved')?.remove();
        if(i===saved&&i!==selected)link.append(el('small','compass-now compass-saved','책갈피'));
      });
    };
    mark.addEventListener('salon:sync',syncMark);
    mark.setAttribute('aria-live','polite');
    head.append(cover,info);body.append(head);
    let group='';
    marks.forEach(({group:name,title},i)=>{
      if(group!==name){group=name;body.append(el('h3','compass-group',group));}
      const link=button('compass-link',title,()=>jump(state,i));
      link.prepend(el('small','',String(i+1).padStart(2,'0')));
      if(i===selected){
        link.setAttribute('aria-current','location');
        link.append(el('small','compass-now','현재'));
      }
      body.append(link);
    });
    const links=el('div','compass-controls');
    const prev=button('salon-text','이전 대목',()=>jump(state,selected-1),'back');
    const next=button('salon-text','다음 대목',()=>jump(state,selected+1),'more');
    prev.disabled=selected===0;
    next.disabled=selected===marks.length-1;
    links.append(prev,mark,next);bottom.append(links);
    syncMark();
    requestAnimationFrame(()=>{
      if(!active())return;
      const now=body.querySelector('[aria-current]');
      if(now){
        const rect=now.getBoundingClientRect();
        if(rect.bottom>body.getBoundingClientRect().bottom)body.scrollTop+=rect.top-body.getBoundingClientRect().top-body.clientHeight*.44;
      }
    });
  }
  function refresh(){
    dirty=false;
    const scope=scopes.find(({view,selector})=>view?.matches(selector+'.visible'));
    const next=scope&&contents(scope);
    if(current?.view!==next?.view){
      lastJump=null;
      if(active())dismiss();
    }
    if(current?.scroll!==next?.scroll){
      current?.scroll.removeEventListener('scroll',paint);
      next?.scroll.addEventListener('scroll',paint,{passive:true});
    }
    current=next;
    if(!next){trigger.remove();line.remove();return;}
    if(!trigger.isConnected){readerSlot.append(trigger);bar.append(line);}
    paint();
  }
  function schedule(){
    if(!dirty){dirty=true;requestAnimationFrame(refresh);}
  }
  // Observe only route roots. Card animations and video progress never trigger a scan.
  const observer=new MutationObserver(entries=>{
    if(entries.some(({target,type})=>type==='attributes'||target.classList.contains('visible')))schedule();
  });
  for(const view of byView.keys()){
    observer.observe(view,{attributes:true,attributeFilter:['class','data-reader'],childList:true});
    view.querySelector('iframe')?.addEventListener('load',schedule);
  }
  window.addEventListener('resize',schedule);
  window.addEventListener('hashchange',schedule);
  window.addEventListener('pageshow',schedule);
  window.addEventListener('taekilso:authChanged',schedule);
  schedule();
  function resume(item,index){
    // Only explicit resume can jump. Let asynchronous story mounts and fonts settle,
    // and abandon the request if the reader starts navigating independently.
    const start=performance.now();
    let returningToStory=false;
    const abort=new AbortController();
    const stop=()=>abort.abort();
    for(const name of ['pointerdown','wheel','keydown','popstate','taekilso:authChanged']){
      window.addEventListener(name,stop,{once:true,passive:true,signal:abort.signal});
    }
    function attempt(){
      if(abort.signal.aborted)return;
      if(performance.now()-start>5500){stop();return;}
      const scope=scopes.find(x=>x.item.id===item.id);
      if(!scope?.view?.classList.contains('visible')){stop();return;}
      // The embedded reader survives a route change. Only a deliberate bookmark
      // jump should leave an open first chapter for its public story.
      if(item.id==='eunwol'&&!returningToStory&&['preview','demo','book'].includes(scope.view.dataset.reader)){
        const back=scope.view.querySelector('iframe')?.contentDocument?.querySelector('#back:not([hidden])');
        if(back){
          returningToStory=true;
          back.click();
          requestAnimationFrame(attempt);
          return;
        }
      }
      const state=scope.view.matches(scope.selector)?contents(scope):null;
      if(!state?.marks[index]||state.frame&&(
        state.view.dataset.reader!=='story'||state.frame.contentDocument.readyState!=='complete'||
        state.frame.getBoundingClientRect().height<state.marks[index].node.getBoundingClientRect().bottom
      )){
        setTimeout(attempt,100);
        return;
      }
      stop();
      jump(state,index);
    }
    requestAnimationFrame(()=>requestAnimationFrame(attempt));
  }
  return {render,resume};
};
