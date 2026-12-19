const fs=require('fs'),path=require('path'),assert=require('assert');
const root=path.join(__dirname,'../public'),base='https://www.stratumcostsegregation.com';
const providers=require('../content/competitor-comparisons/providers.json'),pairs=require('../content/competitor-comparisons/head-to-head.json'),evidence=require('../content/competitor-comparisons/buyer-evidence.json');
const sitemap=fs.readFileSync(path.join(root,'sitemap.xml'),'utf8'),files=[],titles=new Set();
function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,entry.name);if(entry.isDirectory())walk(f);else if(entry.name==='index.html')files.push(f);}}walk(path.join(root,'compare'));
for(const f of files){const h=fs.readFileSync(f,'utf8'),route='/'+path.relative(root,path.dirname(f)).split(path.sep).join('/')+'/';const title=h.match(/<title>(.*?)<\/title>/)[1];assert(!titles.has(title),'duplicate title '+title);titles.add(title);assert(h.includes('rel="canonical" href="'+base+route+'"'));assert.equal(sitemap.split('<loc>'+base+route+'</loc>').length-1,1);assert.equal((h.match(/<h1\b/g)||[]).length,1);assert(!/AggregateRating|"@type":"Review"/.test(h));
 for(const m of h.matchAll(/href="(\/[^\"]*)"/g)){const u=new URL(m[1].replaceAll('&amp;','&'),base);const target=path.join(root,u.pathname,u.pathname.endsWith('/')?'index.html':'');assert(fs.existsSync(target),route+' missing '+u.pathname);if(u.hash&&target.endsWith('.html'))assert(fs.readFileSync(target,'utf8').includes('id="'+u.hash.slice(1)+'"'),route+' missing anchor '+u.pathname+u.hash);}
 for(const m of h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g))JSON.parse(m[1]);
}
for(const p of providers){const h=fs.readFileSync(path.join(root,'compare',p.slug+'-vs-stratum/index.html'),'utf8');assert(h.includes('id="pricing"'));assert(h.includes('id="reviews"'));assert(h.includes('not a customer rating'));if(evidence[p.slug]){assert(h.includes(evidence[p.slug].priceSource));assert(h.includes(evidence[p.slug].priceDate));}}
for(const provider of providers){
 const slug=provider.slug,pricingRoute='/compare/'+slug+'-pricing/';
 const pricing=fs.readFileSync(path.join(root,pricingRoute,'index.html'),'utf8');
 assert(pricing.includes('/compare/'+slug+'-alternatives/'),pricingRoute+' missing alternatives link');
 assert(pricing.includes('/compare/'+slug+'-vs-stratum/'),pricingRoute+' missing direct comparison link');
 for(const suffix of ['-alternatives','-vs-stratum']){
  const route='/compare/'+slug+suffix+'/';
  assert(fs.readFileSync(path.join(root,route,'index.html'),'utf8').includes(pricingRoute),route+' missing pricing link');
 }
}
for(const pair of pairs){const route='/compare/'+pair.a+'-vs-'+pair.b+'/';assert(fs.existsSync(path.join(root,route,'index.html')));for(const slug of [pair.a,pair.b])for(const suffix of ['-alternatives','-vs-stratum'])assert(fs.readFileSync(path.join(root,'compare',slug+suffix,'index.html'),'utf8').includes(route));}
console.log(JSON.stringify({comparisonPages:files.length,providerEntries:providers.length,headToHeads:pairs.length,pricingResearchSources:Object.keys(evidence).length,uniqueTitles:true,canonicals:true,internalLinksAndAnchors:true,reciprocalPairLinks:true,reviewDisclosures:true}));
