const $ = id => document.getElementById(id)
const role = location.pathname.slice(1) || 'phone'
document.body.className = role
document.title = 'QuizPlatform · ' + role
let state, stream, last, busy = false

async function send(action, fields = {}) {
  if (busy || !state) return false
  busy = true
  $('error').textContent = ''
  if (action === 'buzz') $('buzz').disabled = true
  try {
    const res = await fetch(role === 'host' ? '/admin' : '/play', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({action,...fields,revision:state.revision}), signal:AbortSignal.timeout(5000)
    })
    if (!res.ok) throw Error(await res.text() || 'Action failed')
    return true
  } catch (e) {
    $('error').textContent = e.message
    if($('settings')?.open) $('settingsError').textContent=e.message
    return false
  } finally {
    busy = false
    if (state && role === 'phone') phone(state)
  }
}

for (const action of role==='host'?['add','capacity']:['join']) {
  $(action).onsubmit = async event => {
    event.preventDefault()
    const input = $(action).querySelector('input')
    if (action === 'capacity') await send('limit',{limit:Number(input.value)})
    else if (await send(action,{name:input.value})) input.value = ''
  }
}
for (const action of role==='host'?['reset','open','close','lobby']:['cancel']) {
  $(action).onclick = () => {
    if (state?.order?.length && action !== 'close' && !confirm('Clear the current buzz order?')) return
    send(action)
  }
}
if(role==='host') $('network').onchange = e => send('address',{address:e.target.value})
else $('buzz').onclick = () => send('buzz',{round:state?.round})

function element(tag,text) {
  const node = document.createElement(tag)
  node.textContent = text
  return node
}
function button(label,click,disabled=false) {
  const node = element('button',label)
  node.onclick = click
  node.disabled = disabled
  return node
}
function row(name,status,...buttons) {
  const node = element('div','')
  node.className = 'row'
  node.append(element('b',name),element('small',status),...buttons)
  return node
}
function host(s,old) {
  const open = s.phase === 'open'
  $('open').disabled = open
  $('close').disabled = !open
  $('link').href = $('link').textContent = s.url
  if (s.limit !== old?.limit) $('limit').value = s.limit
  $('count').textContent = s.teams.length+' / '+s.limit
  if (JSON.stringify(s.addresses) !== JSON.stringify(old?.addresses))
    $('network').replaceChildren(...s.addresses.map(ip => new Option(ip,ip)))
  $('network').value = s.address
  $('roster').replaceChildren(...s.roster.map(({id,name,status},i) =>
    row(name,status,
      button('↑',()=>send('move',{id,step:-1}),!i),
      button('↓',()=>send('move',{id,step:1}),i === s.teams.length-1),
      button('Rename',()=>{
        const value = prompt('Team name',name)
        if (value) send('rename',{id,name:value})
      }),
      button('Unpair',()=>confirm('Disconnect '+name+'?') && send('release',{id}),status === 'Unpaired'),
      button('Remove',()=>confirm('Remove '+name+' and its buzz?') && send('remove',{id}),open))))
  $('requests').replaceChildren(...s.requests.map(({id,name,online}) => {
    const match = s.roster.find(t => t.name.toLowerCase() === name.toLowerCase())
    const replace = match && match.status !== 'Unpaired'
    return row(name,id.slice(0,6)+' · '+(online ? 'Online' : 'Offline'),
      button(replace ? 'Replace phone' : match ? 'Pair' : 'Approve',()=>{
        if (!replace || confirm('Revoke the previous phone for '+name+'?'))
          send('approve',{id,target:match?.id ?? null})
      },open || !online || (!match && s.teams.length >= s.limit)),
      button('Reject',()=>send('reject',{id})))
  }))
  if (!s.requests.length) $('requests').textContent = 'No pending requests'
  $('queue').replaceChildren(...s.order.map(name=>element('li',name)))
}
function phone(s) {
  const open = s.phase === 'open'
  $('title').textContent = s.name || s.pending || 'Join a team'
  $('join').hidden = !!(s.name || s.pending || open)
  $('cancel').hidden = !s.pending
  $('buzz').hidden = !s.name
  $('buzz').disabled = busy || !open || !!s.position
  $('buzz').textContent=s.position?'✓':busy?'Sending…':open?'BUZZ':'WAIT'
  $('buzz').classList?.toggle('registered',!!s.position)
  $('status').textContent = s.position ? 'Buzz registered · Position '+s.position :
    s.pending ? 'Show the host this code · '+s.code : s.name ? open ? 'Buzz now' : 'Waiting for the host' :
    open ? 'Joining resumes when buzzing closes.' : 'Use one phone per team. Enter the same name to replace a phone.'
}
function render(s) {
  const old = state
  state = s
  if(s.storageError)$('error').textContent='Saving failed. The event is paused. Check disk space and folder permissions before resuming.'
  $(role).hidden = false
  if (role === 'phone') return phone(s)
  const lobby = s.phase === 'join'
  $('live').hidden=!s.game
  for(const id of ['lobby','open','close','reset','add','capacity']) $(id).hidden=!!s.game
  $('title').textContent = lobby ? 'Team check-in' :
    s.phase === 'open' ? 'Buzz now' : 'Buzzing closed'
  if(s.game) {
    $('title').textContent=s.game.name+' · '+s.game.round
    live(s,old)
  } else $('media').replaceChildren()
  host(s,old)
  if(typeof operatorView==='function')operatorView(s,old)
  if(s.game) for(const b of $('roster').querySelectorAll('button')) b.hidden=b.textContent!=='Unpair'
}
function disconnected() {
  state = null
  $('connection').textContent = 'Reconnecting…'
  if(role==='phone'){
    $('buzz').disabled = true
    $('buzz').textContent='OFFLINE'
    $('status').textContent='Connection lost · Reconnecting…'
  }else{
    $('host').inert = true
    $('live').inert = true
  }
}
function connect() {
  stream?.close()
  disconnected()
  last = Date.now()
  stream = new EventSource('/events/'+role)
  stream.onerror = disconnected
  stream.onmessage = event => {
    last = Date.now()
    $('connection').textContent = role==='phone'?'● Connected':location.search==='?reader'?'● Quizmaster':'● Host live'
    if(role==='host'){
      $('host').inert = false
      $('live').inert = false
    }
    const update=JSON.parse(event.data)
    if (update.serverTime) {
      if (typeof syncClock==='function') syncClock(update)
      delete update.serverTime
    }
    if (!state || JSON.stringify(state) !== JSON.stringify(update)) render(update)
  }
}
setInterval(()=>{ if (Date.now()-last > 12000) connect() },2000)
window.addEventListener('online',connect)
window.addEventListener('pagehide',()=>stream?.close())
window.addEventListener('pageshow',event=>{if(event.persisted)connect()})
document.addEventListener('visibilitychange',()=>{ if (!document.hidden && Date.now()-last > 5000) connect() })
connect()
