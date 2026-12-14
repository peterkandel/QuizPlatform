const fs=require('node:fs')
const path=require('node:path')
const {spawn,execFileSync}=require('node:child_process')
const {createInterface}=require('node:readline')
const {once}=require('node:events')
const assert=require('node:assert/strict')
const dist=path.resolve(__dirname,'../dist')
const out=path.join(dist,'release')
const zip=path.join(out,'QuizPlatform-Portable.zip')
const {version}=require('./version')
const tar=path.join(process.env.SystemRoot,'System32','tar.exe')
const sha=file=>require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const dir=fs.mkdtempSync(path.join(dist,'QA café '))
const base='http://127.0.0.1:8787'
async function check(){
  const files=['QuizPlatform-Setup.exe','QuizPlatform-Portable.zip','Sample-Quizzes.zip','Import-Templates.zip']
  assert.deepEqual(fs.readdirSync(out).sort(),[...files,'SHA256SUMS.txt'].sort())
  assert.equal(fs.readFileSync(path.join(out,'SHA256SUMS.txt'),'utf8'),files.map(name=>sha(path.join(out,name))+'  '+name+'\n').join(''))
  for(const name of files.slice(2)){
    const archive=path.join(out,name)
    const entries=execFileSync(tar,['-tf',archive],{encoding:'utf8'}).trim().split(/\r?\n/)
    assert(entries.includes('IMPORT_GUIDE.md'))
    const quizzes=entries.filter(x=>x.endsWith('.json'))
    assert.equal(quizzes.length,name.startsWith('Sample')?3:2)
    for(const entry of quizzes){
      const data=execFileSync(tar,['-xOf',archive,entry],{encoding:'utf8'})
      assert.deepEqual(require('../format').validate(require('../library').parse(data)),[])
    }
  }
  execFileSync(tar,['-xf',zip],{cwd:dir})
  const cwd=path.join(dir,'QuizPlatform','App')
  assert(!fs.existsSync(path.join(cwd,'../Data')))
  for(const file of ['Node-LICENSE.txt','vendor/LICENSE','vendor/QRCode/LICENSE-MIT','THIRD_PARTY_NOTICES.md'])
    assert.ok(fs.statSync(path.join(cwd,file)).size)
  const harness=path.join(dir,'Test.exe')
  execFileSync(path.join(process.env.SystemRoot,'Microsoft.NET/Framework64/v4.0.30319/csc.exe'),['/nologo','/platform:x64','/out:'+harness,path.join(__dirname,'CheckInstall.cs')])
  const install=action=>execFileSync(harness,[action,version],{cwd:dir,timeout:30000})
  install('install')
  await exercise(cwd,'--portable',()=>{})
  const home=path.join(dir,'User profile')
  const saved=path.join(home,'Data','event.sqlite')
  await exercise(path.join(home,'Program','App'),'--installed',()=>{
    const before=sha(saved)
    install('repair')
    assert.equal(sha(saved),before)
  })
  const before=sha(saved)
  // Simulate a previous launcher while retaining a real saved event and media.
  const older=path.join(dir,'Earlier.cs')
  fs.writeFileSync(older,'[assembly:System.Reflection.AssemblyFileVersion("0.9.0.0")] class Earlier {static void Main(){}}')
  execFileSync(path.join(process.env.SystemRoot,'Microsoft.NET/Framework64/v4.0.30319/csc.exe'),['/nologo','/out:'+path.join(home,'Program','QuizPlatform.exe'),older])
  install('repair')
  assert.equal(sha(saved),before)
  install('remove')
  assert.equal(sha(saved),before)
  console.log('Checksums, samples, templates, isolated setup, repair, uninstall and data preservation passed')
}
async function exercise(cwd,mode,repair){
  async function snapshot(){
    const r=await fetch(base+'/events/host')
    let data=''
    for await(const chunk of r.body){
      data+=Buffer.from(chunk).toString()
      if(data.includes('\n\n'))break
    }
    return JSON.parse(data.split('data: ')[1].split('\n')[0])
  }
  for(const fresh of [true,false]){
    if(!fresh)repair()
    const child=spawn(path.join(cwd,'node.exe'),['server.js',mode],{cwd,env:{SystemRoot:process.env.SystemRoot,PATH:''},windowsHide:true,stdio:['pipe','pipe','inherit']})
    const closed=once(child,'close')
    const timer=setTimeout(()=>child.kill(),15000)
    const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]()
    try{
      assert.match((await lines.next()).value,/^READY /)
      for(const route of ['/','/screen','/host','/studio','/studio.js','/signal.css','/sounds.js'])
        assert.equal((await fetch(base+route)).status,200,route)
      const demo=await (await fetch(base+'/examples/demonstration.json')).json()
      assert.match(await (await fetch(base+'/qr')).text(),/<svg/)
      assert.equal(demo.rounds.length,9)
      assert.deepEqual(demo,require('../examples/demonstration.json'))
      if(fresh){
        for(const [route,obj] of [['/library',demo],['/admin',{action:'launch',name:demo.name}]]){
          const res=await fetch(base+route,{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify(obj)})
          assert.ok(res.ok,await res.text())
        }
        child.stdin.write('BACKUP\n')
        assert.match((await lines.next()).value,/^BACKUP /)
      }else{
        const state=await snapshot()
        assert.ok(state.game.paused)
        assert.equal(state.roster.length,3)
        for(const op of ['resume','navigate','next']){
          const obj={action:'game',op,index:6,revision:(await snapshot()).revision}
          const r=await fetch(base+'/admin',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify(obj)})
          assert.ok(r.ok,await r.text())
        }
        const video=await fetch(base+(await snapshot()).publicView.game.media.src)
        assert.equal(video.headers.get('content-type'),'video/mp4')
        assert.ok((await video.arrayBuffer()).byteLength>100)
        console.log('Restored paused event',state.publicView.url)
      }
    }finally{
      if(child.exitCode===null)child.stdin.end('STOP\n')
      const [code]=await closed
      clearTimeout(timer)
      assert.equal(code,0)
    }
  }
  console.log('Archive, demo, backup, shutdown and restart passed')
}
check().finally(()=>{
  if(path.dirname(dir)===dist && path.basename(dir).startsWith('QA café '))fs.rmSync(dir,{recursive:true})
})
