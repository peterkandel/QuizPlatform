const http = require('node:http')
const os = require('node:os')
const fs = require('node:fs')
const path = require('node:path')
const {randomUUID, createHash} = require('node:crypto')
const {DatabaseSync} = require('node:sqlite')
const QR = require('./vendor/QRCode')
const {change, view, Invalid} = require('./event')
const {sessions,copySession}=require('./session')
const engine = require('./engine')
const {cue}=require('./presentation')
const {library,parse}=require('./library')

function networks(interfaces=os.networkInterfaces()) {
  const priority = name => /virtual|vethernet|vmware|^(docker|br-|veth|utun|tun|tap|virbr|tailscale|wg)/i.test(name) ? 2 : /wi-fi|ethernet|^(en|wl|eth)/i.test(name) ? 0 : 1
  const ipv4=Object.entries(interfaces).sort(([a],[b]) => priority(a)-priority(b))
    .flatMap(([,nets]) => (nets||[]).filter(n => n.family === 'IPv4' && !n.internal).map(n => n.address))
  return [...new Set([...ipv4,'127.0.0.1'])]
}

function qrImage(url) {
  const code = new QR(3,1)
  code.addData(url)
  code.make()
  const cells = code.modules.flatMap((row,y) => row.map((black,x) => black ? 'M'+x+' '+y+'h1v1h-1z' : '')).join('')
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 37 37" shape-rendering="crispEdges"><rect x="-4" y="-4" width="37" height="37" fill="white"/><path d="'+cells+'"/></svg>'
}

