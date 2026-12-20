(() => {
  'use strict';
  const node=(tag,text,cls)=>{
    const element=document.createElement(tag);
    if(text)element.textContent=text;
    if(cls)element.className=cls;
    return element;
  };
  const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('ko',{granularity:'sentence'}):null;
  function paragraphs(text){
    return text.trim().split(/(?:\r?\n[ \t]*){2,}/).flatMap(part=>{
      if(part.length<180||!segmenter)return [part];
      const groups=[];
      let start=0;
      for(const {index,segment} of segmenter.segment(part)){
        const end=index+segment.length;
        // Keep quoted speech with its Korean suffix and leave enough text for the last paragraph.
        if(end-start>=96 && part.length-end>=40 && /\s$/u.test(segment)){
          groups.push(part.slice(start,end).trim());
          start=end;
        }
      }
      groups.push(part.slice(start).trim());
      return groups;
    });
  }
  function calendar(months,choose,readingMonth){
    const section=node('div',null,'annual-calendar');
    const ranges=node('div',null,'annual-calendar-ranges');
    ranges.setAttribute('role','group');
    ranges.setAttribute('aria-label','세 달씩 보기');
    const list=node('ul',null,'annual-calendar-list');
    list.setAttribute('aria-live','polite');
    list.setAttribute('aria-atomic','true');
    const ordered=[...months].sort((a,b)=>a.month-b.month);
    let marked=ordered.find(m=>m.month===readingMonth)?.month;
    const rangeButtons=[];
    function select(index){
      rangeButtons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
      list.replaceChildren();
      for(const item of ordered.filter(m=>Math.floor((m.month-1)/3)===index)){
        const row=node('li');
        const content=node(choose?'button':'div');
        if(choose){
          content.type='button';
          content.dataset.newyearMonth=String(item.month);
          content.setAttribute('aria-controls','annual-report-month-'+item.month);
          content.addEventListener('click',()=>{
            marked=item.month;
            select(index);
            choose(marked);
          });
        }
        const label=node('span',item.month+'월');
        if(item.month===marked){
          content.setAttribute('aria-current','true');
          label.append(node('small','읽던 달'));
        }
        const lines=String(item.theme||'이달의 흐름').split(/\s+\/\s+/);
        const theme=node('strong',lines.shift());
        for(const line of lines)theme.append(node('span',line));
        content.append(label,theme);
        row.append(content);list.append(row);
      }
    }
    for(let i=0;i<4;i++){
      const button=node('button',(i*3+1)+'–'+(i*3+3)+'월');
      button.type='button';
      button.setAttribute('aria-description',(i*3+1)+'월부터 '+(i*3+3)+'월까지');
      button.addEventListener('click',()=>select(i));
      rangeButtons.push(button);ranges.append(button);
    }
    select(Math.floor(((marked||ordered[0]?.month||1)-1)/3));
    section.append(ranges,list);
    return section;
  }
  // Work entirely from the open report. A reader can revisit a month without a new request.
  function comparison(months,{sample=false,areas=[],go}){
    const byMonth=new Map();
    for(const item of months){
      if(Number.isInteger(item.month)&&item.month>=1&&item.month<=12&&(item.action||item.summary||item.theme))
        byMonth.set(item.month,item);
    }
    if(byMonth.size<2)return null;
    const numbers=[...byMonth.keys()].sort((a,b)=>a-b);
    const suggestions=[];
    for(const area of areas){
      const pair=[...new Set((area.windows||[]).map(w=>w.month).filter(m=>byMonth.has(m)))].slice(0,2);
      if(pair.length===2&&area.title)suggestions.push({area,pair:pair.sort((a,b)=>a-b)});
    }
    const panel=node('section',null,'annual-pair');
    const title=node(sample?'h4':'h2',sample?'같은 제안, 다른 대답':'두 달 나란히 읽기');
    title.tabIndex=-1;
    const intro=node('p',sample?'가상 인물의 3월·7월·11월 풀이예요. 달을 바꾸면 연우의 조언도 바뀌어요.':'달을 바꿔 가며 그때 해볼 일을 비교해 보세요.','pair-intro');
    if(suggestions.length)intro.textContent='관심 분야를 고르면 내 사주에서 눈여겨볼 두 달이 펼쳐져요.';
    panel.append(title,intro);
    const preset=node('select');
    if(suggestions.length){
      const label=node('label','관심 분야','pair-topic');
      preset.append(node('option','직접 고르기'));
      for(const item of suggestions)preset.append(node('option',item.area.title));
      label.append(preset);panel.append(label);
    }
    const controls=node('div',null,'pair-choices');
    const results=node('div',null,'pair-results');
    results.setAttribute('aria-live','polite');
    results.setAttribute('aria-atomic','true');
    const selects=['먼저 볼 달','함께 볼 달'].map(label=>{
      const select=node('select');
      select.setAttribute('aria-label',label);
      for(const number of numbers){
        const option=node('option',number+'월');
        option.value=String(number);select.append(option);
      }
      return select;
    });
    const divider=node('span','◇');
    divider.setAttribute('aria-hidden','true');
    controls.append(selects[0],divider,selects[1]);
    panel.append(controls,results);
    let pair;
    function draw(next,area){
      pair=next;
      results.replaceChildren();
      pair.forEach((number,i)=>{
        selects[i].value=String(number);
        const item=byMonth.get(number);
        const row=node('div',null,'pair-month');
        const jump=node('button',number+'월 본문 읽기');
        jump.type='button';
        if(!sample)jump.dataset.newyearMonth=String(number);
        jump.setAttribute('aria-controls',(sample?'annual-example-month-':'annual-report-month-')+number);
        jump.addEventListener('click',()=>go(number));
        const text=sample?item.summary||item.action:item.action||item.summary;
        const subject=area?.windows.find(w=>w.month===number)?.theme||item.theme;
        const heading=node('strong',subject||'이달에 해볼 일');
        heading.prepend(node('span',number+'월'));
        row.append(heading);
        if(text&&text!==item.theme)row.append(node('p',text));
        row.append(jump);results.append(row);
      });
      if(area?.action){
        const advice=node('div',null,'pair-guidance');
        advice.append(node('strong',area.title+' · 함께 생각할 점'),node('p',area.action));
        results.append(advice);
      }
    }
    selects.forEach((select,i)=>select.addEventListener('change',()=>{
      const next=pair.slice();
      const number=Number(select.value);
      if(number===pair[1-i])next[1-i]=pair[i];
      next[i]=number;
      preset.selectedIndex=0;
      draw(next);
    }));
    preset.addEventListener('change',()=>{
      const choice=suggestions[preset.selectedIndex-1];
      if(choice)draw(choice.pair,choice.area);
      else {draw(pair);selects[0].focus();}
    });
    draw([numbers[0],sample?numbers.at(-1):numbers[1]]);
    return panel;
  }
  function seasonPlate(){
    const image=node('img',null,'annual-season-plate');
    image.loading='lazy';image.decoding='async';image.width=1080;image.height=720;
    image.alt='';
    image.src='/assets/report-editorial-season.webp';
    return image;
  }
  window.TaekilAnnualLayout={paragraphs,calendar,comparison,seasonPlate};
})();
