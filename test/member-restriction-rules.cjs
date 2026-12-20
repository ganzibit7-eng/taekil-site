'use strict';

// Fixtures for Firebase Rules projects.test. No requests touch a member document.
const {createHash} = require('node:crypto');
const digest = text => createHash('sha256').update(text).digest('hex');
const base = '/databases/(default)/documents/';
const instant = '2026-11-26T04:00:00.000Z';
const now = Date.parse(instant);
const uid = 'example-member';
const email = 'sample@example.invalid';
const google = 'test-google-account';
const member = {uid, token:{email, email_verified:true, auth_time:now / 1000 - 3,
  firebase:{sign_in_provider:'google.com', identities:{'google.com':[google]}}}};
const kakao = {uid:'kakao_12345', token:{auth_time:now / 1000, firebase:{sign_in_provider:'custom'}}};
const accountPath = 'users/' + uid + '/sajuProfiles/example';
const googleKey = digest('provider:google.com:' + google);
const uidKey = digest('uid:' + uid);
const session = 'rejoinBlockKeys/SESSION-' + uidKey;
const tests = [];

function check(name, expectation, options = {}) {
  const {auth = member, path = accountPath, method = 'get', existing, payload, docs = {}} = options;
  const req = {method, path:base + path, time:instant};
  if (auth) req.auth = auth;
  if (payload) req.resource = {data:payload};
  const identities = [uidKey, googleKey, digest('uid:' + kakao.uid), digest('email:' + email)];
  const all = new Set([session, 'rejoinBlockKeys/SESSION-' + digest('uid:' + kakao.uid), ...Object.keys(docs)]);
  for (const key of identities) {
    for (const collection of ['memberBanKeys','memberRejoinKeys','rejoinBlockKeys']) all.add(collection + '/' + key);
  }
  const mocks = [];
  for (const doc of all) {
    const args = [{exactValue:base + doc}];
    mocks.push({function:'exists', args, result:{value:Object.hasOwn(docs, doc)}});
    mocks.push({function:'get', args, result:{value:docs[doc] ? {data:docs[doc]} : null}});
  }
  tests.push({name, test:{expectation, request:req, functionMocks:mocks,
    ...(existing ? {resource:{data:existing}} : {})}});
}

check('active Google member opens own vault', 'ALLOW');
check('foreign vault stays private', 'DENY', {path:'users/another/sajuProfiles/example'});
check('anonymous visitor cannot read a member', 'DENY', {auth:null});
check('active Kakao member uses own vault', 'ALLOW', {auth:kakao,path:'users/' + kakao.uid + '/aiConversations/example'});
check('original session cannot rewrite a deleted profile', 'DENY', {method:'create',path:'users/' + uid,
  payload:{premium:false},docs:{['memberBanKeys/' + uidKey]:{banId:'example-ban'}}});
check('same Google identity with a new UID cannot register during cooldown', 'DENY', {
  method:'create', path:'users/' + uid, payload:{premium:false},
  docs:{['rejoinBlockKeys/' + googleKey]:{rejoinAllowedAtMs:now + 10000}}});
check('legacy cooldown mirror is respected', 'DENY', {docs:{['memberRejoinKeys/' + uidKey]:{untilMs:now + 1}}});
check('automatic expiry permits access at the boundary', 'ALLOW', {docs:{['rejoinBlockKeys/' + uidKey]:{rejoinAllowedAtMs:now}}});
check('released identity rejects token authenticated before deletion', 'DENY', {docs:{[session]:{revokedAuthTimeThrough:now / 1000 - 2}}});
check('same UID may rejoin after a fresh sign-in', 'ALLOW', {auth:{...member,token:{...member.token,auth_time:now / 1000}},
  docs:{[session]:{revokedAuthTimeThrough:now / 1000 - 2}}});
check('Kakao fixed UID cannot read a retained dispute during restriction', 'DENY', {auth:kakao,path:'inquiries/example',
  existing:{ownerUid:kakao.uid},docs:{['memberBanKeys/' + digest('uid:' + kakao.uid)]:{banId:'example-ban'}}});
