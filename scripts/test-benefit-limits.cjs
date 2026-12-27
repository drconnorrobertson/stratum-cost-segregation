const assert=require('node:assert/strict'),path=require('node:path');
const api=require(path.resolve(process.argv[2]||'public/assets/owner-growth.js'));
assert.equal(api.calculate(1500,24000,32,100,500).net,5180);
assert.equal(api.calculate(1500,24000,32,0,500).net,-2500);
assert.equal(api.calculate(3500,10000,24,100,0).net,-1100);
assert.equal(api.calculate(1500,0,0,100,0).breakEvenDeduction,null);
for(const v of [[1500,1e308,32,100,500],[1e308,10000,24,100,1e308],[1500,10000,1e-300,100,0],[1500,10000,24,1e-300,0],[1500,10000,24,100,Number.MAX_SAFE_INTEGER],[1500,NaN,24,100,0],[0,10000,24,100,0],[1500,10000,24,101,0]])assert.throws(()=>api.calculate(...v));
const r=api.calculate(100000000,1000000000,40,100,5000);assert.equal(r.taxReduction,400000000);assert.equal(r.net,299995000);
console.log('PASS: 5 independently checked comparisons and 8 overflow/invalid/boundary inputs');
