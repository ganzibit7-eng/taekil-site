// Private source and public projection are separate. Only publish after opt-in and review.
(() => {
  const node=(tag,text)=>{
    const element=document.createElement(tag);
    if(text)element.textContent=text;
    return element;
  };
  const topics={eunwol:'귀인운',newyear:'2027 신년운세',seohwa:'연애',dogyeom:'재물운',mujin:'직업·이직',ijun:'재회',relationship:'두 사람 관계',moving:'이사',opening:'개업 준비',date:'정밀 택일'};
  const previewRoutes={
    newyear:'newyear-example',seohwa:'topic-love',dogyeom:'topic-wealth',mujin:'topic-career',
    ijun:'topic-reunion',relationship:'relationship-report',moving:'moving',opening:'opening',date:'tool',eunwol:'eunwol'
  };
  function refs(key,topic){
    const notice=name=>db.collection('reviewBoards').doc(name).collection('notices').doc(key);
    return {copy:db.collection('reviewCopies').doc(key),link:db.collection('reviewLinks').doc(key),
      notices:[notice('all'),notice(topic)]};
  }
  const changed=new EventTarget();
  function removePublished(tx,previous){
    if(!previous?.publication)return;
    const {copy,link,notices}=refs(previous.publication,previous.topic);
    for(const ref of [copy,...notices,link])tx.delete(ref);
  }
  function state(value){
    if(!value?.consent)return '비공개';
    if(value.decision==='approved')return '공개 중';
    return value.decision?'보류 · '+value.decision:'검토 대기';
  }
  function safeAlias(displayName){
    const name=String(displayName||'').trim();
    return /^[가-힣a-zA-Z].+/u.test(name)&&!name.includes('@')?name[0]+'••':'익명';
  }
  function topicFor(kind,record){
    return kind==='date'?({'이사':'moving','개업':'opening'}[record.report.event]||'date'):kind;
  }
  function mount(host,kind,record) {
    const uid=typeof firebaseAuthUser!=='undefined'&&firebaseAuthUser?.uid;
    const id=kind==='newyear'?'2027':record?.id;
    if(!uid || record?.adminPreview || !record?.report || host.querySelector('.book-review'))return;
    if(kind==='newyear' ? record.status!=='ready'||record.year!==2027 : !/^[a-f0-9]{64}$/.test(id))return;
    const root=node('details');
    root.className='book-review';
    const handle=node('summary','리포트 리뷰 남기기');
    const status=node('div');
    status.setAttribute('role','status');
    root.append(handle,status);
    root.dataset.topic=topicFor(kind,record);
    host.append(root);
    let loaded=false,busy=false,revision=0;
    const current=()=>root.isConnected&&firebaseAuthUser?.uid===uid&&window.firebase?.auth?.().currentUser?.uid===uid;
    const ref=()=>db.collection('users').doc(uid).collection('reportReviews').doc(kind+'_'+id);
    const form=node('form');
    const topic=root.dataset.topic;
    const masked=safeAlias(firebaseAuthUser.displayName||(typeof kakaoProfile!=='undefined'&&kakaoProfile?.nickname)||'');
    const disclosure=node('p','이름, 연락처, 생년월일은 적지 마세요.');
    const fields=node('div');
    fields.className='review-public-options';
    fields.append(node('p','공개를 선택하면 운영자 확인 후 홈과 해당 리포트에 ‘'+masked+' 님’으로 표시돼요. 별점과 글, 리포트명, 공개 연월을 누구나 볼 수 있어요. 언제든 공개를 철회할 수 있어요.'));
    const hint=node('p','후기는 서비스 개선을 위해 삭제 또는 탈퇴 시까지 보관해요. 비공개로 보내도 불이익은 없어요.');
    const stars=node('fieldset');
    stars.append(node('legend','나의 별점'));
    const labels=['매우 아쉬워요','아쉬워요','보통이에요','좋아요','매우 좋아요'];
    const ratingLabel=node('span','별점을 선택해 주세요');
    const radios=labels.map((label,index)=>{
      const option=node('label');
      const input=node('input');
      input.type='radio';
      input.name='rating';
      input.value=String(index+1);
      input.required=true;
      input.setAttribute('aria-label',input.value+'점 · '+label);
      input.addEventListener('change',()=>rate(index+1));
      option.append(input,node('span','★'));
      stars.append(option);
      return input;
    });
    function rate(value){
      radios.forEach((input,i)=>{
        input.checked=i+1===value;
        input.parentElement.classList.toggle('filled',i<value);
      });
      ratingLabel.textContent=value?value+'점 · '+labels[value-1]:'별점을 선택해 주세요';
    }
    const label=node('label','리포트를 읽고 어떤 생각이 드셨나요?');
    const text=node('textarea');
    text.rows=4;text.required=true;text.maxLength=500;
    text.placeholder='어떤 풀이를 다시 읽어 보고 싶으신가요? 이유도 함께 들려주세요.';
    const count=node('small');
    const recount=()=>{count.textContent=text.value.length+' / 500';};
    text.addEventListener('input',recount);
    label.append(text,count);
    const save=node('button','공개 동의하고 등록');
    save.type='button';
    save.className='review-publish';
    const keep=node('button','비공개로 보내기');
    keep.className='review-private';
    keep.type='button';
    const remove=node('button','삭제');
    remove.type='button';
    const cancel=node('button','취소');
    cancel.type='button';
    const actions=node('div');
    actions.className='book-review-actions';
    actions.append(save,keep,remove,cancel);
    form.append(stars,ratingLabel,label,disclosure,fields,hint,actions);
    function confirmDelete(on){
      cancel.hidden=!on;
      remove.textContent=on?'리뷰 삭제 확정':'삭제';
      save.hidden=keep.hidden=on;
      if(on)status.textContent='삭제한 리뷰는 복원할 수 없어요.';
      else status.textContent='';
    }
    function show(value){
      revision=value?.revision||0;
      handle.textContent=revision?'내 리뷰 · '+state(value):'리포트 리뷰 남기기';
      save.textContent=revision?'공개 동의하고 수정':'공개 동의하고 등록';
      keep.textContent=value?.consent?'공개 철회하고 비공개로 저장':revision?'비공개로 수정':'비공개로 보내기';
      remove.hidden=!revision;
      confirmDelete(false);
      text.value=value?.text||'';recount();rate(value?.rating||0);
      root.insertBefore(form,status);
      loaded=true;
    }
    root.addEventListener('toggle',async()=>{
      if(!root.open||busy||loaded||!current())return;
      busy=true;
      status.textContent='내 리뷰를 확인하고 있어요.';
      try{
        const snapshot=await ref().get({source:'server'});
        if(current())show(snapshot.data());
      }catch{
        if(current())status.textContent='리뷰를 불러오지 못했어요. 연결을 확인한 뒤 접었다가 다시 열어 주세요.';
      }finally{busy=false;}
    });
    async function change(deleting,consented=false){
      if(busy||!current()||!loaded)return;
      if(!deleting&&!form.reportValidity())return;
      const value={kind,topic,consent:consented,alias:consented?masked:'익명',
        reportId:id,rating:Number(form.elements.rating.value),text:text.value.trim(),revision:revision+1};
      if(!deleting&&(!value.text||!value.rating)){
        status.textContent='별점과 리뷰 내용을 모두 입력해 주세요.';return;
      }
      busy=true;
      for(const control of form.elements)control.disabled=true;
      status.textContent=deleting?'삭제하고 있어요.':'저장하고 있어요.';
      try{
        const target=ref();
        await db.runTransaction(async tx=>{
          const previous=(await tx.get(target)).data();
          if(!current()||(previous?.revision||0)!==revision)throw Error('STALE_REVIEW');
          removePublished(tx,previous);
          if(deleting)tx.delete(target);
          else tx.set(target,{...value,updatedAt:firebase.firestore.FieldValue.serverTimestamp()});
        });
        if(!current())return;
        changed.dispatchEvent(new Event('refresh'));
        show(deleting?null:value);
        status.textContent=deleting?'리뷰를 삭제했어요.':consented?'리뷰를 저장했어요. 운영자 검토 후 공개돼요.':'리뷰를 저장했어요. 비공개로 보관돼요.';
      }catch(error){
        if(current())status.textContent=error.message==='STALE_REVIEW'?
          '다른 화면에서 리뷰가 바뀌었어요. 작성한 글을 복사하고 리포트를 다시 열어 주세요.':
          '처리하지 못했어요. 로그인과 연결 상태를 확인하고 다시 시도해 주세요.';
      }finally{
        for(const control of form.elements)control.disabled=false;
        busy=false;
      }
    }
    form.addEventListener('submit',event=>event.preventDefault());
    save.addEventListener('click',()=>change(false,true));
    keep.addEventListener('click',()=>change(false,false));
    remove.addEventListener('click',()=>cancel.hidden?confirmDelete(true):change(true));
    cancel.addEventListener('click',()=>confirmDelete(false));
  }
  function action(label,click){
    const button=node('button',label);
    button.type='button';
    button.addEventListener('click',click);
    return button;
  }
  function dated(timestamp,publicView){
    return timestamp?.toDate?.().toLocaleDateString('ko-KR',{year:'numeric',month:'long',...(!publicView&&{day:'numeric'}),timeZone:'Asia/Seoul'})||'';
  }
  function entry(data,date,publicView=false,link=false){
    const piece=node(link?'a':'article');
    piece.className='review-entry';
    const top=node('header');
    const score=node('span','★ '+data.rating+' / 5');
    score.setAttribute('aria-label','5점 만점에 '+data.rating+'점');
    top.append(node('strong',topics[data.topic]+' 리포트'),score);
    const author=node('small',data.alias+' 님  ·  '+dated(date,publicView));
    piece.append(top,author);
    piece.append(node('p',data.text));
    return piece;
  }

  function adminQueue(){
    const fold=document.getElementById('adminFoldReviews');
    if(!fold)return;
    const output=fold.querySelector('.admin-fold-body');
    const view=document.getElementById('view-admin');
    let turn=0,queueOwner=null;
    function active(){
      return view.classList.contains('visible')&&fold.classList.contains('open')&&
        typeof isAdmin==='function'&&isAdmin();
    }
    function refresh(){
      const ticket=++turn;
      output.replaceChildren();
      queueOwner=active()?firebaseAuthUser.uid:null;
      if(!queueOwner)return;
      const valid=()=>ticket===turn&&active()&&firebaseAuthUser.uid===queueOwner;
      const head=node('div');
      head.className='review-admin-top';
      head.append(node('strong','리포트 이용 후기'),action('새로고침',refresh));
      const guide=node('p','별점과 관계없이 같은 기준으로 검토해 주세요. 개인정보가 담겼다면 보류하세요.');
      const list=node('div');
      const message=node('p');
      message.setAttribute('role','status');
      const next=action('다음 리뷰 보기',load);
      output.append(head,guide,list,message,next);
      let cursor=null;
      async function load(){
        next.hidden=true;
        message.textContent='리뷰를 확인하고 있어요.';
        try{
          let query=db.collectionGroup('reportReviews').orderBy('updatedAt','desc').limit(20);
          if(cursor)query=query.startAfter(cursor);
          const page=await query.get({source:'server'});
          if(!valid())return;
          for(const doc of page.docs)list.append(reviewRow(doc,valid));
          cursor=page.docs.at(-1);
          next.hidden=page.size<20;
          message.textContent=list.children.length?'':'아직 남겨진 리뷰가 없어요.';
        }catch{
          if(valid())message.textContent='목록을 불러오지 못했어요. 연결을 확인한 뒤 새로고침해 주세요.';
        }
      }
      load();
    }
    const sync=()=>{if(queueOwner!==(active()?firebaseAuthUser.uid:null))refresh();};
    const watch=new MutationObserver(sync);
    for(const el of [view,fold])watch.observe(el,{attributes:true,attributeFilter:['class']});
    window.addEventListener('pageshow',sync);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync();});
    sync();
  }
  function reviewRow(snapshot,valid){
    const source=snapshot.data(),target=snapshot.ref;
    const row=entry(source,source.updatedAt);
    row.prepend(node('b',state(source)));
    if(!source.consent)return row;
    const options=node('select');
    options.setAttribute('aria-label','게시 결정');
    for(const value of ['결정 선택','승인 후 공개','확인 중','개인정보 포함','광고 또는 도배','욕설 또는 비방','리포트와 무관']){
      if(value==='승인 후 공개'&&source.publication)continue;
      options.append(node('option',value));
    }
    const status=node('p');
    status.setAttribute('role','status');
    const controls=node('div');
    controls.className='review-choices';
    const save=action('결정 적용',async()=>{
      if(save.disabled||!options.selectedIndex||!valid())return;
      const applying=options.value==='승인 후 공개';
      const decision=applying?'approved':options.value;
      const publication=applying?db.collection('reviewCopies').doc().id:'';
      options.disabled=save.disabled=true;
      status.textContent='저장하고 있어요.';
      try{
        await db.runTransaction(async tx=>{
          const snap=await tx.get(target);
          const latest=snap.data();
          if(!valid()||!latest||latest.consent!==true||latest.publication!==source.publication||
             latest.decision!==source.decision||latest.revision!==source.revision||
             String(latest.updatedAt)!==String(source.updatedAt)||
             ['text','alias','rating','topic'].some(key=>latest[key]!==source[key]))throw Error('CHANGED');
          removePublished(tx,source);
          if(applying){
            const {copy,link,notices}=refs(publication,source.topic);
            const {alias,topic,rating,text}=source;
            tx.set(link,{uid:target.parent.parent.id,review:target.id});
            tx.set(copy,{alias,topic,rating,text});
            for(const ref of notices)tx.set(ref,{at:firebase.firestore.FieldValue.serverTimestamp()});
          }
          tx.update(target,{publication,decision});
        });
        changed.dispatchEvent(new Event('refresh'));
        if(valid()){
          controls.remove();
          row.firstElementChild.textContent=state({consent:true,decision});
          status.textContent=applying?'공개했어요.':'비공개로 보류했어요.';
        }
      }catch(error){
        status.textContent=error.message==='CHANGED'?'리뷰가 변경됐어요. 새로고침 후 다시 확인하세요.':'적용하지 못했어요. 새로고침 후 다시 확인하세요.';
      }
    });
    save.disabled=true;
    options.onchange=()=>{save.disabled=!options.selectedIndex;save.textContent=options.value==='승인 후 공개'?'공개하기':'보류하기';};
    controls.append(options,save);
    row.append(controls,status);
    return row;
  }
  // Read only for visible pages. The public list contains timestamps and
  // random document names. The database rechecks publication on every copy.
  // Keep touch scrolling native. Only the last edge needs a visual duplicate
  // so the transition back to the first review always moves one width.
  function readingRail(wrapper,list,loadMore){
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let inView=!window.IntersectionObserver,paused=false,keyboard=false;
    let playing,settled,index=0,drag,moved=false,holding=false,loop,complete=false;
    const count=()=>list.childElementCount-(loop?1:0);
    const width=()=>list.firstElementChild?.getBoundingClientRect().width||0;
    list.className='review-slides';
    list.setAttribute('role','group');
    function schedule(){
      clearTimeout(playing);
      if(!inView||document.hidden||!list.clientWidth||holding)return;
      if(!complete&&index>=count()-2)loadMore();
      if(count()<2||reduced.matches||paused||keyboard||wrapper.querySelector('details[open]'))return;
      playing=setTimeout(()=>step(1),4000);
    }
    function step(n){
      const total=count();
      if(total<2||!width())return;
      // Wait for the next batch instead of skipping reviews on a slow network.
      if(!complete&&index+n>=total){schedule();return;}
      const target=index+n<0?total-1:index+n;
      list.scrollTo({left:target*width(),behavior:reduced.matches||index+n<0?'instant':'smooth'});
      schedule();
    }
    function settle(){
      clearTimeout(settled);
      const stride=width();
      if(!stride||holding)return;
      const position=Math.max(0,Math.round(list.scrollLeft/stride));
      // Wait for the final snap before resetting the loop. A compositor can
      // still be moving between two scroll events on slower mobile browsers.
      const end=list.scrollWidth-list.clientWidth;
      if(loop&&position>=count()&&list.scrollLeft<end-1){
        list.scrollTo({left:end,behavior:'instant'});
        settled=setTimeout(settle,180);
        return;
      }
      const previous=index;
      index=loop&&position>=count()?0:Math.min(count()-1,position);
      if(previous!==index){
        const follow=document.activeElement===list.children[previous]&&keyboard;
        list.children[previous]?.setAttribute('tabindex','-1');
        list.children[index]?.removeAttribute('tabindex');
        if(follow)list.children[index]?.focus({preventScroll:true});
      }
      if(loop&&position>=count())list.scrollTo({left:0,behavior:'instant'});
      else if(Math.abs(list.scrollLeft-index*stride)>1)list.scrollTo({left:index*stride,behavior:'instant'});
      schedule();
    }
    function measure(done=complete){
      complete=done;
      const multiple=count()>1;
      list.tabIndex=multiple?0:-1;
      list.setAttribute('aria-label',multiple?'이용 후기. 좌우 방향키로 이동하고 스페이스바로 자동 넘김을 멈추거나 시작하세요.':'이용 후기');
      for(const item of list.children){
        if(item===loop)continue;
        item.tabIndex=item===list.children[index]?0:-1;
      }
      if(complete&&multiple){
        if(!loop){
          loop=list.firstElementChild.cloneNode(true);
          loop.dataset.loop='';
          loop.setAttribute('aria-hidden','true');
          loop.tabIndex=-1;
          list.append(loop);
        }
      }
      schedule();
    }
    function scroll(){
      clearTimeout(playing);clearTimeout(settled);
      settled=setTimeout(settle,180);
    }
    const observe=new AbortController();
    const options={signal:observe.signal};
    list.addEventListener('pointerdown',event=>{
      if(!event.isPrimary||event.button!==0)return;
      holding=true;moved=false;clearTimeout(playing);
      drag={x:event.clientX,y:event.clientY,left:list.scrollLeft,mouse:event.pointerType==='mouse'};
      // Article slides on a product are read in place. Only home slides link out.
      if(drag.mouse)event.target.closest('.review-entry')?.setPointerCapture(event.pointerId);
    },options);
    list.addEventListener('pointermove',event=>{
      if(!drag||!event.isPrimary)return;
      const distance=event.clientX-drag.x;
      if(!moved&&Math.hypot(distance,event.clientY-drag.y)<8)return;
      moved=true;
      if(!drag.mouse||count()<2)return;
      list.classList.add('is-dragging');
      list.scrollLeft=drag.left-distance;
    },options);
    function release(event){
      if(!holding||!event.isPrimary)return;
      holding=false;
      if(event.type==='pointercancel')moved=true;
      if(drag?.mouse&&moved&&count()>1){
        const delta=drag.x-event.clientX;
        list.classList.remove('is-dragging');
        step(Math.abs(delta)>24?Math.sign(delta):0);
      }
      drag=null;scroll();
    }
    for(const event of ['pointerup','pointercancel','lostpointercapture'])list.addEventListener(event,release,options);
    list.addEventListener('click',event=>{
      const link=event.target.closest('a.review-entry');
      if(!link||event.defaultPrevented)return;
      if(moved&&event.detail){event.preventDefault();return;}
      if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      event.preventDefault();
      if(link.hash==='#tool'){
        const comparison=document.querySelector('#homeDirectory [data-direct-date-comparison]');
        if(comparison){comparison.click();return;}
      }
      goTo(link.hash.slice(1));
      if(link.hash==='#newyear-example')window.TaekilFocusAnnualExample?.();
    },options);
    list.addEventListener('keydown',event=>{
      if(event.target!==list&&!event.target.closest('.review-entry'))return;
      if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
        event.preventDefault();step(event.key==='ArrowRight'?1:-1);
      }else if(event.key===' '&&!reduced.matches){
        event.preventDefault();
        paused=!(paused||keyboard);keyboard=false;
        schedule();
      }
    },options);
    wrapper.addEventListener('focusin',event=>{keyboard=event.target.matches(':focus-visible');schedule();},options);
    wrapper.addEventListener('focusout',()=>{keyboard=false;schedule();},options);
    wrapper.addEventListener('toggle',schedule,{capture:true,...options});
    list.addEventListener('scroll',scroll,options);
    list.addEventListener('scrollend',settle,options);
    document.addEventListener('visibilitychange',schedule,options);
    reduced.addEventListener('change',schedule,options);
    const observer=window.IntersectionObserver?new IntersectionObserver(entries=>{
      inView=entries.at(-1).isIntersecting;schedule();
    }):null;
    observer?.observe(list);
    const size=window.ResizeObserver?new ResizeObserver(()=>measure()):null;
    size?.observe(list);
    wrapper.cleanup=()=>{
      clearTimeout(playing);clearTimeout(settled);
      observer?.disconnect();size?.disconnect();observe.abort();
    };
    return {measure};
  }
  const returnLabel={
    newyear:'신년운세 풀이',seohwa:'서운함을 전하는 대화',dogyeom:'정산과 지출',mujin:'이직 제안',ijun:'다시 연락할 때',
    eunwol:'도움을 청하는 방법',relationship:'두 사람의 대화',moving:'잔금과 열쇠 인도',opening:'가오픈 준비',date:'후보일 비교'
  };
  function slide(data,date,home){
    const row=entry(data,date,true,home);
    if(home){
      row.querySelector('header strong').textContent=topics[data.topic];
      const thumb=node('img');
      thumb.src='/assets/purchase-folios/'+data.topic+'-cover-thumb.webp';
      thumb.width=40;thumb.height=56;thumb.alt='';thumb.loading='lazy';
      thumb.onerror=()=>thumb.remove();
      row.prepend(thumb);
    }
    const score=row.querySelector('header span');
    score.textContent='★'.repeat(data.rating)+'☆'.repeat(5-data.rating);
    if(!home){
      const name=/^[가-힣a-zA-Z]••$/.test(data.alias)?data.alias+' 님':'익명';
      const byline=row.querySelector('header strong');
      byline.textContent=name;
      const stamp=row.querySelector('small');
      stamp.textContent=dated(date,true);
      byline.append(stamp);
      return row;
    }
    row.href='/#'+previewRoutes[data.topic];
    row.draggable=false;
    row.setAttribute('aria-label',topics[data.topic]+' 리포트 미리보기 · '+data.rating+'점 · '+data.text);
    return row;
  }
  // Public notice keys are random Firestore IDs. Start at a fresh key, wrap
  // at most once, and mix small windows without fetching all review text.
  function homeReviewQueue(){
    let pivot,cursor,wrapped=false,done=false;
    const pending=[];
    return async collection=>{
      pivot??=collection.doc().id; // creates a reference only
      const refill=pending.length<=3;
      while(refill&&pending.length<9&&!done){
        const limit=9-pending.length;
        let query=collection.orderBy(firebase.firestore.FieldPath.documentId());
        if(wrapped)query=query.endBefore(pivot);
        else if(!cursor)query=query.startAt(pivot);
        if(cursor)query=query.startAfter(cursor);
        const page=await query.limit(limit).get({source:'server'});
        pending.push(...page.docs);
        cursor=page.docs.at(-1);
        if(page.size<limit){
          done=wrapped;
          wrapped=true;
          cursor=null;
        }
      }
      for(let i=pending.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [pending[i],pending[j]]=[pending[j],pending[i]];
      }
      return {docs:pending.slice(0,3),finished:done&&pending.length<=3,
        consume:()=>pending.splice(0,3)};
    };
  }
  function rotateHomeFirst(rows){
    // Keep only the public key for this tab. Storage can be disabled.
    if(!rows.length)return;
    try{
      const key='taekil.home.reviewFirst';
      if(rows.length>1&&rows[0].id===sessionStorage.getItem(key)){
        const j=1+Math.floor(Math.random()*(rows.length-1));
        [rows[0],rows[j]]=[rows[j],rows[0]];
      }
      sessionStorage.setItem(key,rows[0].id);
    }catch{}
  }
  class ReviewBoard extends HTMLElement {
    connectedCallback(){
      this.start=()=>{
        const version=this.version=(this.version||0)+1;
        clearTimeout(this.loadingTimer);
        this.cleanup?.();this.replaceChildren();
        this.removeAttribute('data-ready');
        this.removeAttribute('data-unavailable');
        const home=this.dataset.topic==='all';
        this.observer?.disconnect();
        if(!home&&!Object.hasOwn(topics,this.dataset.topic))return;
        this.setAttribute('data-pending','');
        // The annual wrapper has no layout until its child signals pending.
        // A short placeholder also keeps the purchase action within reach.
        if(!home){
          const pending=node('small','이 리포트의 후기를 불러오고 있어요.');
          pending.setAttribute('role','status');
          this.append(pending);
        }
        let attempts=0;
        const load=()=>{
          if(version!==this.version||!this.isConnected)return;
          if(typeof db!=='undefined'&&db){
            if(!home)this.loadingTimer=setTimeout(()=>this.unavailable(version),8000);
            return this.read(version);
          }
          if(++attempts<10)setTimeout(load,500);
          else this.unavailable(version);
        };
        if(!('IntersectionObserver' in window))return load();
        this.observer=new IntersectionObserver(entries=>{
          if(!entries.some(e=>e.isIntersecting))return;
          this.observer.disconnect();
          load();
        },{rootMargin:home?'1050px 0px':'520px 0px'});
        this.observer.observe(this);
      };
      changed.addEventListener('refresh',this.start);
      this.start();
    }
    disconnectedCallback(){
      clearTimeout(this.loadingTimer);
      this.version++;this.cleanup?.();
      this.observer?.disconnect();
      changed.removeEventListener('refresh',this.start);
    }
    unavailable(version){
      if(version!==this.version||!this.isConnected)return;
      this.version++;
      this.removeAttribute('data-pending');
      this.setAttribute('data-unavailable','');
      this.setAttribute('data-ready','');
      const status=node('small','후기를 불러오지 못했어요.');
      status.setAttribute('role','status');
      this.replaceChildren(status,action('후기 다시 불러오기',this.start));
    }
    async read(version){
      const topic=this.dataset.topic;
      const homeQueue=topic==='all'?homeReviewQueue():null;
      const list=node('div');
      const wrapper=this;
      const retry=action('후기 다시 불러오기',()=>{failed=false;fetchMore();});
      const status=node('small');
      status.setAttribute('role','status');
      let last=null,rail,loading=false,finished=false,failed=false;
      const valid=()=>wrapper.isConnected&&version===wrapper.version;
      const note=node('details');
      note.append(node('summary','후기 안내'),
        node('p','완성된 리포트를 이용한 회원이 리포트별로 한 번 작성해요. 공개에 동의한 후기는 관리자 확인 후 '+(homeQueue?'홈에서 무작위 순서로':'최근 공개된 순서로')+' 보여 드려요. 별점은 회원이 직접 매긴 1~5점이며 점수에 따라 노출 순서나 혜택이 달라지지 않아요.'),
        node('p','게시 기한은 따로 없어요. 수정·삭제·공개 철회·탈퇴 시 기존 후기는 내려가요. 개인정보, 광고·도배, 욕설·비방, 리포트와 무관한 내용은 게시하지 않거나 내릴 수 있어요. 이의가 있으면 고객센터 1:1 문의에 리포트명과 사유를 남겨 재검토를 요청하세요.'));
      async function fetchMore(){
        if(loading||finished||failed||!valid()||!db)return;
        loading=true;
        retry.hidden=true;status.textContent='';
        try{
          // Keep a cursor across rotations. Skip stale notices but bound
          // consecutive empty reads if all copies in a batch were withdrawn.
          for(let attempt=0;attempt<3;attempt++){
            const notices=db.collection('reviewBoards').doc(topic).collection('notices');
            let batch;
            if(homeQueue)batch=await homeQueue(notices);
            else{
              let query=notices.orderBy('at','desc').limit(4);
              if(last)query=query.startAfter(last);
              const page=await query.get({source:'server'});
              batch={docs:page.docs.slice(0,3),finished:page.size<=3};
            }
            if(!valid())return;
            const {docs}=batch;
            if(last&&last.id===docs.at(-1)?.id)throw Error('REVIEW_CURSOR');
            const rows=await Promise.all(docs.map(async doc=>{
              try{
                const read=await db.collection('reviewCopies').doc(doc.id).get({source:'server'});
                const value=read.data();
                // Only public copies revalidated by the server. Do not fill a
                // quiet product with another product's reviews or cached text.
                if(value&&Object.hasOwn(previewRoutes,value.topic)&&(topic==='all'||value.topic===topic)
                  &&Number.isInteger(value.rating)&&value.rating>=1&&value.rating<=5
                  &&typeof value.text==='string'&&value.text.trim()&&!value.benefit)
                  return {id:doc.id,row:slide(value,doc.data().at,topic==='all')};
              }catch(error){if(error.code!=='permission-denied')throw error;}
            }));
            if(!valid())return;
            last=docs.at(-1);
            batch.consume?.();
            finished=batch.finished;
            const visible=rows.filter(Boolean);
            if(homeQueue&&!list.childElementCount)rotateHomeFirst(visible);
            for(const {row} of visible)list.append(row);
            if(finished||visible.length)break;
            if(attempt===2)throw Error('REVIEW_COPIES_UNAVAILABLE');
          }
        }catch{
          failed=true;
          status.textContent='후기를 불러오지 못했어요.';
          retry.hidden=false;
        }finally{loading=false;}
        if(!valid())return;
        clearTimeout(wrapper.loadingTimer);
        if(failed&&!list.childElementCount)return wrapper.unavailable(version);
        wrapper.removeAttribute('data-pending');
        if(!list.childElementCount){
          wrapper.removeAttribute('data-ready');
          wrapper.replaceChildren();
          return;
        }
        if(!wrapper.hasAttribute('data-ready')){
          wrapper.setAttribute('data-ready','');
          wrapper.replaceChildren(node('h3',homeQueue?'리포트를 읽고 나서':topics[topic]+' 후기'),list,note,status,retry);
          // The real fictional excerpt remains visible even with no public reviews.
          // Do not attach invented tags to individual reviewers.
          const section=!homeQueue&&wrapper.closest?.('.purchase-folios');
          const passage=section&&(section.classList.contains('annual-review-rail')
            ? section.parentElement?.querySelector('.purchase-folios .folio-passage')
            : section.querySelector('.folio-passage'));
          if(passage&&returnLabel[topic]){
            const jump=action(returnLabel[topic]+' 예시 다시 읽기',()=>{
              passage.tabIndex=-1;
              passage.focus({preventScroll:true});
              passage.scrollIntoView({block:'center',behavior:'instant'});
            });
            jump.className='review-passage-link';
            wrapper.append(jump);
          }
        }
        if(list.childElementCount){
          rail??=readingRail(wrapper,list,fetchMore);
          rail.measure(finished);
        }
      }
      await fetchMore();
    }
  }
  customElements.define('report-reviews',ReviewBoard);
  adminQueue();
  window.TaekilReportReview={mount};
})();
