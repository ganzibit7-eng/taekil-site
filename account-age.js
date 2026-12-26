(() => {
  'use strict';
  const checkbox = document.getElementById('authAgeConfirmed');
  const ageDialog = document.getElementById('accountAgeCheck');
  const actions = document.querySelectorAll('#authOverlay button[data-provider]');
  const ageRow = checkbox.closest('label');
  const hintKey = 'taekilso_returning_member';
  const redirectKey = 'taekilso_age_redirect';
  let verifiedUid, lookup, connection, approvedUid, pendingCheck, activeProvider;
  let loginOffer, returnedOffer;
  const uidNow = () => window.firebase?.auth()?.currentUser?.uid;
  function sync() {
    for (const button of actions) {
      button.disabled = !!activeProvider || !!connection || (!ageRow.hidden && !checkbox.checked);
    }
  }
  function open() {
    loginOffer = null;
    endProvider('kakao');
    let returning = false;
    try { returning = localStorage.getItem(hintKey) === '1'; } catch {}
    ageRow.hidden = returning;
    checkbox.checked = false;
    sync();
  }
  function finishCheck(accepted) {
    if (!pendingCheck) return;
    const {uid, resolve} = pendingCheck;
    pendingCheck = null;
    ageDialog.close();
    resolve(accepted && uid === uidNow());
  }
  ageDialog.addEventListener('cancel', event => {
    event.preventDefault();
    finishCheck(false);
  });
  ageDialog.addEventListener('submit', event => {
    event.preventDefault();
    finishCheck(event.submitter?.value === 'confirm');
  });
  function confirmCurrentAccount(uid) {
    return new Promise(resolve => {
      ageDialog.showModal();
      pendingCheck = {uid, resolve};
    });
  }
  checkbox.onchange = () => {
    sync();
    if(checkbox.checked)window.TaekilNextAction?.(actions[actions.length-1]);
  };
  open();
  function entry() {
    if (connection || activeProvider) return null;
    if (!ageRow.hidden && !checkbox.checked) { checkbox.focus(); return null; }
    return checkbox.checked && !ageRow.hidden ? 'signup' : 'login';
  }
  function beginProvider(name) {
    const intent = entry();
    if (!intent) return null;
    activeProvider = name;
    sync();
    return intent;
  }
  function reuseGuestConfirmation() {
    if (!ageRow.hidden && window.TaekilPrivacy?.confirmAge()) {
      checkbox.checked = true;
      sync();
    }
  }
  function endProvider(name) {
    if (activeProvider !== name) return;
    activeProvider = null;
    sync();
  }
  window.addEventListener('pageshow', event => {
    if (event.persisted) endProvider('kakao');
  });
  // A pre-login check belongs to the credential returned by this single provider operation.
  async function connect(operation, intent) {
    if (connection) throw Error('이미 로그인 중이에요.');
    approvedUid = null;
    let done;
    const wait = new Promise(resolve => { done = resolve; });
    connection = wait;
    sync();
    try {
      const result = await operation();
      if (intent === 'signup' && result?.user?.uid && result.user.uid === uidNow()) approvedUid = result.user.uid;
      return result;
    } finally {
      connection = null;
      done();
      sync();
    }
  }
  function setLoginOffer(offer) {
    loginOffer = ['tool','relationship-report','eunwol'].includes(offer?.route) ? offer : null;
  }
  function takeReturnedOffer(route) {
    if (returnedOffer?.route !== route) return null;
    const {comparison} = returnedOffer;
    loginOffer = returnedOffer.coupon ? returnedOffer : null;
    returnedOffer = null;
    return comparison;
  }
  // A coupon request follows only the comparison that initiated this sign-in.
  function takeCouponIntent(route, comparison) {
    if (!loginOffer?.coupon || loginOffer.route !== route || loginOffer.comparison !== comparison) return false;
    loginOffer = null;
    return true;
  }
  function rememberRedirect(state, intent, route) {
    sessionStorage.setItem(redirectKey, JSON.stringify({state,intent,route,
      offer:loginOffer?.route === route ? {...loginOffer, savedAt:Date.now()} : undefined}));
    loginOffer = null;
  }
  function returnRoute(state) {
    try {
      const saved = JSON.parse(sessionStorage.getItem(redirectKey) || 'null');
      if (!state || saved?.state !== state || !/^[a-z][a-z0-9-]{0,60}$/.test(saved.route || '')) return '';
      const viewRoute = ['newyear-example','newyear-personal'].includes(saved.route) ? 'newyear' : saved.route;
      if (!document.getElementById('view-' + viewRoute)) return '';
      if (saved.offer) {
        const age = Date.now() - saved.offer.savedAt;
        if (saved.route === saved.offer.route && age >= 0 && age < 10 * 60 * 1000) returnedOffer = saved.offer;
        delete saved.offer;
        sessionStorage.setItem(redirectKey, JSON.stringify(saved));
      }
      return saved.route;
    } catch { return ''; }
  }
  function takeRedirect(state) {
    try {
      const item = JSON.parse(sessionStorage.getItem(redirectKey) || 'null');
      sessionStorage.removeItem(redirectKey);
      return item?.state === state && item.intent === 'signup' ? 'signup' : 'login';
    } catch { return 'login'; }
  }
  function observe(uid) {
    if (pendingCheck && pendingCheck.uid !== uid) finishCheck(false);
    if (verifiedUid !== uid) verifiedUid = null;
    if (approvedUid !== uid) approvedUid = null;
    if (lookup?.uid !== uid) lookup = null;
  }
  function connectionFailure(error) {
    return error instanceof TypeError || error?.name === 'AbortError' ||
      ['unavailable','deadline-exceeded','cancelled','auth/network-request-failed'].includes(error?.code);
  }
  async function readConfirmation(ref, user, current) {
    let timer;
    try {
      return await Promise.race([ref.get({source:'server'}), new Promise((_, reject) => {
        timer = setTimeout(() => reject(Object.assign(Error('read timeout'), {code:'deadline-exceeded'})), 5500);
      })]);
    } catch (error) {
      if (!current() || !connectionFailure(error) || !user.getIdToken) throw error;
    } finally { clearTimeout(timer); }
    // A suspended WebKit stream can be unavailable while a normal HTTPS read still works.
    const project = firebase.app().options.projectId;
    const token = await user.getIdToken();
    if (!current()) throw Error('account changed');
    const controller = new AbortController();
    timer = setTimeout(() => controller.abort(), 9000);
    try {
      const response = await fetch('https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(project) +
        '/databases/(default)/documents/users/' + encodeURIComponent(user.uid) + '/accountChecks/age14?mask.fieldPaths=confirmed',
        {headers:{Authorization:'Bearer ' + token}, cache:'no-store', signal:controller.signal});
      const record = await response.json();
      if (response.status === 404 && record.error?.status === 'NOT_FOUND') return {exists:false};
      if (!response.ok) throw Object.assign(Error('confirmation read failed'), {
        code:response.status === 401 || response.status === 403 ? 'permission-denied' : 'unavailable'
      });
      if (record.name !== 'projects/' + project + '/databases/(default)/documents/' + ref.path)
        throw Object.assign(Error('invalid confirmation response'), {code:'unavailable'});
      return {exists:true, data:() => ({confirmed:record.fields?.confirmed?.booleanValue === true})};
    } finally { clearTimeout(timer); }
  }
  async function verify(job, ref) {
    const uid = job.uid;
    const current = () => uidNow() === uid && lookup === job;
    let cancelled = false;
    try {
      const doc = await readConfirmation(ref, firebase.auth().currentUser, current);
      if (!current()) return false;
      if (!doc.exists || doc.data()?.confirmed !== true) {
        if (connection) await connection;
        if (!current()) return false;
        if (approvedUid !== uid) {
          const accepted = await confirmCurrentAccount(uid);
          if (!current()) return false;
          if (!accepted) {
            cancelled = true;
            throw Error('age confirmation cancelled');
          }
          approvedUid = uid;
        }
        await db.runTransaction(async tx => {
          const saved = await tx.get(ref);
          if (!current() || approvedUid !== uid) throw Error('account changed');
          if (!saved.exists) tx.set(ref,{confirmed:true,confirmedAt:firebase.firestore.FieldValue.serverTimestamp()});
          else if (saved.data()?.confirmed !== true) throw Error('invalid confirmation');
        });
      }
      if (!current()) return false;
      verifiedUid = uid;
      try { localStorage.setItem(hintKey,'1'); } catch {}
      return true;
    } catch (error) {
      if (current()) {
        if (!cancelled && !['permission-denied','unauthenticated','auth/user-disabled','auth/user-token-expired'].includes(error?.code)) {
          showToast('로그인은 유지 중이에요. 연결이 돌아오면 연령 확인을 다시 시도해 주세요.');
          return false;
        }
        clearLocalKakaoSessionForBan();
        await firebase.auth().signOut();
        if (!uidNow() && !cancelled) {
          const notice = '연령 확인 기록을 확인하지 못했어요. 연결을 확인한 뒤 다시 로그인해 주세요.';
          if (document.getElementById('authOverlay').getClientRects().length) showAuthError(notice);
          else showToast(notice);
        }
      }
      return false;
    } finally { if (lookup === job && approvedUid === uid) approvedUid = null; }
  }
  function ensure(user) {
    if (!user?.uid || user.isAnonymous || user.uid !== uidNow()) return Promise.resolve(false);
    if (verifiedUid === user.uid) return Promise.resolve(true);
    if (lookup?.uid === user.uid) return lookup.promise;
    const job = {uid:user.uid};
    lookup = job;
    const ref = db.collection('users').doc(user.uid).collection('accountChecks').doc('age14');
    job.promise = verify(job,ref).finally(() => { if (lookup === job) lookup = null; });
    return job.promise;
  }
  window.TaekilAccountAge = {entry,open,sync,beginProvider,endProvider,reuseGuestConfirmation,connect,setLoginOffer,takeReturnedOffer,takeCouponIntent,rememberRedirect,returnRoute,takeRedirect,observe,ensure,
    confirmed:() => !!verifiedUid && verifiedUid === uidNow()};
})();
