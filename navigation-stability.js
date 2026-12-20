// A new view opens at its start without inheriting the previous page's scroll.
// Explicit in-page controls (guides, FAQs, chat history) keep their own behavior.
(() => {
  const views=[...document.querySelectorAll('.view')];
  const home=document.getElementById('view-home');
  const atHomeStart=()=>home?.classList.contains('visible')&&['','#home','#view-home'].includes(location.hash);
  const scrollToStart=()=>window.scrollTo({top:0,left:0,behavior:'instant'});
  if(atHomeStart()){
    // Browser restoration may run after the initial route has already scrolled up.
    if('scrollRestoration' in history)history.scrollRestoration='manual';
    scrollToStart();
  }
  window.addEventListener('pageshow',()=>{
    if(!atHomeStart())return;
    requestAnimationFrame(()=>{if(atHomeStart())scrollToStart();});
  });
  let current=views.find(view=>view.classList.contains('visible'))?.id;
  const observer=new MutationObserver(()=>{
    const next=views.find(view=>view.classList.contains('visible'))?.id;
    if(!next||next===current)return;
    current=next;
    scrollToStart();
  });
  views.forEach(view=>observer.observe(view,{attributes:true,attributeFilter:['class']}));
  // Only move a newly available action if clipped. Never follow subsequent
  // scrolling or steal focus from someone typing in a field.
  window.TaekilNextAction = (target, context=target) => {
    requestAnimationFrame(()=>{
      if(!target?.isConnected || !target.getClientRects().length ||
          target.closest('[hidden],.view:not(.visible),[inert]'))return;
      const modal=target.closest('dialog[open],#authOverlay .modal-box');
      if(!modal && document.querySelector('dialog[open]:modal'))return;
      const viewport=window.visualViewport;
      let top=viewport?.offsetTop||0, bottom=top+(viewport?.height||innerHeight);
      const clip=modal||target.closest('.newyear-shell,.ai-chat-stage > .ai-transfer-screen');
      if(clip){
        const bounds=clip.getBoundingClientRect();
        top=Math.max(top,bounds.top);
        bottom=Math.min(bottom,bounds.bottom);
      }
      if(!modal){
        const bar=document.querySelector('.topbar')?.getBoundingClientRect();
        if(bar?.height && bar.top<=top+1)top=Math.max(top,bar.bottom);
        // Tabs can be temporarily offscreen while typing or scrolling.
        if(document.body.classList.contains('has-service-tabs')){
          const reserved=parseFloat(getComputedStyle(document.body).paddingBottom)||0;
          bottom=Math.min(bottom,innerHeight-reserved);
        }
        for(const dock of document.querySelectorAll('#bottomTabbar,.annual-purchase-dock,[data-relationship-dock]')){
          const box=dock.getBoundingClientRect();
          if(box.height && box.top>top && box.bottom>=bottom-1)bottom=Math.min(bottom,box.top);
        }
      }
      const rect=target.getBoundingClientRect();
      const group=context.getBoundingClientRect();
      const fit=group.height<=bottom-top-20 && group.height>0;
      const area=fit?group:rect;
      if(area.top>=top+8 && area.bottom<=bottom-8)return;
      if(modal?.matches('.modal-box')){
        modal.scrollTop+=area.bottom>bottom-8 ? area.bottom-bottom+14 : area.top-top-14;
        return;
      }
      (fit?context:target).scrollIntoView({block:'center',behavior:'instant'});
    });
  };
})();
