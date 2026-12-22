/* Successful production generations measured 2026-11-26. Rounded display estimates;
   Annual updated 2026-12-02: one full report (71.8s), two trials (9.4s mean).
   Dogyeom v14 measured 2026-12-02 on six synthetic profiles (50.7s mean).
   Eunwol measured on two synthetic profiles (70.7s mean). */
(() => {
  const meanSeconds = {dogyeom:50.7,seohwa:35,ijun:31,mujin:34,newyear:72,newyearTrial:9.4,eunwol:70.7};
  function estimate(type, elapsedMs) {
    const mean = meanSeconds[type];
    const seconds = Math.max(0, elapsedMs / 1000);
    const ratio = seconds / mean;
    const percent = Math.min(99, Math.floor(ratio <= 1 ? ratio * 90 : 90 + 10 * (1 - Math.exp(1 - ratio))));
    const rounded = Math.round(mean / 5) * 5;
    const text = ratio > 1.3 ? '평소보다 시간이 더 걸리고 있어요. 완성되면 바로 열려요.' : '예상 소요 시간 약 ' + rounded + '초';
    if((type==='newyear'||type==='newyearTrial'||type==='eunwol') && ratio<=1){
      const duration=n=>n<60?n+'초':Math.floor(n/60)+'분'+(n%60?' '+n%60+'초':'');
      const remaining=Math.max(5,Math.ceil((mean-seconds)/5)*5);
      if(type==='eunwol'&&seconds>=5)return {percent,text:'약 '+duration(remaining)+' 남음'};
      return {percent,text:'예상 소요 시간 약 '+duration(rounded)+(seconds>=5?' · 약 '+duration(remaining)+' 남음':'')};
    }
    return {percent,text};
  }
  window.TaekilWriteEstimate = estimate;
})();
