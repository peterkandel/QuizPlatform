const $=id=>document.getElementById(id)
const preview=window.self!==window.top || location.search.includes('preview')
const audio=soundtrack()
let current,deadline=0,lastMessage=0,stream,toolTimeout
function node(tag,text){
  const el=document.createElement(tag)
  el.textContent=text
  return el
}
function tools(){
  if(preview)return
  $('screenTools').classList.add('visible')
  clearTimeout(toolTimeout)
  toolTimeout=setTimeout(()=>$('screenTools').classList.remove('visible'),2700)
}
document.addEventListener('pointermove',tools)
document.addEventListener('keydown',tools)
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
$('audio').onclick=async()=>{
  await audio.enable()
  $('audio').textContent='Sound enabled'
  $('audio').disabled=true
}
tools()

function tick(){
  const seconds=deadline?Math.max(0,Math.ceil((deadline-Date.now())/1000)):null
  $('seconds').textContent=seconds===null?'':seconds>=100?Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):seconds
  $('seconds').classList.toggle('wide',seconds>=100)
  $('seconds').classList.toggle('urgent',seconds!==null && seconds<=5)
  if(!preview)audio.tick(seconds)
}
setInterval(tick,100)

function fit(el,max,min=10){
  if(!el.textContent)return
  let lo=min,hi=Math.max(min,Math.floor(max))
  while(lo<hi){
    const mid=Math.ceil((lo+hi)/2)
    el.style.fontSize=mid+'px'
    const height=el=== $('copy') ? [...el.children].reduce((h,item)=>{
      if(!item.textContent)return h
      const css=getComputedStyle(item)
      return h+item.scrollHeight+parseFloat(css.marginTop)+parseFloat(css.marginBottom)
    },0):el.scrollHeight
    const name=el.matches('#strip>div')?el.firstChild:null
    if(height>el.clientHeight+1 || el.scrollWidth>el.clientWidth+1 || (name && name.scrollWidth>name.clientWidth+1))hi=mid-1
    else lo=mid
  }
  el.style.fontSize=lo+'px'
}
function size(){
  fit($('copy'),Math.min(innerHeight*.129,innerWidth*.076),5)
  fit($('brand'),innerWidth*.023,5)
  fit($('round'),innerWidth*.021,5)
  for(const cell of $('strip').children)fit(cell,innerWidth*.027,5)
  fit($('rail'),innerWidth*.023,5)
}
window.addEventListener('resize',size)
function scoreboard(g,old){
  const strip=$('strip')
  const scores=g?.scores||[]
  strip.replaceChildren()
  strip.style.setProperty('--cols',Math.min(6,scores.length))
  strip.style.setProperty('--rows',Math.ceil(scores.length/6))
  for(const t of scores){
    const item=node('div','')
    item.append(node('span',t.name),node('b',t.score))
    if(g.team===t.name && g.prompt)item.className='active'
    if(old?.scores[t.i] && old.scores[t.i].score!==t.score)item.classList.add('changed')
    strip.append(item)
  }
}
function media(g,old,sound){
  const area=$('asset')
  if(!g?.media){area.replaceChildren();return}
  const image=g.media.mime.startsWith('image/')
  if(!old?.media || old?.serial!==g.serial || !area.firstChild){
    const player=node(image?'img':g.media.mime.split('/')[0],'')
    player.src=g.media.src
    player.onerror=()=>area.replaceChildren(node('strong','Media unavailable'))
    area.replaceChildren(player)
  }
  const player=area.firstChild
  if(image || !player.play)return
  player.muted=preview || !!sound?.mute
  if(!g.playing){player.pause();player.controls=false;return}
  if(old?.plays!==g.plays || !old?.playing || old?.serial!==g.serial || player.paused && !old?.media){
    player.currentTime=0
    player.play().catch(()=>{player.controls=!preview})
  }
}
function render(s,old){
  const g=s.game, before=old?.game
  const scene=g?.scene || (s.phase==='join'?'join':'live')
  document.body.dataset.scene=scene
  $('logo').hidden=!s.show?.logo
  if(s.show?.logo && $('logo').dataset.id!==s.show.logo.id){
    $('logo').dataset.id=s.show.logo.id
    $('logo').src='/logo?'+s.show.logo.id
  }
  $('brand').textContent=s.show?.label || g?.name || 'QuizPlatform'
  $('round').textContent=g && !['welcome','join','break','teams'].includes(scene)?String(g.index+1).padStart(2,'0')+'  /  '+g.round:''
  const rail=$('rail')
  rail.replaceChildren()
  const copy=$('copy'),detail=$('detail')
  detail.replaceChildren()
  function show(kicker,title,body=''){
    $('kicker').textContent=kicker
    $('headline').textContent=title
    if(body)detail.textContent=body
  }
  function list(items){
    const ul=node('div','')
    ul.className='displayList'
    for(const item of items)ul.append(node('div',item))
    detail.append(ul)
  }
  scoreboard(g,before)
  media(g?.answer?null:g,before,s.show?.sound)
  const names=s.teams
  if(scene==='join'){
    const qr=node('img','')
    qr.alt='Scan to join'
    qr.src='/qr?'+encodeURIComponent(s.url)
    $('asset').replaceChildren(qr)
    show('Team check-in','Join the quiz')
    detail.append(node('div','1. Join the event Wi-Fi.'),node('div','2. Scan the code or open'),node('strong',s.url),node('div','3. Enter your team name and wait for approval.'))
    if(!g)rail.textContent=names.join('   /   ')
  } else if(!g){
    show('Buzzer rehearsal',s.phase==='open'?'Buzz now':'Buzzing closed')
  } else if(scene==='pause')show('Clock stopped','Paused')
  else if(scene==='break')show(g.name,'Intermission','We’ll be back shortly.')
  else if(scene==='welcome')show('Welcome to',g.name,s.show?.label||'')
  else if(scene==='teams'){
    show('Clockwise seating','Meet the teams')
    list(names.map((t,i)=>(i+1)+'   '+t))
  } else if(scene==='rules')show('Round '+(g.index+1),g.round,g.rules)
  else if(scene==='standings' || g.stage==='final'){
    const final=g.stage==='final'
    const leaders=g.ranks.filter(t=>t.rank===1)
    show(final?(leaders.length>1?'Joint winners':'Winner'):'Current standings',final?leaders.map(t=>t.name).join('  /  '):g.name)
    list(g.ranks.map(t=>'#'+t.rank+'   '+t.name+'   ·   '+t.score))
  } else if(g.answer)show('Correct answer',g.answer,g.explanation)
  else if(g.chooser){
    show('Category selection',g.board.every(t=>t.used)?'Board complete':g.chooser+' chooses')
    list(g.board.map(t=>t.category+'  ·  '+(t.used?'✓':t.value)))
  } else if(g.stage==='complete' || g.winner)show(g.round,g.winner?g.winner+' wins the tie-break':'Round complete')
  else if(g.stage==='ready')show('Up next',g.round,g.rules)
  else {
    const status=g.stage==='listening'?'Buzz now':g.stage==='armed'?'Stand by':g.team || 'Listen closely'
    const number=g.mode==='rapid'?(g.revisit?'Revisit ':'')+g.number+' / '+g.total:'Q '+String(g.number).padStart(2,'0')
    show([status,g.pass?'Pass '+g.pass:'',number].filter(Boolean).join('   /   '),g.prompt)
    if(g.tied && !s.order.length)rail.textContent=g.tied.join('   /   ')
  }
  if(scene==='live' && s.order.length)rail.textContent=s.order.map((t,i)=>(i+1)+'  '+t).join('     /     ')
  if(before?.serial!==g?.serial || before?.scene!==scene || g?.pass!==before?.pass || g?.answer!==before?.answer || before?.stage!==g?.stage){
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)copy.animate([{transform:'translateY(5px)',opacity:.85},{transform:'none',opacity:1}],{duration:160})
  }
  tick()
  size()
}
function connect(){
  stream?.close()
  lastMessage=Date.now()
  stream=new EventSource('/events/screen')
  stream.onerror=()=>{$('lost').hidden=false;current=null}
  stream.onmessage=e=>{
    lastMessage=Date.now()
    $('lost').hidden=true
    const s=JSON.parse(e.data)
    deadline=s.game?.deadline?Date.now()+s.game.deadline-s.serverTime:0
    delete s.serverTime
    if(!preview)audio.update(s,current)
    if(JSON.stringify(s)!==JSON.stringify(current))render(s,current)
    current=s
  }
}
if(location.search==='?preview' && window.parent!==window){
  window.addEventListener('message',e=>{
    if(e.origin!==location.origin || e.source!==window.parent || e.data?.type!=='projector')return
    const s=e.data.publicView
    deadline=e.data.deadline
    $('lost').hidden=true
    render(s,current)
    current=s
  })
}else{
  window.addEventListener('pagehide',()=>stream?.close())
  window.addEventListener('pageshow',e=>{if(e.persisted)connect()})
  setInterval(()=>{if(Date.now()-lastMessage>12000){$('lost').hidden=false;current=null;connect()}},2000)
  connect()
}
