const fs = require('node:fs');
const cp = require('node:child_process');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');

module.exports = function normalizeAdminMembership(page) {
  const current = fs.readFileSync('src/home/administrator.js','utf8').replace(/\r\n/g,'\n').trimEnd();
  assert.equal(createHash('sha256').update(current).digest('hex'),
    '612731870b8a7bdaeff72332deceefa33ab4585ee557055fea4d88d0def00534');
  assert.match(current, /mountMemberGrant\(panel, adminPermState\.uid, adminPermState\.label\)/);
  // In exclusive mode the browser can make the whole page inert even for a display:none dialog.
  assert.match(current, /const adminView = document\.getElementById\('view-admin'\);\s*adminView\.appendChild\(dialog\)/);
  assert.match(page, /body\.admin-exclusive-mode > :not\(main,\.topbar,#toastHost,script,style\)/);
  const routeState = "const visible=admin.classList.contains('visible') && !admin.hidden;";
  const observeRoute = "  new MutationObserver(syncAdminExclusiveMode).observe(document.getElementById('view-admin'),{attributes:true,attributeFilter:['class','hidden']});\n";
  for (const change of [routeState, observeRoute]) assert.equal(page.split(change).length,2);
  assert.equal(page.split(current).length,2,'Mount the verified member management module exactly once');
  const previous = cp.execFileSync('git',['show','47c4e70b247f01a26bec48701091dbccd361c6a8:src/home/administrator.js'],{encoding:'utf8'}).replace(/\r\n/g,'\n').trimEnd();
  const signup = '오늘 신규 가입</dt><dd id="statNewMembersToday"';
  assert.equal(page.split(signup).length,2);
  return page.replace(signup,'오늘 접속 회원</dt><dd id="statActiveToday"').replace(current,()=>previous).replace(observeRoute,'').replace(routeState,
    "const visible=admin.style.display!=='none' && !admin.hidden &&\n      !admin.classList.contains('hidden') &&\n      getComputedStyle(admin).display!=='none';");
};
