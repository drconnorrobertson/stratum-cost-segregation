// Downloadable working copy for this individually reviewed page only.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=function(root){
const target=path.join(root,"resources/buyers/cpa-implementation-responsibility-checklist/index.html");let s=fs.readFileSync(target,'utf8');const link="<p class=\"working-copy-download\"><a href=\"/assets/cpa-implementation-handoff.csv\" download> Download the CPA implementation responsibility checklist (CSV)</a></p>";
if(!s.includes(link)){const pos=s.indexOf("A handoff checklist with completion evidence</h2>");assert(pos>=0,'Missing reviewed heading');const end=s.indexOf('</section>',pos);assert(end>pos,'Missing reviewed section');s=s.slice(0,end)+link+s.slice(end);fs.writeFileSync(target,s);}
const followUp = `<h3>What if the preparer has a different schedule?</h3>
<p>Suppose your preparer has report v1 and the study provider sends v2 with a revised equipment list. Copy the discrepancy row for each affected item. Give it a short name, such as “Kitchen equipment, row 12,” and mark it open. Ask the study provider for the replacement schedule and a list of changes. Record who will supply it and when.</p>
<p>Once the schedule arrives, give the preparer a separate task to confirm which version they used. Keep the original file marked “superseded.” Close the item when the preparer identifies the matching schedule and return version or documents why no change was needed. If the return was already filed, leave the filing decision with the preparer and record their response.</p>`;
if (!s.includes(followUp)) {
  assert(s.includes(link), 'Missing checklist download');
  s = s.replace(link, link + followUp);
  fs.writeFileSync(target, s);
}
const csv="Work item,Responsible person,Status,Completion evidence reference,Report version,Return version,Open question,Agreed due date\r\nDeliver the final report,,,,,,,\r\nReconcile the starting records,,,,,,,\r\nReview implementation procedure,,,,,,,\r\nPrepare filing entries and schedules,,,,,,,\r\nReview state treatment,,,,,,,\r\nResolve a discrepancy (copy for each open item),,,,,,,\r\nConfirm filing and retain records,,,,,,,\r\n";
fs.mkdirSync(path.join(root,'assets'),{recursive:true});fs.writeFileSync(path.join(root,'assets',"cpa-implementation-handoff.csv"),csv);
const rows=csv.trimEnd().split(/\r?\n/).map(r=>r.split(','));assert.equal(rows.length,8);for(const row of rows){assert.equal(row.length,8);for(const cell of row)assert(!/^[=+@-]/.test(cell),'Unsafe spreadsheet cell');}assert.equal(s.split(link).length-1,1,'Duplicate worksheet link');console.log('Verified working-copy download: '+"cpa-implementation-handoff.csv");
};
