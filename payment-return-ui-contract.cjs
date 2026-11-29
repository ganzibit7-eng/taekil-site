'use strict';
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');

// Normalize only the purchase confirmation sections updated in this release.
const previousCheckout = execFileSync('git',['show','0ef4a449af13471a06e165247e02a36749785411:src/home/checkout.js'],{encoding:'utf8'}).replace(/\r\n/g,'\n');
module.exports = function normalizePaymentReturn(source) {
  source = source.replace('<b>상담을 이어가세요.</b>', '<b>방금 하던 상담을 그대로 이어가세요.</b>')
    .replace('<span>질문 1개당 380원</span>', '<span>질문 1개당 약 380원</span>')
    .replace('        <b>AI 질문권 10개</b>\n        <span>질문 1개당 250원</span>', '        <small>묶음 특가 · 약 34% 절약</small>\n        <b>AI 질문권 10개</b>\n        <span>질문 1개당 250원 · 5개권 두 번(3,800원) 구매 기준</span>')
    .replace('    <p class="ai-offer-savings" data-checkout-action>10개권은 5개권 두 번 구매보다 약 34% 저렴해요.</p>\n','')
    .replace('결제가 확인되면 방금 선택한 질문을 이어가요.', '결제가 확인되면 방금 선택한 질문부터 자동으로 이어집니다.')
    .replace('이어서 질문할 이용권을 골라 주세요.', '필요한 만큼 질문권을 추가하거나 프리미엄으로 넉넉하게 이용할 수 있어요.')
    .replace("  /* CHECKOUT_END */\n}\nwindow.addEventListener('taekilso:questionPackPurchased'", "  /* CHECKOUT_END */\n  scrollAiChatToBottom(win);\n}\nwindow.addEventListener('taekilso:questionPackPurchased'")
    .replace('  if (typeof appendAiChatUpsell === \'function\') appendAiChatUpsell(question);\n}', '  if (typeof appendAiChatUpsell === \'function\') appendAiChatUpsell(question);\n  scrollAiChatToBottom(document.getElementById(\'aiChatWindow\'));\n}');
  if (!source.includes('async function confirmReturnedPayment()')) return source;
  // Match the previous purchase body after the separately tested order-save and account checks.
  source = source.replace('  const initiatingOwner = accountStore.owner();\n','')
    .replace('  const buyer = accountStore.snapshot();\n  if (!paymentUser || paymentUser.isAnonymous || paymentUser.uid !== buyer.owner ||\n      (initiatingOwner && initiatingOwner !== buyer.owner)) {','  if (!paymentUser || paymentUser.isAnonymous) {')
    .replace('  // The local draft is saved synchronously; its optional cloud backup can overlap order preparation.\n  void saveCurrentAiConversation().catch(e => console.warn(\'결제 전 상담 저장 실패\', e));', "  // 결제창으로 이동하기 전에 현재 상담을 로컬/클라우드 기록에 확실히 저장합니다.\n  try { await saveCurrentAiConversation(); } catch (e) { console.warn('결제 전 상담 저장 실패', e); }")
    .replace('  const draft = reserveQuestionPackOrder(paymentUser.uid, packId);\n  const orderId = draft.id;',previousCheckout.match(/^  const orderId = 'TAK-'[^\n]+/m)[0])
    .replace("      if (!draft.write) draft.write = db.collection('paymentOrders')", "      await db.collection('paymentOrders')")
    .replace('      }).catch(error => {\n        draft.write = null;\n        throw error;\n      });','      });')
    .replace('    unsubmittedPackOrder = null;\n    PayApp.payrequest();','    PayApp.payrequest();')
    .replace(/      let timeout;\n      try \{\n        \/\/ An offline Firestore write[^]*?        clearTimeout\(timeout\);\n      \}\n/,'')
    .replace("    if (readPendingPayment()?.orderId === orderId) localStorage.removeItem('taekilso_pending_order');","    localStorage.removeItem('taekilso_pending_order');");
  function restore(start,end,oldStart=start) {
    const from=source.indexOf(start),to=source.indexOf(end,from);
    const oldFrom=previousCheckout.indexOf(oldStart),oldTo=previousCheckout.indexOf(end,oldFrom);
    assert(from>=0&&to>=from&&oldFrom>=0&&oldTo>oldFrom,'Missing payment return contract boundary');
    source=source.slice(0,from)+previousCheckout.slice(oldFrom,oldTo)+source.slice(to);
  }
  const orderDeclaration="  const orderId = 'TAK-'";
  restore(orderDeclaration,orderDeclaration,'  let creditsBeforePurchase = null;');
  restore('async function getQuestionCreditsFromServer','async function getQuestionCreditsFromServer','/* 질문권처럼 소모성이라');
  restore('async function refreshQuestionCreditUI','async function payPremium()','async function waitForVerifiedQuestionPack');
  restore('function readPendingPayment()','async function checkPremiumOnServer','(async function checkPremiumReturn()');
  return source.replace('      paymentUid: paymentUser.uid,\n      activeConversationId:', '      creditsBeforePurchase,\n      paymentUid: paymentUser.uid,\n      activeConversationId:')
    .replace('      amount: PREMIUM_PRICE,\n      paymentUid: uidForOrder,','      amount: PREMIUM_PRICE,')
    .replace('    if (verifiedPremium && !readPendingPayment()?.product) {','    if (verifiedPremium) {');
};
