(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports) module.exports=api;
  else root.TaekilDateEntry=api;
})(typeof window==='undefined'?globalThis:window,function(){
  'use strict';

  function parse(value) {
    const text=String(value||'').trim().normalize('NFKC');
    const compact=text.match(/^(\d{4})(\d{2})(\d{2})$/);
    const separated=text.match(/^(\d{4})\s*[.\-/]\s*(\d{1,2})\s*[.\-/]\s*(\d{1,2})\.?$/);
    const korean=text.match(/^(\d{4})\s*년\s*(\d{1,2})\s*월\s*(\d{1,2})\s*일$/);
    const match=compact||separated||korean;
    if (!match) return null;
    const [year,month,day]=match.slice(1).map(Number);
    if (year<1900 || month<1 || month>12 || day<1 || day>31) return null;
    return {year,month,day,iso:`${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`};
  }

  function gregorian(date) {
    return date && date.day<=new Date(Date.UTC(date.year,date.month,0)).getUTCDate();
  }

  function change(field) {
    field.dispatchEvent(new Event('input',{bubbles:true}));
    field.dispatchEvent(new Event('change',{bubbles:true}));
  }

  function mount(parent,{label,read,apply}) {
    const details=document.createElement('details');
    details.className='date-quick-entry';
    const summary=document.createElement('summary');
    summary.textContent='숫자로 입력';
    summary.setAttribute('aria-label',label+' 숫자로 입력');
    const row=document.createElement('div');
    const input=document.createElement('input');
    input.type='text';
    input.inputMode='numeric';
    input.autocomplete='off';
    input.placeholder='예 19900101';
    input.maxLength=24;
    input.enterKeyHint='done';
    input.setAttribute('aria-label',label+' 8자리');
    const applyButton=document.createElement('button');
    applyButton.type='button';
    applyButton.textContent='적용';
    const error=document.createElement('p');
    error.setAttribute('role','status');
    const setDate=(focusSummary=true)=>{
      const date=parse(input.value);
      const message=date ? apply(date) : '연도 4자리, 월과 일을 입력해 주세요. 예 19900101';
      if (message) {
        input.setAttribute('aria-invalid','true');
        error.textContent=message;
        input.focus();
        return false;
      }
      details.open=false;
      if(focusSummary)summary.focus({preventScroll:true});
      return true;
    };
    summary.addEventListener('click',()=>{
      if (details.open) return;
      input.value=read();
      error.textContent='';
      input.removeAttribute('aria-invalid');
      if(daily)requestAnimationFrame(()=>{if(details.open){input.focus(); input.select();}});
    });
    input.addEventListener('input',()=>{
      input.removeAttribute('aria-invalid');
      error.textContent='';
    });
    applyButton.addEventListener('click',()=>setDate());
    // A direct tap on the daily reading button must not submit the old dropdown values.
    const daily=parent.closest('#fortuneModal');
    if(daily){
      daily.querySelector('.form-submit')?.addEventListener('click',event=>{
        if(details.open&&!setDate(false)){
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      },true);
      const abandon=()=>{details.open=false;input.value='';};
      parent.addEventListener('change',event=>{if(event.isTrusted)abandon();});
      new MutationObserver(()=>{if(!daily.classList.contains('show'))abandon();})
        .observe(daily,{attributes:true,attributeFilter:['class']});
    }
    input.addEventListener('keydown',event=>{
      if (event.key==='Enter') { event.preventDefault(); setDate(); }
    });
    row.append(input,applyButton);
    details.append(summary,row,error);
    parent.after(details);
  }

  function mountParts(row,year,month,day,label) {
    if (!row || !year || !month || !day) return;
    const fields=[year,month,day];
    mount(row,{
      label,
      read:()=>fields.every(el=>el.value)?fields.map(el=>el.value).join('-'):'',
      apply:date=>{
        if (fields.some(field=>field.disabled)) return '생년월일 고정을 먼저 해제해 주세요.';
        if (year.id==='fortuneYear'&&document.querySelector('#fortuneCalType [data-type="solar"][aria-pressed="true"]')&&!gregorian(date)) return '양력에 없는 날짜예요. 월과 일을 다시 확인해 주세요.';
        if (![...year.options].some(option=>option.value===String(date.year))) return '이 화면에서 선택할 수 있는 연도를 입력해 주세요.';
        const old=fields.map(el=>el.value);
        function assign([y,m,d]) {
          year.value=y; month.value=m; change(year);
          day.value=d; change(day);
        }
        assign([date.year,date.month,date.day]);
        if (!day.value) {
          assign(old);
          return '이 연도와 월에서 선택할 수 있는 날짜를 적어 주세요.';
        }
        return '';
      }
    });
  }

  function mountNative(input,label) {
    if (!input) return;
    mount(input,{
      label,read:()=>input.value,
      apply:date=>{
        if (input.disabled) return '이 날짜는 현재 바꿀 수 없어요.';
        if (!gregorian(date) || (input.min && date.iso<input.min) || (input.max && date.iso>input.max)) {
          return '달력에서 선택할 수 있는 날짜를 입력해 주세요.';
        }
        input.value=date.iso;
        change(input);
        return '';
      }
    });
  }

  if(typeof document!=='undefined') {
    for(const [prefix,label] of [['birth','본인 생년월일'],['partner','상대방 생년월일'],['insight','사주 리포트 생년월일'],['fortune','오늘의 운세 생년월일']]) {
      const year=document.getElementById(prefix+'Year');
      mountParts(year?.parentElement,year,document.getElementById(prefix+'Month'),document.getElementById(prefix+'Day'),label);
    }
    for (const [id,label] of [['exactDateFirst','첫 번째 후보일'],['exactDateSecond','두 번째 후보일'],['rangeStart','기간 시작일'],['rangeEnd','기간 종료일']]) {
      mountNative(document.getElementById(id),label);
    }
  }
  function clearDrafts(){
    for(const entry of document.querySelectorAll('.date-quick-entry')){
      entry.open=false;
      const input=entry.querySelector('input');
      input.value='';
      input.removeAttribute('aria-invalid');
      entry.querySelector('[role="status"]').textContent='';
    }
  }
  return {parse,gregorian,mountParts,mountNative,clearDrafts};
});
