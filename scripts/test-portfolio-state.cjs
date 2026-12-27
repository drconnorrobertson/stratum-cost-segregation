const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const h=fs.readFileSync(process.argv[2],'utf8'),code=h.match(/<script>\s*\(\(\) => \{\s*const form = document.getElementById\('portfolio-fee-form'\);[\s\S]*?<\/script>/)[0].replace(/^<script>|<\/script>$/g,'');
const ev={},pending=[],result={textContent:''},breakdown={items:[],replaceChildren(){this.items=[]},appendChild(x){this.items.push(x)}};
const form={elements:{sizes:{value:''}},addEventListener:(e,f)=>ev[e]=f};
vm.runInNewContext(code,{document:{getElementById:id=>id==='portfolio-fee-form'?form:id==='portfolio-fee-result'?result:breakdown,createElement:()=>({})},fetch:()=>new Promise((resolve,reject)=>pending.push({resolve,reject})),Intl,Number});
const submit=value=>{form.elements.sizes.value=value;return ev.submit({preventDefault(){}})};
const resolve=p=>p.resolve({ok:true,json:async()=>({minimumPerProperty:2000,perSquareFoot:1})});
(async()=>{
let job=submit('1500\n2500\n4200');resolve(pending.shift());await job;assert.match(result.textContent,/\$8,700.00/);assert.equal(breakdown.items.length,3);
job=submit('1500\n1500\n1500');resolve(pending.shift());await job;assert.match(result.textContent,/\$6,000.00/);
for(const value of ['', '0','-1','1e309','100000001',Array(101).fill('1').join('\n')]){await submit(value);assert.match(result.textContent,/Enter 1/);assert.equal(breakdown.items.length,0);}
const old=submit('2000'),a=pending.shift();const latest=submit('3500'),b=pending.shift();resolve(b);await latest;resolve(a);await old;assert.match(result.textContent,/\$3,500.00/);
job=submit('8000');const stale=pending.shift();ev.input();resolve(stale);await job;assert.match(result.textContent,/Calculate again/);assert.equal(breakdown.items.length,0);
job=submit('9000');const fail=pending.shift();await submit('0');fail.reject(Error('offline'));await job;assert.match(result.textContent,/Enter 1/);
job=submit('2000');pending.shift().reject(Error('offline'));await job;assert.match(result.textContent,/temporarily unavailable/);
console.log('PASS: portfolio/minimum arithmetic, six invalid/boundary inputs, out-of-order responses, in-flight edit, stale failure and current failure');
})().catch(e=>{console.error(e);process.exitCode=1});
