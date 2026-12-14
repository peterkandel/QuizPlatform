const fs=require('node:fs')
const path=require('node:path')
const {spawn,execFileSync}=require('node:child_process')
const {createInterface}=require('node:readline')
const {once}=require('node:events')
const assert=require('node:assert/strict')
const dist=path.resolve(__dirname,'../dist')
const zip=path.join(dist,'QuizPlatform-Windows-x64.zip')
const dir=fs.mkdtempSync(path.join(dist,'QA café '))
const base='http://127.0.0.1:8787'
async function check(){
  assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(zip)).digest('hex'),fs.readFileSync(zip+'.sha256','utf8').split(' ')[0])
  execFileSync(path.join(process.env.SystemRoot,'System32','tar.exe'),['-xf',zip],{cwd:dir})
  const cwd=path.join(dir,'QuizPlatform','App')
  assert(!fs.existsSync(path.join(cwd,'../Data')))
  for(const fresh of [true,false]){
    const child=spawn(path.join(cwd,'node.exe'),['server.js','--portable'],{cwd,windowsHide:true,stdio:['pipe','pipe','inherit']})
    const closed=once(child,'close')
    const timer=setTimeout(()=>child.kill(),15000)
    const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]()
    try{
      assert.match((await lines.next()).value,/^READY /)
      for(const route of ['/','/screen','/host','/studio','/studio.js','/signal.css','/sounds.js'])
        assert.equal((await fetch(base+route)).status,200,route)
      const demo=await (await fetch(base+'/examples/demonstration.json')).json()
      if(fresh){
        for(const [route,obj] of [['/library',demo],['/admin',{action:'launch',name:demo.name}]]){
          const res=await fetch(base+route,{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify(obj)})
          assert.ok(res.ok,await res.text())
        }
        child.stdin.write('BACKUP\n')
        assert.match((await lines.next()).value,/^BACKUP /)
      }else{
        const r=await fetch(base+'/events/host')
        let data=''
        for await(const chunk of r.body){
          data+=Buffer.from(chunk).toString()
          if(data.includes('\n\n'))break
        }
        const state=JSON.parse(data.split('data: ')[1].split('\n')[0])
        assert.ok(state.game.paused)
        assert.equal(state.roster.length,3)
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
