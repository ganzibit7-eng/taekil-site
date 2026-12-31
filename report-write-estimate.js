/* Successful production generations measured 2026-11-26. Rounded display estimates;
   Annual updated 2026-12-02: one full report (71.8s), two trials (9.4s mean).
   Dogyeom v14 measured 2026-12-02 on six synthetic profiles (50.7s mean).
   Eunwol measured on two synthetic profiles (70.7s mean). */
(() => {
  const meanSeconds = {dogyeom:50.7,seohwa:35,ijun:31,mujin:34,newyear:72,newyearTrial:9.4,eunwol:70.7};
  function estimate(type, elapsedMs) {
    const mean = meanSeconds[type] || 60;
    const seconds = Math.max(0, elapsedMs / 1000);
    const ratio = seconds / mean;
    const percent = Math.min(99, Math.floor(ratio <= 1 ? ratio * 90 : 90 + 10 * (1 - Math.exp(1 - ratio))));
    // Small historical samples are useful only for animating the meter, not as a deadline.
    const text = ratio>1.3
      ? '예상보다 길어지고 있어요. 완성되면 이 화면에서 열려요.'
      : '예상 진행률이에요. 작성이 끝나면 자동으로 열려요.';
    return {percent,text};
  }
  window.TaekilWriteEstimate = estimate;
})();
