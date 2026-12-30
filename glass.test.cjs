const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const env={window:{},Blob,TextEncoder,FormData,fetch,console,Math,crypto:require('node:crypto').webcrypto};
vm.createContext(env);
for(const f of ['glass-editor.js','glass-grading.js','glass-formats.js','glass-providers.js','glass-motion.js'])
  vm.runInContext(fs.readFileSync(__dirname+'/'+f,'utf8'),env,{filename:f});
const {ChromaEditor:E,ChromaGrade:G,ChromaFormats:F,ChromaProviders:P,ChromaMotion:M}=env.window;
test('starter, paths and artboard history',()=>{
  const ed=new E.Editor();assert.equal(ed.board.layers.length,3);
  for(const shape of ['squircle','ellipse','ring','star','spark','shield','hexagon'])assert.match(E.dPath(shape,100,80),/^M /);
  const original=ed.board.layers.length;ed.add('star');assert.equal(ed.board.layers.length,original+1);
  ed.history(true);assert.equal(ed.board.layers.length,original);ed.history(false);assert.equal(ed.board.layers.length,original+1);
  ed.addBoard(1280,720,'Thumbnail');assert.equal(ed.board.width,1280);ed.selectBoard(0);assert.equal(ed.board.width,1024);
});
test('pixel overrides are independent and undoable',()=>{
  const ed=new E.Editor();ed.editSize(16);ed.board.layers[0].opacity=.25;
  ed.master();assert.equal(ed.board.layers[0].opacity,1);
  ed.editSize(16);assert.equal(ed.board.layers[0].opacity,.25);
  ed.history(true);assert.equal(ed.variant,null);assert.equal(ed.board.iconOverrides,undefined);
});
test('grade curves, LUT validation and interpolation',()=>{
  assert.equal(G.curve([[0,0],[.5,.5],[1,1]],.25),.25);
  assert.throws(()=>G.parseCube('LUT_3D_SIZE 2\n0 0 0'));
  const rows=[];for(let b=0;b<2;b++)for(let g=0;g<2;g++)for(let r=0;r<2;r++)rows.push(r+' '+g+' '+b);
  const lut=G.parseCube('LUT_3D_SIZE 2\n'+rows.join('\n'));
  const v=G.lutSample(lut,.2,.4,.8);assert.ok(Math.abs(v[0]-.2)<1e-6&&Math.abs(v[2]-.8)<1e-6);
});
test('ICO and ZIP container headers',async()=>{
  const fake={toBlob:cb=>cb(new Blob([new Uint8Array([137,80,78,71])],{type:'image/png'}))};
  const ico=await F.ico([{size:16,canvas:fake},{size:256,canvas:fake}]);
  const v=new DataView(await ico.arrayBuffer());assert.equal(v.getUint16(2,true),1);assert.equal(v.getUint16(4,true),2);
  assert.equal(v.getUint8(22),0);assert.equal(v.getUint32(18,true),38);
  const zip=await F.zip([['a.txt',new Blob(['hello'])]]),z=new DataView(await zip.arrayBuffer());
  assert.equal(z.getUint32(0,true),0x04034b50);assert.equal(z.getUint32(z.byteLength-22,true),0x06054b50);
});
test('provider payloads and errors',async()=>{
  await assert.rejects(()=>P.openai({}),/key/);
  let call;const result=await P.openai({key:'test',prompt:'star'},async(url,opt)=>{call={url,opt};return {ok:true,text:async()=>JSON.stringify({data:[{b64_json:'YWJj'}]})};});
  assert.match(call.url,/images\/generations$/);assert.equal(JSON.parse(call.opt.body).output_format,'png');assert.match(result,/^data:image\/png/);
  const g=await P.gemini({key:'test',prompt:'star'},async(url,opt)=>{call={url,opt};return {ok:true,text:async()=>JSON.stringify({candidates:[{content:{parts:[{inlineData:{mimeType:'image/png',data:'YWJj'}}]}}]})};});
  assert.match(call.url,/generateContent$/);assert.match(g,/^data:image\/png/);
});
test('spring settles toward its target',()=>{let a=[1,0];for(let i=0;i<240;i++)a=M.step(...a,2,1/60,'snappy');assert.ok(Math.abs(a[0]-2)<.001);});