check('provider-less legacy token recognizes verified identity', 'DENY', {
  auth:{uid,token:{email,email_verified:true}}, docs:{['memberBanKeys/' + digest('email:' + email)]:{banId:'example-ban'}}});
check('unverified email cannot inherit another member restriction', 'ALLOW', {
  auth:{uid,token:{email,email_verified:false}}, docs:{['memberBanKeys/' + digest('email:' + email)]:{banId:'example-ban'}}});
check('owner may read a retained order', 'ALLOW', {path:'paymentOrders/example',existing:{uid}});
check('disabled membership cannot read retained orders', 'DENY', {path:'paymentOrders/example',existing:{uid},
  docs:{['memberBanKeys/' + uidKey]:{banId:'example-ban'}}});
const order = {uid,amount:1900,product:'ai_question_pack_5',status:'pending',createdAt:instant};
check('valid enabled checkout continues to accept the existing product', 'ALLOW', {method:'create',path:'paymentOrders/example',
  payload:order,docs:{'siteSettings/checkout':{enabled:true}}});
check('a restriction also protects direct checkout', 'DENY', {method:'create',path:'paymentOrders/example',
  payload:order,docs:{'siteSettings/checkout':{enabled:true},['memberBanKeys/' + googleKey]:{banId:'example-ban'}}});
check('client cannot enumerate private restriction markers', 'DENY', {path:'rejoinBlockKeys/anything'});
const admin = {...member, token:{...member.token, email:'green092432@gmail.com'}};
check('verified site administrator may list another member', 'ALLOW', {method:'list',path:'users/other-member',auth:admin});
check('ordinary member cannot list another member', 'DENY', {method:'list',path:'users/other-member'});
check('unverified administrator address cannot list another member', 'DENY', {method:'list',path:'users/other-member',
  auth:{...admin,token:{...admin.token,email_verified:false}}});
check('stale administrator token after own withdrawal is denied', 'DENY', {method:'list',path:'users/other-member',auth:admin,
  docs:{[session]:{revokedAuthTimeThrough:now/1000 - 2}}});

