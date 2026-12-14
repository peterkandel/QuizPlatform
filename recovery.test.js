const test=require('node:test')
const assert=require('node:assert/strict')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const fs=require('node:fs')
const path=require('node:path')
const os=require('node:os')
const {DatabaseSync}=require('node:sqlite')
const {createServer}=require('./server')
const {setTimeout:delay}=require('node:timers/promises')
const demo=require('./examples/demonstration.json')
const {sessions}=require('./session')
const {initial}=require('./event')
const engine=require('./engine')

test('real process loss during a timed event, paused backup and restore',{timeout:25000},async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'Quiz test '))
  const file=path.join(dir,'event.sqlite')
  const backup=path.join(dir,'copy.sqlite')
  let child,base
  async function launch(source){
    child=spawn(process.execPath,['-e',`
      const server=require('./server').createServer(process.argv[1])
      process.on('message',cmd=>{
        if(cmd==='stop') {server.on('close',()=>process.disconnect());server.shutdown();return}
        try{server.backup(cmd);process.send('saved')}catch(e){process.send(e.message)}
      })
      server.listen(0,'127.0.0.1',()=>process.send(server.address().port))
    `,source],{cwd:__dirname,windowsHide:true,stdio:['ignore','ignore','inherit','ipc']})
    base='http://127.0.0.1:'+(await once(child,'message'))[0]
  }
  async function end(force=false){
    if(!child || child.exitCode!==null || child.signalCode!==null)return
    const done=once(child,'exit')
    if(force)child.kill('SIGKILL')
    else child.send('stop')
    await done
  }
  t.after(async()=>{await end(true);fs.rmSync(dir,{recursive:true})})
  async function read(role='host'){
    const response=await fetch(base+'/events/'+role)
    const stream=response.body.pipeThrough(new TextDecoderStream()).getReader()
    let body=''
    while(!body.includes('data: ') || !body.endsWith('\n\n'))body+=(await stream.read()).value
    await stream.cancel()
    return JSON.parse(body.split('data: ')[1].split('\n')[0])
  }
  async function post(route,data,status=200){
    const res=await fetch(base+route,{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify(data)})
    assert.equal(res.status,status,await res.text())
  }
  async function act(op,fields={}){await post('/admin',{action:'game',op,...fields,revision:(await read()).revision})}
  await launch(file)
  await post('/library',demo)
  await post('/admin',{action:'launch',name:demo.name})
  await act('next')
  const before=await read()
  await Promise.all([0,1].map(async i=>{
    const response=await fetch(base+'/admin',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify({action:'game',op:'correct',revision:before.revision})})
    return response.status
  })).then(codes=>assert.deepEqual(codes.sort(),[200,409]))
  await act('next')
  const host=await read(),screen=await read('screen')
  assert.equal(host.game.deadline,screen.game.deadline)
  assert.ok(host.game.deadline-host.serverTime<=15000)
  child.send(backup)
  assert.match((await once(child,'message'))[0],/Pause/)
  await delay(2250)
  await end(true)
  await launch(file)
  const recovered=await read()
  assert.equal(recovered.game.paused,true)
  assert.ok(recovered.game.remaining>8000 && recovered.game.remaining<14000)
  assert.equal(recovered.game.scores[0].score,10)
  await post('/admin',{action:'game',op:'resume',revision:host.revision},409)
  child.send(backup)
  assert.equal((await once(child,'message'))[0],'saved')
  await end()
  await launch(backup)
  await act('resume')
  assert.equal((await read()).game.prompt,host.game.prompt)
  await act('navigate',{index:2})
  await act('next')
  await act('time',{delta:-60})
  await delay(1300)
  assert.equal((await read()).game.stage,'done')
  await act('navigate',{index:6})
  await act('next')
  const src=(await read('screen')).game.media.src
  const suffix=await fetch(base+src,{headers:{range:'bytes=-16'}})
  assert.equal(suffix.status,206)
  assert.equal((await suffix.arrayBuffer()).byteLength,16)
  const db=new DatabaseSync(backup)
  db.exec('DELETE FROM media')
  db.close()
  assert.equal((await fetch(base+src)).status,404)
  assert.equal((await read()).game.stage,'preview')
})

test('legacy inline quiz migrates and restores without changing prepared packages',()=>{
  const db=new DatabaseSync(':memory:')
  const s=initial()
  engine.start(s,structuredClone(require('./examples/minimal.json')))
  engine.command(s,{op:'next'})
  db.exec('CREATE TABLE event(id INTEGER PRIMARY KEY,snapshot TEXT)')
  db.prepare('INSERT INTO event VALUES (1,?)').run(JSON.stringify(s))
  const store=sessions(db)
  const restored=store.state
  store.recover()
  assert.ok(restored.game.p.paused)
  assert.equal(sessions(db).state.game.quiz.name,s.game.quiz.name)
  db.close()
})
test('a second server cannot pause the first event on port conflict',async()=>{
  const a=createServer(':memory:')
  a.listen(0,'127.0.0.1')
  await once(a,'listening')
  const b=createServer(':memory:')
  b.listen(a.address().port,'127.0.0.1')
  assert.equal((await once(b,'error'))[0].code,'EADDRINUSE')
  assert.equal(a.listening,true)
  b.close()
  a.shutdown()
})