function createServer(file) {
  const db = new DatabaseSync(file)
  const books=library(db)
  db.exec('CREATE TABLE IF NOT EXISTS branding(name TEXT PRIMARY KEY, body TEXT NOT NULL)')
  const store=sessions(db)
  let state=store.state
  let stopping=false

  const clients = new Set()
  let addresses = networks()
  const selected = () => addresses.includes(state.address) ? state.address : addresses[0]
  const joinURL = () => 'http://' + selected() + ':' + server.address().port + '/'
  function broadcast(hostOnly = false) {
    if (!server.listening || stopping) return
    const online = new Set([...clients].map(c => c.device).filter(Boolean))
    for (const {res,role,device} of clients) {
      if (hostOnly && role !== 'host') continue
      const data = view(state,role,device,online)
      if (role !== 'phone') data.url = joinURL()
      if (role === 'host') Object.assign(data,{addresses,address:selected(),revision:state.revision,
        publicView:{...view(state,'screen',null,online),url:joinURL()}})
      if (data.game?.deadline) data.serverTime=Date.now()
      if (res.writableLength>2000000) res.destroy()
      else res.write('data: '+JSON.stringify(data)+'\n\n')
    }
  }
  const timer = setInterval(() => {
    if(!server.listening)return
    addresses = networks()
    broadcast()
  },5000).unref()

  function commit(next) {
    store.save(next)
    state=next
    broadcast()
  }
  function expire() {
    if (!state.game?.p.deadline || state.game.p.deadline>Date.now()) return
    const next=copySession(state)
    engine.command(next,{op:'timeout'})
    cue(state,next,{action:'game',op:'timeout'})
    next.revision=randomUUID()
    commit(next)
  }
  const tick=setInterval(()=>{
    if(!server.listening || stopping)return
    try {
      expire()
      if(state.game?.p.deadline && Date.now()-state.savedAt>=2000) store.save(state)
    } catch(e) {
      console.error('Timer update failed',e.message)
      engine.pause(state,Date.now())
      state.storageError=true
      broadcast()
    }
  },100).unref()
  const files = new Map(['/','/screen','/host','/app.js','/live.js','/signal.js','/stage.js','/sounds.js','/style.css','/signal.css','/studio','/studio.js','/format.js','/examples/all-rounds.json','/examples/minimal.json','/examples/demonstration.json'].map(route => {
    const asset = route.includes('.')
    const page={'/host':'index.html','/':'phone.html','/studio':'studio.html','/screen':'screen.html'}
    const content=fs.readFileSync(path.join(__dirname,asset ? route : page[route]))
    return [route,[content,
      asset ? route.endsWith('js') ? 'text/javascript' : route.endsWith('json')?'application/json':'text/css' : 'text/html']]
  }))
  const server = http.createServer(async (req,res) => {
    const route = req.url.split('?')[0]
    if(stopping || !server.listening){res.writeHead(503);return res.end()}
    const local = req.socket.remoteAddress === '127.0.0.1' && req.headers.host === '127.0.0.1:'+server.address().port
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
    res.setHeader('X-Content-Type-Options','nosniff')
    if(route==='/screen') res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'self'")
    function reply(status, body='', type='text/plain') {
      res.writeHead(status,{'Content-Type':type+'; charset=utf-8'})
      res.end(body)
    }
    if ((['/host','/events/host','/admin','/studio','/studio.js','/library','/validate','/rundown','/signal.js'].includes(route) || route.startsWith('/examples/')) && !local) return reply(403,'Use the laptop host link.')
    if (route==='/studio') res.setHeader('Content-Security-Policy',"default-src 'self'; connect-src 'self' https:; img-src 'self' data:; media-src 'self' data:; frame-ancestors 'none'; base-uri 'none'")
    const token = req.headers.cookie?.match(/(?:^|; *)quizDevice=([a-f0-9-]{36})(?:;|$)/)?.[1]
    const device = token && createHash('sha256').update(token).digest('hex')
    try {
    if (req.method === 'GET') {
      if(route==='/rundown') {
        if(!state.game) return reply(404)
        const {r}=engine.context(state)
        return reply(200,JSON.stringify(r.questions.map(({prompt,reserve,team})=>({prompt,reserve,team}))),'application/json')
      }
      if(route==='/logo') {
        if(!state.show?.logo) return reply(404)
        return books.serve(state.show.logo,req,res)
      }
      if (route==='/library') {
        const name=new URL(req.url,'http://localhost').searchParams.get('name')
        try {return reply(200,JSON.stringify(name?books.read(name):books.list()),'application/json')}
        catch {return reply(404,'Event not found')}
      }
      if (route.startsWith('/current/')) {
        const p=state.game?.p
        if (!p || p.paused || (p.scene && p.scene!=='live') || route!=='/current/'+p.serial || ['ready','final','complete'].includes(p.stage)) return reply(404)
        const media=engine.context(state).q?.media
        if (!media) return reply(404)
        return books.serve(media,req,res)
      }
      if (route === '/' && !token) res.setHeader('Set-Cookie','quizDevice='+randomUUID()+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800')
      if (files.has(route)) return reply(200,...files.get(route))
      if (route === '/qr') return reply(200,qrImage(joinURL()),'image/svg+xml')
      if (!['/events/host','/events/phone','/events/screen'].includes(route)) return reply(404)
      const role = route.split('/')[2]
      req.socket.setKeepAlive(true,5000)
      if (role === 'phone' && !device) return reply(403,'Enable cookies')
      res.writeHead(200,{'Content-Type':'text/event-stream'})
      res.write('retry: 1200\n\n')
      const client = {res,role,device:role === 'phone' ? device : null}
      clients.add(client)
      res.on('close',() => {
        clients.delete(client)
        if (client.device) broadcast(true)
      })
      return broadcast()
    }
    if (req.method !== 'POST' || !['/admin','/play','/library','/validate'].includes(route)) return reply(404)
    if (req.headers.origin !== 'http://'+req.headers.host || req.headers['content-type'] !== 'application/json') return reply(403)
      let body = ''
      const packageRoute=['/library','/validate'].includes(route)
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        if (body.length > (packageRoute?64000000:local?1500000:2048)) return reply(413,'Package too large')
      }
      const input = packageRoute ? parse(body) : JSON.parse(body)
      if (packageRoute) {
        if (route==='/library') books.save(input)
        else books.inspect(input,false,req.url==='/validate?folder')
        return reply(200)
      }
      if (!input || typeof input.action !== 'string') return reply(400)
      const playerAction = ['join','cancel','buzz'].includes(input.action)
      if (playerAction !== (route === '/play') || (playerAction && !device)) return reply(403)
      // Serialize validation, durable write and publication in one event-loop turn.
      expire()
      const next = copySession(state)
      delete next.storageError
      if(input.action==='logo'){
        next.show??={}
        next.show.logo=input.media===null?null:books.logo(input.media)
      } else if (input.action==='launch') {
        engine.requireRule(!state.game,'Exit the active event in Host before starting another.')
        engine.requireRule(typeof input.name==='string')
        engine.start(next,books.prepare(input.name))
      } else {
        if (['game','exit','scene'].includes(input.action)) engine.requireRule(state.game && input.revision===state.revision,'State changed. Check the current question.')
        change(next,input,device,addresses)
      }
      if (['game','launch','exit','scene'].includes(input.action) || (input.action==='buzz' && state.game?.p.stage==='listening')) next.revision=randomUUID()
      if(input.action==='launch' || input.action==='exit'){
        const brand=db.prepare('SELECT body FROM branding WHERE name=?').get(next.game?.quiz.name||'')
        next.show={sound:state.show?.sound,...JSON.parse(brand?.body||'{}')}
      }
      if(input.action==='brand' || input.action==='logo'){
        const {label,logo}=next.show
        db.prepare('INSERT OR REPLACE INTO branding VALUES (?,?)').run(next.game?.quiz.name||'',JSON.stringify({label,logo}))
      }
      cue(state,next,input)
      commit(next)
      reply(200)
    } catch (e) {
      if (e instanceof Invalid) return reply(409,e.message)
      if (e instanceof SyntaxError) return reply(400,local?e.message:'Invalid request')
      if(res.headersSent)return res.destroy()
      console.error(e)
      reply(500,'Server error. Check the laptop console.')
    }
  })
  server.once('listening',store.recover)
  server.backup=destination=>{
    engine.requireRule(!state.game?.p.deadline && state.phase!=='open','Pause the question or close buzzing before backing up.')
    db.prepare('VACUUM INTO ?').run(destination)
  }
  server.shutdown=()=>{
    if(stopping)return
    stopping=true
    try{
      if(state.game && !state.game.p.paused)engine.pause(state,Date.now())
      else if(state.phase==='open')state.phase='closed'
      store.save(state)
    }finally{
      server.close()
      server.closeAllConnections()
    }
  }
  server.on('close',() => { clearInterval(timer); clearInterval(tick); db.close() })
  return server
}

if (require.main === module) {
  const args=process.argv.slice(2)
  require('./startup').run(createServer,args.some(x=>['--portable','--installed','--desktop'].includes(x)),args.includes('--installed'),args.includes('--desktop'))
}
module.exports = {createServer,networks}
