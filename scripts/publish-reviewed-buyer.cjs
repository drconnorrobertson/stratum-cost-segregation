'use strict';
// Retain the reviewed buyer guide while preserving generated navigation, assets and footer.
const fs=require('node:fs'),path=require('node:path');
module.exports=function publishReviewedBuyer(output){
 for (const [rel,marker] of [
 ['resources/buyers/cost-segregation-engagement-exclusions/index.html','id="dependency-checkpoints"'],
 ['resources/buyers/engineering-study-versus-desktop-analysis/index.html','id="inspection-evidence-comparison"'],
 ['resources/buyers/what-audit-support-actually-includes/index.html','id="support-scope-checkpoints"'],
 ['resources/buyers/fixed-fee-versus-percentage-fee/index.html','id="fee-model-calculator"'],
 ['resources/buyers/how-a-feasibility-estimate-differs-from-a-study/index.html','id="estimate-evidence-example"']
 ]) {
 const source=fs.readFileSync(path.join(__dirname,'..',rel),'utf8');
 const target=path.join(output,rel),current=fs.readFileSync(target,'utf8');
 const main=source.match(/<main\b[\s\S]*?<\/main>/)?.[0];
 if(!main||!main.includes(marker))throw Error('Reviewed exclusions guide is incomplete');
 const canonical='https://www.stratumcostsegregation.com/'+rel.replace(/index\.html$/,'');
 if(!current.includes('rel="canonical" href="'+canonical+'"'))throw Error('Unexpected buyer guide canonical');
 if(/<meta[^>]*content=["'][^"']*noindex/i.test(source))throw Error('Reviewed guide must remain indexable');
 let next=current.replace(/<main\b[\s\S]*?<\/main>/,()=>main);
 for(const pattern of [/<title>[\s\S]*?<\/title>/,/<meta name="description"[^>]*>/,/<meta property="og:title"[^>]*>/,/<meta property="og:description"[^>]*>/,/<script type="application\/ld\+json">[\s\S]*?<\/script>/]){
  const replacement=source.match(pattern)?.[0];
  if(!replacement||!pattern.test(next))throw Error('Missing reviewed guide metadata');
  next=next.replace(pattern,()=>replacement);
 }
 for(const match of next.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))JSON.parse(match[1]);
 if((next.match(/<h1(?:\s|>)/g)||[]).length!==1)throw Error('Reviewed guide needs one H1');
 fs.writeFileSync(target,next);
 console.log('Published reviewed buyer guide with generated shell preserved: '+rel);
 }
};