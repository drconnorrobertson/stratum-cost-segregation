'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'public');
const html=fs.readFileSync(path.join(root,'blog/land-value-allocation-cost-segregation/index.html'),'utf8');
const code=html.match(/<script id="basis-bridge-code">([\s\S]*?)<\/script>/);
assert.ok(code,'Generated allocation checker script is missing');
assert.equal((html.match(/id="basis-bridge-code"/g)||[]).length,1);
assert.match(html,/id="basis-bridge-result"[^>]*role="status"/);
assert.match(html,/id="basis-bridge-form"[^>]*novalidate/);
const nodes={};
for(const key of ['total','land','building','furnishings'])nodes['basis-'+key]={value:''};
nodes['basis-bridge-result']={textContent:''};
nodes['basis-bridge-submit']={disabled:true};
let submit;
nodes['basis-bridge-form']={addEventListener:(event,fn)=>{assert.equal(event,'submit');submit=fn;}};
vm.runInNewContext(code[1],{document:{getElementById:id=>{assert.ok(nodes[id],'Unexpected DOM lookup '+id);return nodes[id];}},Intl,Number,String,Error});
assert.equal(nodes['basis-bridge-submit'].disabled,false);
assert.equal(typeof submit,'function');
let cases=0;
function check(values,expected){
 ['total','land','building','furnishings'].forEach((key,i)=>nodes['basis-'+key].value=values[i]);
 let prevented=false;submit({preventDefault(){prevented=true;}});
 assert.ok(prevented,'Form must not navigate or transmit inputs');
 assert.ok(nodes['basis-bridge-result'].textContent.includes(expected),JSON.stringify(values)+' => '+nodes['basis-bridge-result'].textContent);
 cases++;
}
check(['800000','200000','540000','60000'],'Arithmetic matches');
check(['800000','200000','600000','60000'],'exceed the approved total by $60,000.00');
check(['800000','200000','500000','60000'],'$40,000.00 remains unassigned');
check(['600000','150000','450000','0'],'Arithmetic matches');
check(['0.30','0.10','0.20','0'],'Arithmetic matches');
check(['1.01','0.25','0.75','0.01'],'Arithmetic matches');
check(['1','0','0','0'],'$1.00 remains unassigned');
check(['1','0','0','1.01'],'exceed the approved total by $0.01');
check(['1000000000000','1000000000000','0','0'],'Arithmetic matches');
check(['1000000000000','1000000000000','1000000000000','1000000000000'],'$2,000,000,000,000.00');
check(['1000000000000.01','0','0','0'],'no more than $1 trillion');
check(['999999999999999999999','0','0','0'],'no more than $1 trillion');
for(const invalid of ['','-1','NaN','Infinity','1e3','1,000','$10','1.001','.5']){
 check(['100',invalid,'100','0'],'No allocation conclusion');
}
check(['0','0','0','0'],'must be greater than zero');
check([' 100.00 ',' 25.00 ','75','0'],'Arithmetic matches');
console.log('Generated basis bridge checker: '+cases+' arithmetic, boundary and validation cases passed.');
