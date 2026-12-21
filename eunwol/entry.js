(() => {
 'use strict';
 const wizard=$('intake');
 const panes=[...wizard.querySelectorAll('[data-entry-step]')];
 const topics=[...wizard.querySelectorAll('[data-topic]')];
 const calendars=[...wizard.querySelectorAll('[data-calendar]')];
 const {ymd,leap,time,nickname}=form.elements;
 const error=$('error');
 const next=$('entryNext');
 const saved=$('entrySavedProfile');
 let savedProfiles=[];
 let step=0,topic=0,calendar=0;

 function select(controls,value){
  controls.forEach((control,index)=>control.setAttribute('aria-pressed',String(index===value)));
 }

 function updateCalendar(){
  leap.closest('label').hidden=calendar===0;
  if(calendar===0)leap.checked=false;
  select(calendars,calendar);
 }

 function birthText(digits){return [digits.slice(0,4),digits.slice(4,6),digits.slice(6,8)].filter(Boolean).join('.');}

 function inputs(){
  return {ymd:ymd.value.replace(/\D/g,''),cal:calendar?(leap.checked?2:1):0,time:time.value,topic};
 }

 function showReview(){
  const values=[['고른 고민',topics[topic].textContent],['생년월일',ymd.value+' · '+(calendar?(leap.checked?'음력 윤달':'음력'):'양력')],
   ['출생 시각',time.value||'미상']];
  if(nickname.value.trim())values.push(['불러 드릴 이름',nickname.value.trim()]);
  const details=$('entryReview');
  details.replaceChildren();
  for(const [name,value] of values){
   const term=document.createElement('dt'),description=document.createElement('dd');
   term.textContent=name;description.textContent=value;
   const edit=document.createElement('button');
   edit.type='button';edit.textContent='수정';edit.setAttribute('aria-label',name+' 수정');
   const target=details.children.length/3;
   edit.onclick=()=>visit(target);
   details.append(term,description,edit);
  }
 }

 function updateSaved(){
  savedProfiles=host()?.profiles?.()||[];
  $('entrySavedLabel').hidden=!savedProfiles.length;
  saved.replaceChildren(new Option('+ 새 사주 입력',''),...savedProfiles.map((profile,index)=>new Option(profile.name,index)));
 }

 function visit(index){
  step=index;
  wizard.style.setProperty('--progress',((step+1)*100/panes.length)+'%');
  panes.forEach((pane,position)=>{pane.hidden=position!==step;});
  $('entryProgress').textContent=(step+1)+' / '+panes.length;
  $('entryBack').setAttribute('aria-label',step?'이전 단계':'웹툰으로 돌아가기');
  next.textContent=step===panes.length-1?'무료 첫 장 읽기':'다음';
  error.textContent='';
  ymd.removeAttribute('aria-invalid');
  if(step===panes.length-1)showReview();
  if(step===0)updateSaved();
  if(wizard.hidden)show('intake');
  resize();
  moveTo(wizard);
  panes[step].querySelector('h2').focus({preventScroll:true});
 }

 function validateDate(){
  const value=inputs();
  try{readChart(value.ymd,value.cal,'12:00',value.topic);return true;}
  catch(failure){
   error.textContent=failure.message;
   ymd.setAttribute('aria-invalid','true');
   ymd.focus({preventScroll:true});
   return false;
  }
 }

 function leave(){show('story');moveTo($('start'));$('startReading').focus({preventScroll:true});}

 topics.forEach((control,index)=>control.addEventListener('click',()=>{topic=index;select(topics,topic);visit(1);}));
 saved.addEventListener('change',()=>{
  if(saved.value===''){ymd.value=time.value=nickname.value='';calendar=0;updateCalendar();return;}
  const profile=savedProfiles[Number(saved.value)];
  if(!profile)return;
  ymd.value=birthText(profile.ymd);time.value='';nickname.value=profile.name;
  calendar=profile.cal?1:0;leap.checked=profile.cal===2;updateCalendar();
 });
 calendars.forEach((control,index)=>control.addEventListener('click',()=>{calendar=index;updateCalendar();error.textContent='';}));
 ymd.addEventListener('input',()=>{
  ymd.value=birthText(ymd.value.replace(/\D/g,''));
  ymd.removeAttribute('aria-invalid');error.textContent='';
 });
 time.addEventListener('input',()=>{error.textContent='';});
 $('entryUnknownTime').addEventListener('click',()=>{time.value='';visit(3);});
 $('entryBack').addEventListener('click',()=>step?visit(step-1):leave());
 $('entryLeave').addEventListener('click',leave);
 $('startReading').addEventListener('click',()=>visit(step));
 document.querySelector('.skip').addEventListener('click',event=>{event.preventDefault();visit(step);});
 $('preview').addEventListener('click',event=>{if(event.target.closest('[data-edit-eunwol]'))visit(1);});
 window.addEventListener('eunwol:clear-intake',()=>{
  step=topic=calendar=0;savedProfiles=[];saved.replaceChildren();
  select(topics,topic);updateCalendar();error.textContent='';
 });
 window.addEventListener('eunwol:restore-intake',({detail})=>{
  if(!detail||!/^\d{8}$/.test(detail.ymd)||!topics[detail.topic])return;
  ymd.value=birthText(detail.ymd);time.value=detail.time;topic=detail.topic;
  calendar=detail.cal?1:0;leap.checked=detail.cal===2;step=4;
  select(topics,topic);updateCalendar();
 });

 form.addEventListener('submit',event=>{
  event.preventDefault();
  if(step===1&&!validateDate())return;
  if(step<panes.length-1){visit(step+1);return;}
  try{read(inputs(),false,nickname.value.trim());}
  catch(failure){visit(2);error.textContent=failure.message;}
 });
})();
