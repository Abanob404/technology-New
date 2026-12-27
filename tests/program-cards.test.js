const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
for (const file of ['programs.js','programs.min.js']) {
  const document={createElement(tag){return {tag,children:[],append(...n){this.children.push(...n)},prepend(n){this.children.unshift(n)},setAttribute(k,v){this[k]=v},addEventListener(){}}}};
  const src=fs.readFileSync(require.resolve('../'+file),'utf8');
  const ctx={document};
  vm.runInNewContext(src.slice(0,src.indexOf('async function initList()'))+'this.renderCard=card;})();',ctx);
  for(const type of ['software','website','no-link'])test(file+' '+type,()=>{
    const p={slug:'demo',type,name:'demo',images:[],price:200,oldPrice:400,discountPercent:50,whatsappUrl:'https://wa.me/201012345678',downloads:type==='software'?[{platform:'windows',label:'ويندوز'}]:[],demoUrl:type==='website'?'https://example.com/':''};
    const body=ctx.renderCard(p,0).children[1];
    const quick=body.children[0].children[1];
    assert.equal(quick?.href,type==='software'?'/api/programs/demo/download?p=windows':p.demoUrl||undefined);
    const actions=body.children.at(-1).children;
    assert.equal(actions.length,3);
    assert.equal(actions[0].href,'/programs/demo');
    assert.equal(actions[1].href,p.whatsappUrl);
    assert.equal(actions[2]['aria-label'],'مشاركة demo');
    assert.equal(JSON.stringify(body).split('خصم ').length,2);
  });
}
