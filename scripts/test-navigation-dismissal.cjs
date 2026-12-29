const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const script=fs.readFileSync(process.argv[2],'utf8');
let tests=0;
function setup(missing=false){
 const events={},navEvents={},attrs={'aria-expanded':'false','aria-label':'Open navigation'},span={textContent:'☰'};
 let focusCount=0,prevented=0;const classes=new Set(),bodyClasses=new Set();
 const toggle={getAttribute:k=>attrs[k],setAttribute:(k,v)=>attrs[k]=v,querySelector:()=>span,focus:()=>focusCount++};
 const menu={classList:{remove:k=>classes.delete(k)}};
 const nav={dataset:{},querySelector:()=>toggle,contains:el=>el===toggle||el===menu,addEventListener:(k,f)=>(navEvents[k]??=[]).push(f)};
 const document={getElementById:id=>missing?null:id==='main-nav'?nav:menu,body:{classList:{remove:k=>bodyClasses.delete(k)}},addEventListener:(k,f)=>(events[k]??=[]).push(f)};
 const context=vm.createContext({document});vm.runInContext(script,context);
 const open=()=>{attrs['aria-expanded']='true';attrs['aria-label']='Close navigation';classes.add('is-open');bodyClasses.add('menu-open');};
 const fire=(target,k,e)=>(target[k]||[]).forEach(f=>f(e));
 return {nav,menu,events,navEvents,attrs,classes,bodyClasses,open,context,focusCount:()=>focusCount,prevented:()=>prevented,escape:()=>fire(navEvents,'keydown',{key:'Escape',preventDefault:()=>prevented++}),fire};
}
let s=setup();s.open();s.escape();assert.equal(s.attrs['aria-expanded'],'false');assert.equal(s.focusCount(),1);assert.equal(s.prevented(),1);assert(!s.classes.size&&!s.bodyClasses.size);tests++;
s.escape();assert.equal(s.focusCount(),1);tests++;
s=setup();s.open();s.fire(s.events,'focusin',{target:s.menu});assert.equal(s.attrs['aria-expanded'],'true');assert.equal(s.focusCount(),0);tests++;
s=setup();s.open();s.fire(s.events,'focusin',{target:{}});assert.equal(s.attrs['aria-expanded'],'false');assert.equal(s.focusCount(),0);tests++;
s=setup();s.open();s.fire(s.events,'click',{target:{}});assert.equal(s.attrs['aria-expanded'],'false');tests++;
s=setup();s.open();s.fire(s.navEvents,'keydown',{key:'Enter'});assert.equal(s.attrs['aria-expanded'],'true');tests++;
s=setup();vm.runInContext(script,s.context);assert.equal(s.navEvents.keydown.length,1);assert.equal(s.events.focusin.length,1);tests++;
setup(true);tests++;
console.log('PASS navigation dismissal: '+tests+' state, focus, duplicate-load and missing-navigation cases');
