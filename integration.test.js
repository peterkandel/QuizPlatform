const test=require('node:test')
const assert=require('node:assert/strict')
const {once}=require('node:events')
const fs=require('node:fs')
const path=require('node:path')
const os=require('node:os')
const {setTimeout:wait}=require('node:timers/promises')
const {createServer}=require('./server')
const sample=require('./examples/all-rounds.json')

test('HTTP package privacy, live expiry, media ranges, restart and stale actions',{timeout:12000},async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'quiz-http-'))
  let base,server
  async function launch(){
    server=createServer(path.join(dir,'test.db'))
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    base='http://127.0.0.1:'+server.address().port
  }
  async function stop(){
    const end=once(server,'close')
    server.close()
    server.closeAllConnections()
    await end
  }
  await launch()
  t.after(async()=>{await stop();fs.rmSync(dir,{recursive:true})})
  async function post(route,data,status=200,origin=base){
    const response=await fetch(base+route,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(data)})
    assert.equal(response.status,status,await response.text())
  }
  async function read(role='host'){
    const r=await fetch(base+'/events/'+role)
    const reader=r.body.pipeThrough(new TextDecoderStream()).getReader()
    let text=''
    while(!text.includes('data: ') || !text.endsWith('\n\n')) text+=(await reader.read()).value
    await reader.cancel()
    return JSON.parse(text.split('data: ')[1].split('\n')[0])
  }
  async function game(op,fields={}) {
    const {revision}=await read()
    await post('/admin',{action:'game',op,revision,...fields})
  }
  const doc=structuredClone(sample)
  doc.rounds[0].settings.seconds=1
  await post('/library',doc,403,'https://example.com')
  await post('/library',{...doc,version:2},409)
  await post('/library',doc)
  assert.deepEqual(await (await fetch(base+'/library')).json(),[doc.name])
  await post('/admin',{action:'launch',name:doc.name})
  const phone=await (await fetch(base+'/')).text()
  const projector=await (await fetch(base+'/screen')).text()
  for(const html of [phone,projector]) assert.doesNotMatch(html,/id="host"|signal\.js|id="actions"|PRIVATE ANSWER/)
  const media=doc.rounds[4].questions[0].media
  await post('/admin',{action:'logo',media})
  await post('/admin',{action:'brand',label:'Campus Cup'})
  assert.equal((await read('screen')).show.label,'Campus Cup')
  const logo=await fetch(base+'/logo')
  assert.equal(logo.headers.get('content-type'),'image/png')
  assert.ok((await logo.arrayBuffer()).byteLength>20)
  await post('/admin',{action:'logo',media:{mime:'text/html',src:'invalid'}},409)
  const before=await read()
  await game('next')
  assert.match((await read()).game.key.answer,/Mercury/)
  assert.doesNotMatch(JSON.stringify((await read()).publicView),/Mercury|cube|upcoming|alternatives/)
  assert.doesNotMatch(JSON.stringify(await read('screen')),/Mercury|answer|alternatives|Titan|explanation|revision/)
  await post('/admin',{action:'game',op:'correct',revision:before.revision},409)
  await wait(1250)
  assert.equal((await read()).game.stage,'done')
  await game('reveal')
  assert.equal((await read('screen')).game.answer,'Mercury')
  await game('navigate',{index:4})
  await game('next')
  const src=(await read('screen')).game.media.src
  const part=await fetch(base+src,{headers:{Range:'bytes=0-7'}})
  assert.equal(part.status,206)
  assert.equal(Buffer.from(await part.arrayBuffer()).toString('hex'),'89504e470d0a1a0a')
  await game('guess')
  await game('correct')
  await game('navigate',{index:2})
  assert.equal((await fetch(base+src)).status,404)
  await game('next')
  await stop()
  await launch()
  const restored=await read()
  assert.equal(restored.game.paused,true)
  assert.equal(restored.game.scores[0].score,10)
  assert.equal(restored.game.type,'rapid')
  await game('resume')
  assert.ok((await read()).game.deadline>Date.now())
  await game('final')
  assert.equal((await read('screen')).game.ranks[0].name,'Cedar')
  assert.deepEqual(await (await fetch(base+'/library?name='+encodeURIComponent(doc.name))).json(),doc)
  await post('/admin',{action:'exit',revision:(await read()).revision})
  assert.equal((await fetch(base+'/logo')).status,404)
  await post('/admin',{action:'launch',name:doc.name})
  assert.equal((await read('screen')).show.label,'Campus Cup')
})
