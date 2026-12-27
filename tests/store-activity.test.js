const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const record = require('../server/store-activity');
const source = fs.readFileSync(require.resolve('../server/index.js'), 'utf8');
const { publicProgram, normalizeProgramInput } = new Function(
  source.slice(source.indexOf('function youtubeId('),source.indexOf('function sendProgramPage(')) +
  '\nreturn {publicProgram, normalizeProgramInput};')();
test('developer WhatsApp, coupon, clearing and partial edits', () => {
  const edit = developerWhatsapp => normalizeProgramInput({developerWhatsapp}, {partial:true});
  for (const n of ['٠١٠١٢٣٤٥٦٧٨','01012345678','+20 101 234 5678','00201012345678'])
    assert.equal(edit(n).developerWhatsapp,'201012345678');
  assert.equal(edit('+971501234567').developerWhatsapp,'971501234567');
  assert.throws(()=>edit('010123'));
  assert.throws(()=>edit('not-a-number'));
  assert.deepEqual(edit(undefined),{});
  for (const type of ['website','software']) {
    const p = {type, ...edit('01012345678'), couponCode:'CODE', whatsappMessage:'تجربة'};
    const url = new URL(publicProgram(p,'201112345678').whatsappUrl);
    assert.equal(url.pathname,'/201012345678');
    assert.match(url.searchParams.get('text'),/تجربة.*CODE/);
    assert.equal(new URL(publicProgram({...p,...edit('')},'201112345678').whatsappUrl).pathname,'/201112345678');
  }
});
test('refresh, second tab, new browser, inactivity and return',async()=>{
  const seen = new Map();
  let count=0;
  const db={collection:name=>name==='storepresence'?{
    async createIndex(){},
    async findOneAndUpdate({_id},{$max}){const before=seen.get(_id);seen.set(_id,$max);return before},
    async countDocuments({seen:{$gt}}){return [...seen.values()].filter(v=>v.seen>$gt).length}
  }:{
    async findOne(){return {count}},
    async findOneAndUpdate(){return {count:++count}}
  }};
  const hit=(id,t)=>record(db,id,new Date(t*1000));
  assert.deepEqual(await hit('a',0),{base:1000,total:1001,online:1});
  await Promise.all([hit('a',1),hit('a',1)]);
  assert.deepEqual(await hit('b',5),{base:1000,total:1002,online:2});
  assert.deepEqual(await hit('b',62),{base:1000,total:1002,online:1});
  assert.deepEqual(await hit('a',1801),{base:1000,total:1003,online:1});
});
test('admin edit form loads and submits the developer field', async()=>{
  const fields = {};
  const getElementById = id => fields[id] ||= {value:'',scrollIntoView(){},classList:{toggle(){}}};
  const document = {getElementById,readyState:'loading',addEventListener(){}};
  let posted;
  const window = {adminFetch:async (url,opts)=>{
    if (opts.method==='PUT') posted=JSON.parse(opts.body.get('data'));
    return new Response('[]');
  }};
  const code=fs.readFileSync(require.resolve('../programs-admin.js'),'utf8');
  new Function('window','document',code.replace('function boot() {','window.editor={openEditor,save,emptyProgram};function boot() {'))(window,document);
  for (const type of ['software','website']) {
    const {openEditor,save,emptyProgram}=window.editor;
    openEditor({...emptyProgram(type),_id:'example',developerWhatsapp:'201012345678'});
    assert.match(fields.progAdminEditor.innerHTML,/id="pgDeveloperWa"[^>]*value="201012345678"/);
    getElementById('pgDeveloperWa').value='01112345678';
    posted=null;
    await save({preventDefault(){}});
    assert.equal(posted.developerWhatsapp,'01112345678');
  }
});