// All entitlement paths are simulated. No member data is read or written.
const exampleId='c'.repeat(64);
function review(name,expected,kind='newyear',options={}){
  const annual=kind==='newyear',id=annual?'2027':exampleId;
  const path='users/'+uid+'/reportReviews/'+kind+'_'+id;
  const ref=annual?'newyearReports/'+digest(uid)+'_2027':'users/'+uid+'/'+kind+'Reports/'+id;
  const doc=annual?{ownerUid:uid,status:'ready'}:{ready:true,report:{body:['chapter'],event:'계약'}};
  const payload={kind,consent:false,alias:'익명',benefit:false,topic:kind,reportId:id,rating:4,text:'도움이 되었어요.',revision:1,updatedAt:instant};
  const {patch,source,method='create',...other}=options;
  check('review '+name,expected,{path,method,docs:{[ref]:{...doc,...source}},payload:{...payload,...patch},...other});
}
for(const kind of ['newyear','seohwa','dogyeom','ijun','mujin','relationship','date'])review(kind+' finished','ALLOW',kind);
review('guest denied','DENY','newyear',{auth:null});
review('someone else denied','DENY','date',{auth:kakao});
review('no result yet','DENY','newyear',{source:{status:'pending'}});
review('trial only','DENY','newyear',{docs:{}});
review('wrong owner','DENY','newyear',{source:{ownerUid:'unknown'}});
review('unfinished','DENY','mujin',{source:{report:{}}});
review('preview only','DENY','ijun',{source:{ready:false}});
review('admin example','DENY','newyear',{source:{adminGrant:true}});
review('other admin example','DENY','seohwa',{source:{adminGrant:true}});
review('expired','DENY','relationship',{source:{reportExpiresAt:'2025-10-01T02:00:00.000Z'}});
review('forged key','DENY','newyear',{patch:{reportId:'2028'}});
review('no arbitrary keys','DENY','newyear',{patch:{public:true}});
review('invalid rating','DENY','newyear',{patch:{rating:6}});
review('spaces only','DENY','newyear',{patch:{text:'  \n '}});
review('too long','DENY','newyear',{patch:{text:'가'.repeat(501)}});
review('update','ALLOW','date',{method:'update',existing:{revision:1},patch:{revision:2}});
review('stale edit','DENY','date',{method:'update',existing:{revision:2},patch:{revision:2}});
review('delete own','ALLOW','newyear',{method:'delete',payload:undefined,existing:{revision:1}});
review('cannot read another','DENY','newyear',{method:'get',auth:kakao,payload:undefined});
review('owner read','ALLOW','date',{method:'get',payload:undefined});
review('admin list','ALLOW','date',{method:'list',auth:admin,payload:undefined});
review('valid opt-in','ALLOW','newyear',{patch:{consent:true,alias:'김••'}});
review('moving date','ALLOW','date',{source:{report:{event:'이사'}},patch:{topic:'moving'}});
review('opening date','ALLOW','date',{source:{report:{event:'개업'}},patch:{topic:'opening'}});
review('wrong product','DENY','date',{patch:{topic:'opening'}});
review('full name denied','DENY','newyear',{patch:{alias:'김가상',consent:true}});
review('owner cannot publish','DENY','seohwa',{patch:{decision:'approved'}});
const post='abcdef0123456789abcd';
const privateReview='users/'+uid+'/reportReviews/newyear_2027';
const copy={text:'가상 문장',rating:2,alias:'가••',benefit:false,topic:'newyear'};
const original={...copy,consent:true,revision:1,kind:'newyear',reportId:'2027',updatedAt:instant};
const approved={...original,decision:'approved',publication:post};
const refPath='reviewLinks/'+post;
const refs={[refPath]:{uid,review:'newyear_2027'},[privateReview]:approved};
const apply={path:privateReview,method:'update',auth:admin,existing:original,payload:approved};
check('moderator accepts consent','ALLOW',apply);
check('moderator cannot alter text','DENY',{...apply,payload:{...approved,text:'edited'}});
check('moderator cannot change rating','DENY',{...apply,payload:{...approved,rating:5}});
check('no forced consent','DENY',{...apply,existing:{...original,consent:false}});
check('reviewer cannot approve','DENY',{...apply,auth:member});
check('hold with reason','ALLOW',{...apply,payload:{...original,decision:'개인정보 포함',publication:''}});
const visitor={path:'reviewCopies/'+post,method:'get',auth:null,existing:copy,docs:refs};
check('guest can view approved copy','ALLOW',visitor);
check('guest cannot list copies','DENY',{...visitor,method:'list'});
check('guest cannot read link','DENY',{...visitor,path:refPath,existing:refs[refPath]});
check('no extra fields','DENY',{...visitor,existing:{...copy,email}});
check('inactive after author edit','DENY',{...visitor,docs:{...refs,[privateReview]:original}});
check('no exposure after deletion','DENY',{...visitor,docs:{...refs,[privateReview]:null}});
check('approval does not cover a different text','DENY',{...visitor,existing:{...copy,text:'changed'}});
check('withdrawn consent','DENY',{...visitor,docs:{...refs,[privateReview]:{...approved,consent:false}}});
check('owner can unpublish','ALLOW',{...visitor,method:'delete',auth:member});
check('third party cannot unpublish','DENY',{...visitor,method:'delete',auth:kakao});
check('guest cannot post','DENY',{...visitor,method:'create',existing:undefined,payload:copy});
check('only timestamp in public listing','DENY',{path:'reviewBoards/all/notices/'+post,method:'create',auth:admin,payload:{at:instant,uid}});
check('moderator can add notice','ALLOW',{path:'reviewBoards/all/notices/'+post,method:'create',auth:admin,payload:{at:instant}});
for (const kind of ['newyear','seohwa','dogyeom','ijun','mujin','date','relationship']) {
  review(kind+' coupon reader','ALLOW',kind,{source:{couponGrantId:'mock-used-pass'},patch:{alias:'김••',consent:true}});
}
check('disclose sponsored pass on approval','ALLOW',{...apply,payload:{...approved,benefit:true}});
check('disclosure must match','DENY',{...visitor,existing:{...copy,benefit:true}});
module.exports = tests;
