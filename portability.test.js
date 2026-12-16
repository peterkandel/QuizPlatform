const {test}=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const path=require('node:path'),fs=require('node:fs')
const {library,parse}=require('./library')
const format=require('./format')
const {networks}=require('./server')
const {desktopData}=require('./startup')
const {stage}=require('./distribution/desktop')
const {version,deb}=require('./distribution/version')
const temp=t=>{
  const parent=require('node:os').tmpdir()
  const dir=fs.mkdtempSync(path.join(parent,'Quiz नेपाल & Café '))
  t.after(()=>{if(path.dirname(dir)===path.resolve(parent))fs.rmSync(dir,{recursive:true,force:true})})
  return dir
}
test('UTF-8 package with relative media transfers between independent databases',async t=>{
  const dir=temp(t),doc=structuredClone(require('./examples/demonstration.json'))
  doc.name='नेपाल • प्रश्नोत्तरी / 漢字 : Café?'
  doc.teams[0]='हिमाल'
  doc.rounds[0].questions[0].prompt='नेपालको राजधानी के हो?'
  const entries=[]
  for(const [index,r] of doc.rounds.entries())for(const [i,q] of r.questions.entries()){
    if(!q.media)continue
    const raw=Buffer.from(q.media.src.split(',')[1],'base64')
    const name='media/प्रश्न '+index+' Café '+i
    entries.push([name.normalize('NFD'),{size:raw.length,raw}])
    q.media.src=name
  }
  assert(entries.length>=3)
  assert(format.validate(doc).length>0)
  assert.deepEqual(format.validate(doc,false,true),[])
  await assert.rejects(format.resolveMedia(doc,[],()=>{}),/Missing file/)
  await format.resolveMedia(doc,entries,async(f,mime)=>'data:'+mime+';base64,'+f.raw.toString('base64'))
  assert.deepEqual(format.validate(doc,true),[])
  const file=path.join(dir,format.filename(doc.name))
  const a=new DatabaseSync(path.join(dir,'a.sqlite')),b=new DatabaseSync(path.join(dir,'b.sqlite'))
  try{
    const first=library(a),second=library(b)
    first.save(doc)
    fs.writeFileSync(file,JSON.stringify(first.read(doc.name),null,2))
    const imported=parse('\uFEFF'+fs.readFileSync(file,'utf8'))
    second.save(imported)
    assert.deepEqual(second.read(doc.name),doc)
    assert.deepEqual(second.prepare(doc.name),first.prepare(doc.name))
  }finally{a.close();b.close()}
})
test('portable names and restricted, explicitly selected media paths',()=>{
  for(const name of ['C:/demo','/tmp/foo','media/../file','media//a','media/./a','media/%2e%2e/foo','media/a\\b','file:///etc','media/foo:bar'])
    assert.equal(format.relative(name),false,name)
  assert.equal(format.filename('CON'),'_CON.json')
  assert.equal(format.filename('...'),'Quiz.json')
  assert.match(format.filename('नेपाल/雪'),/^नेपाल_雪\.json$/)
  assert(format.filename('🙂'.repeat(200)).length<=125)
})
test('network adapter priority and native profile locations',t=>{
  const card=address=>[{family:'IPv4',address,internal:false}]
  assert.deepEqual(networks({docker0:card('172.17.0.1'),en0:card('192.168.0.8'),wlp1:card('192.168.0.8'),vpn:undefined}),
    ['192.168.0.8','172.17.0.1','127.0.0.1'])
  const dir=temp(t)
  assert.equal(desktopData('darwin',dir),path.join(dir,'Library','Application Support','QuizPlatform'))
  assert.equal(desktopData('linux',dir,'relative'),path.join(dir,'.local','share','quizplatform'))
  assert.equal(desktopData('linux',dir,dir),path.join(dir,'quizplatform'))
})
test('macOS and Linux staging use identical application code, metadata and notices',t=>{
  const root=temp(t)
  stage('mac',root)
  stage('linux',root)
  const mac=path.join(root,'image/QuizPlatform.app/Contents'),linux=path.join(root,'pkg')
  assert(fs.readFileSync(path.join(mac,'Info.plist'),'utf8').includes('<string>'+version+'</string>'))
  assert(fs.readFileSync(path.join(linux,'DEBIAN/control'),'utf8').includes('Version: '+deb+'\n'))
  const a=path.join(mac,'Resources/App'), b=path.join(linux,'usr/lib/quizplatform/App')
  const inventory=dir=>fs.readdirSync(dir,{recursive:true}).sort()
  assert.deepEqual(inventory(a),inventory(b))
  for(const f of inventory(a)){
    assert(!/\.test\.|\.sqlite|\.env$|node_modules|\.git/.test(f))
    if(fs.statSync(path.join(a,f)).isFile())assert(fs.readFileSync(path.join(a,f)).equals(fs.readFileSync(path.join(b,f))))
  }
  assert(fs.statSync(path.join(a,'Node-LICENSE.txt')).size>100000)
})
