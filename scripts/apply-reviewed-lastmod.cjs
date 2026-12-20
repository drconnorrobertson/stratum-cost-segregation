'use strict';
// Apply only explicitly reviewed editorial dates after generated routing and pricing passes.
const fs=require('node:fs'),path=require('node:path');
module.exports=function applyReviewedDates(outputRoot){
 const dates=JSON.parse(fs.readFileSync(path.join(__dirname,'../content/reviewed-content-lastmod.json'),'utf8'));
 const origin='https://www.stratumcostsegregation.com',file=path.join(outputRoot,'sitemap.xml');
 for(const [route,date]of Object.entries(dates)){
  if(!/^\/[a-z0-9\/-]+\/$/.test(route)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date)))throw Error('Invalid reviewed content date: '+route);
  const html=fs.readFileSync(path.join(outputRoot,route,'index.html'),'utf8');
  if(!html.includes('rel="canonical" href="'+origin+route+'"')||/<meta[^>]*content=["'][^"']*noindex/i.test(html))throw Error('Reviewed page must be canonical and indexable: '+route);
 }
 const found=new Set();
 let xml=fs.readFileSync(file,'utf8').replace(/<url>\s*<loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g,(all,url,body)=>{
  const u=new URL(url),date=u.origin===origin?dates[u.pathname]:null;if(!date)return all;
  found.add(u.pathname);
  const prior=body.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1];
  const modified=prior&&/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(prior)&&prior.slice(0,10)>date?prior:date;
  const tag='<lastmod>'+modified+'</lastmod>';
  return '<url><loc>'+url+'</loc>'+(/<lastmod>[^<]*<\/lastmod>/.test(body)?body.replace(/<lastmod>[^<]*<\/lastmod>/,tag):tag+body)+'</url>';
 });
 for(const route of Object.keys(dates))if(!found.has(route))throw Error('Reviewed page missing from final sitemap: '+route);
 fs.writeFileSync(file,xml);console.log('Reviewed editorial dates verified for '+found.size+' final sitemap entries.');
};
