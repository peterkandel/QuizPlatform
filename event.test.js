const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {once} = require('node:events')
const {createServer} = require('./server')
const {initial, change, view} = require('./event')

test('roster limits, validation, stable identity and removal', () => {
  const s = initial()
  const act = (action,fields) => change(s,{action,...fields},null,[])
  act('limit',{limit:3})
  for (const name of ['A','B','C']) act('add',{name})
  assert.throws(()=>act('add',{name:'D'}))
  assert.throws(()=>act('limit',{limit:2}))
  assert.throws(()=>act('address',{address:'other'}))
  const id = s.teams[0].id
  assert.throws(()=>act('rename',{id,name:' b '}))
  act('rename',{id,name:'North'})
  act('move',{id,step:1})
  assert.equal(s.teams[1].name,'North')
  act('remove',{id})
  assert.deepEqual(view(s,'screen').teams,['B','C'])
})

for(const count of [3,5,10])test(count+' live phones, protected host, reconnect, recovery and replacement', {timeout:30000}, async t => {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(),'quiz-'))
  let server, url
  const streams = []
  async function start() {
    server = createServer(path.join(folder,'test.sqlite'))
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
    url = 'http://127.0.0.1:'+server.address().port
  }
  async function stop() {
    for (const stream of streams.splice(0)) stream.abort()
    const done = once(server,'close')
    server.close()
    server.closeAllConnections()
    await done
  }
  await start()
  t.after(async()=>{await stop(); fs.rmSync(folder,{recursive:true})})
  async function phone() {
    const res = await fetch(url+'/')
    await res.text()
    return res.headers.get('set-cookie').split(';')[0]
  }
  async function events(role,cookie='') {
    const controller = new AbortController()
    streams.push(controller)
    const res = await fetch(url+'/events/'+role,{headers:{cookie},signal:controller.signal})
    assert.equal(res.status,200)
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
    let buffer = ''
    return async (until=()=>true) => {
      for (;;) {
        while (!buffer.includes('\n\n')) {
          const chunk = await reader.read()
          assert.ok(!chunk.done)
          buffer += chunk.value
        }
        const end = buffer.indexOf('\n\n')
        const frame = buffer.slice(0,end)
        buffer = buffer.slice(end+2)
        if (!frame.startsWith('data: ')) continue
        const value = JSON.parse(frame.slice(6))
        if (until(value)) return value
      }
    }
  }
  async function post(cookie,action,fields={},status=200,origin=url) {
    const res = await fetch(url+(cookie ? '/play' : '/admin'),{
      method:'POST',headers:{cookie,origin,'content-type':'application/json'},
      body:JSON.stringify({action,...fields})
    })
    assert.equal(res.status,status,action+' '+await res.text())
  }
  const admin = post.bind(null,'')
  await admin('open',{},403,'http://example.org')
  assert.equal((await fetch(url+'/data/event.sqlite')).status,404)
  assert.match(await (await fetch(url+'/qr')).text(),/<svg.*<path/)
  const host = await events('host')
  const screen = await events('screen')
  await admin('limit',{limit:count})
  const phones = await Promise.all(Array.from({length:count},phone))
  const readers = await Promise.all(phones.map(cookie=>events('phone',cookie)))
  await post(phones[0],'open',{},403)
  await Promise.all(phones.map((cookie,i)=>post(cookie,'join',{name:'Team '+i})))
  await post(phones[0],'join',{name:'Duplicate'},409)
  const pending = await host(s=>s.requests.length===count)
  const first = await readers[0](s=>s.pending)
  assert.equal(first.code,pending.requests.find(r=>r.name==='Team 0').id.slice(0,6))
  assert.ok(pending.requests.every(r=>r.online))
  assert.deepEqual(Object.keys(await screen()).sort(),['order','phase','teams','url'])
  for (const {id} of pending.requests) await admin('approve',{id,target:null})
  await post(phones[0],'buzz',{},409)
  await admin('open')
  const live = await Promise.all(readers.map(read=>read(s=>s.phase==='open')))
  const round = live[0].round
  assert.ok(round && live.every(s=>s.round===round))
  const winner=count-1
  await post(phones[winner],'buzz',{round})
  await Promise.all(phones.map((cookie,i)=>post(cookie,'buzz',{round},i===winner ? 409 : 200)))
  const result = await screen(s=>s.order.length===count)
  assert.equal(result.order[0],'Team '+winner)
  assert.equal(new Set(result.order).size,count)
  const accepted=await Promise.all(readers.map(read=>read(x=>!!x.position)))
  accepted.forEach((state,i)=>assert.equal(result.order[state.position-1],'Team '+i))
  await stop()
  await start()
  const snapshot = await (await events('host'))()
  assert.equal(snapshot.phase,'closed')
  assert.deepEqual(snapshot.order,result.order)
  assert.ok(snapshot.roster.every(t=>t.status==='Offline'))
  const restored = await (await events('phone',phones[winner]))()
  assert.equal(restored.position,1)
  const other = await phone()
  await post(other,'join',{name:'team '+winner})
  const request = (await (await events('host'))()).requests[0]
  const target = snapshot.roster.find(t=>t.name==='Team '+winner).id
  await admin('approve',{id:request.id,target:null},409)
  await admin('approve',{id:request.id,target})
  assert.equal((await (await events('phone',other))()).position,1)
  await admin('open')
  const fresh = (await (await events('phone',other))()).round
  await post(phones[winner],'buzz',{round:fresh},409)
  await post(other,'buzz',{round},409)
  await post(other,'buzz',{round:fresh})
  await admin('close')
  await post(phones[1],'buzz',{round:fresh},409)
  await admin('reset')
  assert.deepEqual((await (await events('screen'))()).order,[])
  await admin('release',{id:target})
  assert.equal((await (await events('phone',other))()).name,undefined)
})
