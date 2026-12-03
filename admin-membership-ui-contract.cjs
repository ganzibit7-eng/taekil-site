const fs = require('node:fs');
const cp = require('node:child_process');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');

module.exports = function normalizeAdminMembership(page) {
  const current = fs.readFileSync('src/home/administrator.js','utf8').replace(/\r\n/g,'\n').trimEnd();
  assert.equal(createHash('sha256').update(current).digest('hex'),
    '46a8c173cfa81094372322cd5c48759d6e7a0245d10e570661440651cd8f6198');
  assert.match(current, /mountMemberGrant\(panel, details\.dataset\.grantRecipient, details\.dataset\.grantLabel\)/);
  // In exclusive mode the browser can make the whole page inert even for a display:none dialog.
  assert.match(current, /const adminView = document\.getElementById\('view-admin'\);\s*adminView\.appendChild\(dialog\)/);
  assert.match(page, /body\.admin-exclusive-mode > :not\(main,\.topbar,#toastHost,script,style\)/);
  const routeState = "const visible=admin.classList.contains('visible') && !admin.hidden;";
  const observeRoute = "  new MutationObserver(syncAdminExclusiveMode).observe(document.getElementById('view-admin'),{attributes:true,attributeFilter:['class','hidden']});\n";
  for (const change of [routeState, observeRoute]) assert.equal(page.split(change).length,2);
  assert.equal(page.split(current).length,2,'Mount the verified member management module exactly once');
  const previous = cp.execFileSync('git',['show','47c4e70b247f01a26bec48701091dbccd361c6a8:src/home/administrator.js'],{encoding:'utf8'}).replace(/\r\n/g,'\n').trimEnd();
  return page.replace(current,()=>previous).replace(observeRoute,'').replace(routeState,
    "const visible=admin.style.display!=='none' && !admin.hidden &&\n      !admin.classList.contains('hidden') &&\n      getComputedStyle(admin).display!=='none';");
};
