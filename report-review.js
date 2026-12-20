// Private source and public projection are separate. Only publish after opt-in and review.
(() => {
  const node=(tag,text)=>{
    const element=document.createElement(tag);
    if(text)element.textContent=text;
    return element;
  };
  const topics={newyear:'2027 신년운세',seohwa:'연애',dogyeom:'재물운',mujin:'직업·이직',ijun:'재회',relationship:'두 사람 관계',moving:'이사',opening:'개업 준비',date:'정밀 택일'};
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
    fields.append(node('p','공개를 선택하면 운영자 확인 후 홈과 해당 리포트에 ‘'+masked+' 님’으로 표시돼요. 별점과 글, 리포트명, 공개 연월, 체험단 참여 여부를 누구나 볼 수 있어요. 언제든 공개를 철회할 수 있어요.'));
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
        benefit:false,reportId:id,rating:Number(form.elements.rating.value),text:text.value.trim(),revision:revision+1};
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
  function entry(data,date,publicView=false){
    const piece=node('article');
    piece.className='review-entry';
    const top=node('header');
    const score=node('span','★ '+data.rating+' / 5');
    score.setAttribute('aria-label','5점 만점에 '+data.rating+'점');
    top.append(node('strong',topics[data.topic]+' 리포트'),score);
    const author=node('small',data.alias+' 님  ·  '+dated(date,publicView));
    piece.append(top,author);
    if(data.benefit)piece.append(node('b','후기 작성 조건으로 택일소에서 무료 이용권을 받았습니다.'));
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
      const guide=node('p','별점과 관계없이 같은 기준으로 검토해 주세요. 개인정보가 담겼다면 보류하세요. 후기를 조건으로 이용권을 제공한 경우 제공 사실을 표시하세요. 일반 구매 할인은 해당하지 않아요.');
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
          let query=db.collectionGroup('reportReviews').limit(20);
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
    for(const value of ['결정 선택','승인 후 공개','무료 이용권 제공 표시 후 공개','확인 중','개인정보 포함','광고 또는 도배','욕설 또는 비방','리포트와 무관']){
      if(value.endsWith('공개')&&source.publication)continue;
      options.append(node('option',value));
    }
    const status=node('p');
    status.setAttribute('role','status');
    const controls=node('div');
    controls.className='review-choices';
    const save=action('결정 적용',async()=>{
      if(save.disabled||!options.selectedIndex||!valid())return;
      const applying=options.value.endsWith('공개');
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
             ['text','alias','rating','topic','benefit'].some(key=>latest[key]!==source[key]))throw Error('CHANGED');
          removePublished(tx,source);
          if(applying){
            const {copy,link,notices}=refs(publication,source.topic);
            const {alias,topic,rating,text}=source;
            const benefit=options.value==='무료 이용권 제공 표시 후 공개';
            tx.set(link,{uid:target.parent.parent.id,review:target.id});
            tx.set(copy,{alias,topic,rating,text,benefit});
            for(const ref of notices)tx.set(ref,{at:firebase.firestore.FieldValue.serverTimestamp()});
          }
          tx.update(target,{publication,decision,benefit:applying?options.value==='무료 이용권 제공 표시 후 공개':source.benefit});
        });
        changed.dispatchEvent(new Event('refresh'));
        if(valid()){
          controls.remove();
          row.firstElementChild.textContent=state({consent:true,decision});
          if(applying){
            row.querySelector('small + b')?.remove();
            if(options.value==='무료 이용권 제공 표시 후 공개')row.querySelector('small').after(node('b','후기 작성 조건으로 택일소에서 무료 이용권을 받았습니다.'));
          }
          status.textContent=applying?'공개했어요.':'비공개로 보류했어요.';
        }
      }catch(error){
        status.textContent=error.message==='CHANGED'?'리뷰가 변경됐어요. 새로고침 후 다시 확인하세요.':'적용하지 못했어요. 새로고침 후 다시 확인하세요.';
      }
    });
    save.disabled=true;
    options.onchange=()=>{save.disabled=!options.selectedIndex;save.textContent=options.value.endsWith('공개')?'공개하기':'보류하기';};
    controls.append(options,save);
    row.append(controls,status);
    return row;
  }
  // Read only for visible pages. The public list contains timestamps and
  // random document names. The database rechecks publication on every copy.
  function readingRail(wrapper,list){
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let paused=reduced.matches,over=false,inView=!window.IntersectionObserver,playing=0,settled=0,index=0;
    const controls=node('div');
    controls.className='review-paging';
    const position=node('span');
    const previous=action('‹',()=>step(-1)),next=action('›',()=>step(1));
    const toggle=action('',()=>{paused=!paused;update();});
    previous.setAttribute('aria-label','이전 후기');
    next.setAttribute('aria-label','다음 후기');
    controls.append(previous,position,next,toggle);
    list.className='review-slides';
    list.setAttribute('aria-label','이용 후기');
    list.setAttribute('role','group');
    function update(){
      const total=list.childElementCount;
      controls.hidden=total<2;
      toggle.textContent=paused?'▶':'Ⅱ';
      toggle.setAttribute('aria-label',paused?'후기 자동 넘김 시작':'후기 자동 넘김 정지');
      position.textContent=(index+1)+' / '+total;
      clearTimeout(playing);
      if(total>1&&inView&&!paused&&!over&&!document.hidden&&!(wrapper.contains(document.activeElement)&&document.activeElement.matches(':focus-visible')&&document.activeElement!==toggle)&&!wrapper.querySelector('details[open],.is-expanded')){
        playing=setTimeout(()=>step(1),8000);
      }
    }
    function step(n){
      const total=list.childElementCount;
      if(total<2||!list.clientWidth)return;
      const old=index;
      index=(index+n+total)%total;
      list.scrollTo({left:index*list.clientWidth,behavior:reduced.matches||Math.abs(old-index)>1?'instant':'smooth'});
      update();
    }
    function measure(){
      if(!list.clientWidth)return;
      index=Math.max(0,Math.min(list.childElementCount-1,Math.round(list.scrollLeft/list.clientWidth)));
      for(const item of list.children){
        const copy=item.querySelector('p');
        const button=item.querySelector('button');
        if(!button)continue;
        if(!item.classList.contains('is-expanded'))button.hidden=copy.scrollHeight<=copy.clientHeight+1;
      }
      update();
    }
    function scroll(){
      clearTimeout(playing);clearTimeout(settled);
      settled=setTimeout(measure,120);
    }
    const media=()=>{paused=reduced.matches;update();};
    const pointer=event=>{if(event.pointerType==='mouse'&&matchMedia('(hover: hover)').matches){over=event.type==='pointerenter';update();}};
    const observe=new AbortController();
    const options={signal:observe.signal};
    for(const name of ['pointerenter','pointerleave'])wrapper.addEventListener(name,pointer,options);
    for(const name of ['focusin','focusout'])wrapper.addEventListener(name,scroll,options);
    wrapper.addEventListener('toggle',scroll,{capture:true,...options});
    list.addEventListener('pointerdown',()=>clearTimeout(playing),options);
    for(const event of ['pointerup','pointercancel','scroll'])list.addEventListener(event,scroll,options);
    document.addEventListener('visibilitychange',update,options);
    reduced.addEventListener('change',media,options);
    const observer=window.IntersectionObserver?new IntersectionObserver(entries=>{
      inView=entries.at(-1).isIntersecting;measure();
    }):null;
    observer?.observe(list);
    const size=window.ResizeObserver?new ResizeObserver(measure):null;
    size?.observe(list);
    wrapper.cleanup=()=>{
      clearTimeout(playing);clearTimeout(settled);
      observer?.disconnect();size?.disconnect();observe.abort();
    };
    return {controls,measure};
  }
  function slide(data,date,home){
    const row=entry(data,date,true);
    if(home){
      const thumb=node('img');
      thumb.src='/assets/purchase-folios/'+data.topic+'-cover-thumb.webp';
      thumb.width=40;thumb.height=56;thumb.alt='';thumb.loading='lazy';
      thumb.onerror=()=>thumb.remove();
      row.prepend(thumb);
    }
    const score=row.querySelector('header span');
    score.textContent='★'.repeat(data.rating)+'☆'.repeat(5-data.rating);
    const expand=action('전문 읽기',()=>{
      const open=row.classList.toggle('is-expanded');
      expand.textContent=open?'접기':'전문 읽기';
      expand.setAttribute('aria-expanded',String(open));
    });
    expand.hidden=true;
    expand.setAttribute('aria-expanded','false');
    row.append(expand);
    return row;
  }
  class ReviewBoard extends HTMLElement {
    connectedCallback(){
      this.start=()=>{
        const version=this.version=(this.version||0)+1;
        this.cleanup?.();this.replaceChildren();
        this.removeAttribute('data-ready');
        this.observer?.disconnect();
        let attempts=0;
        const load=()=>{
          if(version!==this.version||!this.isConnected)return;
          if(typeof db!=='undefined'&&db)return this.read(version);
          if(++attempts<10)setTimeout(load,500);
        };
        if(!('IntersectionObserver' in window))return load();
        this.observer=new IntersectionObserver(entries=>{
          if(!entries.some(e=>e.isIntersecting))return;
          this.observer.disconnect();
          load();
        },{rootMargin:'140px 0px'});
        this.observer.observe(this);
      };
      changed.addEventListener('refresh',this.start);
      this.start();
    }
    disconnectedCallback(){
      this.version++;this.cleanup?.();
      this.observer?.disconnect();
      changed.removeEventListener('refresh',this.start);
    }
    async read(version){
      const topic=this.dataset.topic;
      const list=node('div');
      const more=action('후기 더 보기',fetchMore);
      const wrapper=this;
      const status=node('small');
      status.setAttribute('role','status');
      let last=null,rail;
      const note=node('details');
      note.append(node('summary','후기 게시 기준'),node('p','완성된 리포트를 이용한 회원이 리포트마다 한 번 작성할 수 있어요. 공개에 동의한 후기 중 개인정보, 도배, 광고, 비방 등 게시 기준을 위반한 내용을 제외하고 공개일이 최근인 순서로 보여 드려요. 별점은 그대로 표시해요. 수정하거나 동의를 철회하면 기존 후기는 내려갑니다.'));
      async function fetchMore(){
        if(more.disabled||!db)return;
        more.disabled=true;
        try{
          let query=db.collection('reviewBoards').doc(topic).collection('notices').orderBy('at','desc').limit(4);
          if(last)query=query.startAfter(last);
          const page=await query.get({source:'server'});
          const docs=page.docs.slice(0,3);
          const rows=await Promise.all(docs.map(async doc=>{
            try{
              const read=await db.collection('reviewCopies').doc(doc.id).get({source:'server'});
              const value=read.data();
              if(value&&topics[value.topic]&&(topic==='all'||value.topic===topic))return slide(value,doc.data().at,topic==='all');
            }catch(error){if(error.code!=='permission-denied')throw error;}
          }));
          if(version!==wrapper.version||!wrapper.isConnected)return;
          last=docs.at(-1);
          for(const row of rows)if(row)list.append(row);
          if(list.childElementCount&&!wrapper.hasAttribute('data-ready')){
            wrapper.setAttribute('data-ready','');
            rail=readingRail(wrapper,list);
            const foot=node('div');
            foot.className='review-foot';
            foot.append(note,rail.controls);
            wrapper.append(node('h3',topic==='all'?'리포트를 읽고 나서':'이 리포트를 읽은 분들'),list,foot,more,status);
          }
          more.hidden=page.size<=3;
          rail?.measure();
          status.textContent='';
        }catch{
          status.textContent='후기를 더 불러오지 못했어요. 다시 시도해 주세요.';
        }finally{more.disabled=false;}
      }
      await fetchMore();
    }
  }
  customElements.define('report-reviews',ReviewBoard);
  adminQueue();
  window.TaekilReportReview={mount};
})();
