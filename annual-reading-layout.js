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
  function calendar(months,choose,initialMonth=1){
    const section=node('div',null,'annual-calendar');
    const ranges=node('div',null,'annual-calendar-ranges');
    ranges.setAttribute('role','group');
    ranges.setAttribute('aria-label','볼 월 범위');
    const list=node('ul',null,'annual-calendar-list');
    const rangeButtons=[];
    function select(index){
      rangeButtons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
      list.replaceChildren();
      for(const item of months.filter(m=>Math.floor((m.month-1)/3)===index)){
        const row=node('li');
        const content=node(choose?'button':'div');
        if(choose){
          content.type='button';
          content.dataset.newyearMonth=String(item.month);
          content.setAttribute('aria-controls','annual-report-month-'+item.month);
          content.addEventListener('click',()=>choose(item.month));
        }
        content.append(node('span',item.month+'월'),node('strong',item.theme));
        row.append(content);list.append(row);
      }
    }
    for(let i=0;i<4;i++){
      const button=node('button',(i*3+1)+'–'+(i*3+3)+'월');
      button.type='button';button.addEventListener('click',()=>select(i));
      rangeButtons.push(button);ranges.append(button);
    }
    select(Math.floor((initialMonth-1)/3));
    section.append(ranges,list);
    return section;
  }
  function seasonPlate(){
    const image=node('img',null,'annual-season-plate');
    image.loading='lazy';image.decoding='async';image.width=1080;image.height=720;
    image.alt='';
    image.src='/assets/report-editorial-season.webp';
    return image;
  }
  window.TaekilAnnualLayout={paragraphs,calendar,seasonPlate};
})();
