const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const read=name=>fs.readFileSync(require.resolve('../'+name),'utf8');
for(const suffix of ['','.min']){
 test('winter banner and snowfall '+(suffix||'source'),()=>{
  let small=false;
  const nodes=[];
  const window={matchMedia:()=>({matches:small})};
  const document={createElement:()=>({style:{}}),createDocumentFragment:()=>({appendChild:n=>nodes.push(n)})};
  vm.runInNewContext(read('occasions-themes'+suffix+'.js'),{window,document});
  const fx=window.OccasionFX;
  assert.equal(fx.displayText('🎄 عروض الشتاء 🎄','christmas'),'عروض الشتاء');
  assert.equal(fx.displayText('رمضان 🌙','ramadan'),'رمضان 🌙');
  assert.equal((fx.decor('christmas').match(/<svg/g)||[]).length,2);
  assert.equal((fx.decor('winter').match(/<svg/g)||[]).length,1);
  for(const key of Object.keys(fx.THEMES))assert.ok(fx.decor(key),key);
  const layer={appendChild(){}};
  fx.spawn(layer,'christmas',22);
  assert.equal(nodes.length,22);
  assert.ok(nodes.every(n=>n.className==='occ-p occ-crystal'&&!n.style.cssText.includes('NaN')));
  assert.ok(nodes.every(n=>(n.innerHTML.match(/<path /g)||[]).length===6 && n.style.cssText.includes('--turn:')));
  small=true;nodes.length=0;fx.spawn(layer,'winter',22);
  assert.equal(nodes.length,15);
  assert.ok(nodes.every(n=>n.innerHTML.includes('stroke="currentColor"')));
 });
}
