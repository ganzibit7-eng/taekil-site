const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const analytics = require('./admin-analytics-core.js');

test('historical orders include Korean calendar endpoints and legacy approval dates exactly once', async () => {
  const docs = {
    early: {paidAt:{timestampValue:'2024-02-28T14:59:59.999Z'}},
    first: {createdAt:{timestampValue:'2024-01-01T00:00:00.000Z'}, paidAt:{timestampValue:'2024-02-28T15:00:00.000Z'}},
    last: {createdAtMs:{integerValue:String(Date.parse('2024-02-29T14:59:59.999Z'))}, pay_date:{stringValue:'2024-02-29 23:59:59'}},
    legacy: {pay_date:{stringValue:'20240229000100'}},
    next: {paidAtMs:{integerValue:String(Date.parse('2024-02-29T15:00:00.000Z'))}, pay_date:{stringValue:'2024-03-01 00:00:00'}}
  };
  const window = {TaekilAnalytics:analytics};
  async function fetch(_url, options) {
    const {structuredQuery:query} = JSON.parse(options.body);
    assert.equal(query.from[0].collectionId, 'paymentOrders');
    const [lower, upper] = query.where.compositeFilter.filters.map(entry => entry.fieldFilter);
    assert.equal(lower.op, 'GREATER_THAN_OR_EQUAL');
    assert.equal(upper.op, 'LESS_THAN');
    const field = lower.field.fieldPath;
    const type = Object.keys(lower.value)[0];
    const normalize = value => type === 'integerValue' ? Number(value) : value;
    const matches = Object.entries(docs).filter(([,data]) => {
      if (!data[field]) return false;
      const value = normalize(data[field][type]);
      return value >= normalize(lower.value[type]) && value < normalize(upper.value[type]);
    });
    return {ok:true,json:async () => matches.map(([id,fields]) => ({document:{name:'paymentOrders/' + id, fields}}))};
  }
  vm.runInNewContext(fs.readFileSync(require.resolve('./admin-stat-reads.js'),'utf8'), {
    window,fetch,AbortController,setTimeout,clearTimeout
  });
  const reads = window.TaekilStatReads.create('example',{getIdToken:async () => 'local'},new AbortController().signal);
  const result = await reads.periodOrders('2024-02-29','2024-02-29');
  assert.equal(result.capped,false);
  assert.deepEqual(result.docs.map(doc => doc.id).sort(),['first','last','legacy']);
});
