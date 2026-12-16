const path=require('node:path')
const {spawn}=require('node:child_process')
const {createInterface}=require('node:readline')
const {once}=require('node:events')
const assert=require('node:assert/strict')
const base='http://127.0.0.1:8787'
module.exports=async function exercise(cwd,mode,repair,environment={},runtime){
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
    const child=spawn(runtime||path.join(cwd,process.platform==='win32'?'node.exe':'node'),['server.js',mode],{cwd,env:{SystemRoot:process.env.SystemRoot,PATH:'',...environment},windowsHide:true,stdio:['pipe','pipe','inherit']})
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
