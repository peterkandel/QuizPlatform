let localDeadline=0
function syncClock(s) {
  localDeadline=Date.now()+s.game.deadline-s.serverTime
  updateClock()
}
function updateClock() {
  if(localDeadline) $('clock').textContent=Math.max(0,Math.ceil((localDeadline-Date.now())/1000))+' s'
}
setInterval(updateClock,150)
function game(op,fields={}) {return send('game',{op,...fields})}
function playMedia(g,old) {
  const box=$('media')
  if(!g.media || g.paused) {box.replaceChildren();return}
  const image=g.media.mime.startsWith('image')
  if(g.serial!==old?.serial || !box.firstChild) {
    const node=document.createElement(image?'img':g.media.mime.split('/')[0])
    node.src=g.media.src
    node.onerror=()=>{$('error').textContent='Media unavailable on this device'}
    if(!image) node.controls=role==='host' || g.playing
    box.replaceChildren(node)
  }
  if(image || role==='host') return
  const player=box.firstChild
  if(!g.playing) {player.pause();player.controls=false;return}
  player.controls=true
  if(old?.plays!==g.plays || !old.playing || old.serial!==g.serial) {
    player.currentTime=0
    player.play().catch(()=>{$('error').textContent='Press play on this display to enable sound.'})
  }
}
function board(g) {
  const grid=element('div','')
  grid.className='board'
  for (const name of new Set(g.board.map(x=>x.category))) {
    const col=element('article','')
    col.append(element('strong',name))
    for(const tile of g.board.filter(x=>x.category===name).sort((a,b)=>a.value-b.value)) {
      col.append(button(tile.value+(tile.used?' ✓':''),()=>game('next',{index:tile.index}),tile.used || role!=='host' || g.paused))
    }
    grid.append(col)
  }
  return grid
}
function live(s,old) {
  const g=s.game
  if(!g.deadline) localDeadline=0
  $('clock').textContent=g.paused?'Paused'+(g.remaining?' · '+Math.ceil(g.remaining/1000)+' s':''):''
  updateClock()
  $('scores').replaceChildren(...g.scores.map(t=>element('b',t.name+'  '+t.score)))
  const panel=$('question')
  panel.replaceChildren()
  $('script').scrollTop=0
  panel.classList.toggle('long',(g.prompt?.length||0)>140)
  if(g.paused) panel.append(element('h2','Clock stopped'),element('p','Check the team and time before resuming.'))
  else if(g.stage==='ready')panel.append(element('h2',g.round),element('p',g.rules))
  if(g.stage==='final') {
    panel.append(element('h2','Final standings'),...g.ranks.map(t=>element('div','#'+t.rank+'   '+t.name+' · '+t.score)))
  } else if(!g.paused) {
    if(g.tied)panel.append(element('small','Tie-break · '+g.tied.join(' / ')))
    if(g.stage==='complete') panel.append(element('h2',g.type==='tie' && !g.winner?'Still tied · additional questions needed':'Round complete'))
    if(g.stage==='listening') panel.append(element('h2','Buzz now'))
    if(g.prompt) panel.append(element('h2',g.prompt))
    if(g.answer) panel.append(element('p',g.answer+'  '+(g.explanation||'')))
    if(g.winner) panel.append(element('b','Tie-break winner · '+g.winner))
    if(g.chooser) {
      panel.append(element('h3',g.board.every(x=>x.used)?'Board complete':g.chooser+' chooses'),board(g))
    }
    if(role==='host' && g.key){
      const key=element('article','')
      key.append(element('small','PRIVATE ANSWER'),element('b',[g.key.answer,...g.key.alternatives||[]].join(' / ')))
      if(g.key.explanation)key.append(element('p',g.key.explanation))
      panel.append(key)
    }
  }
  playMedia(g,old?.game)
  $('media').hidden=!!g.paused
  if(role==='host') controls(s)
}
function controls(s) {
  const g=s.game, actions=$('actions')
  const primary=element('nav',''), tools=element('div','')
  tools.className='row'
  const add=(label,op,fields)=>{
    const b=button(label,()=>{
      if(op==='reveal' && !confirm('Show the answer and explanation on the public projector?'))return
      game(op,fields)
    })
    b.dataset.op=op
    primary.append(b)
  }
  const asking=g.stage==='asking'
  const ready=['ready','done'].includes(g.stage)
  const buzzer=g.mode==='buzzer'
  if(!g.paused) {
    if(g.type==='tie' && g.stage==='complete' && !g.winner) primary.append(button('Additional question',()=>{
      const text=prompt('Public question')
      if(text) {
        const answer=prompt('Private answer')
        if(answer) game('extra',{prompt:text,answer})
      }
    }))
    if(ready && !g.board && !g.winner) {
      if(g.type==='tie' && !g.tied) {
        const high=g.ranks[0].score
        const boxes=g.scores.map(t=>{
          const box=element('input','')
          box.type='checkbox'
          box.checked=t.score===high
          const label=element('label',t.name)
          label.prepend(box)
          primary.append(label)
          return box
        })
        primary.append(button('Start tie-break',()=>game('next',{tied:boxes.flatMap((b,i)=>b.checked?[i]:[])})))
      } else add(g.stage==='ready'?'Start round':g.mode==='rapid'?'Next team':'Next question','next')
    }
    if(g.stage==='preview') add('Start guessing','guess')
    if(g.stage==='armed') add('Open buzzing','open')
    if(s.phase==='open') add('Close buzzing','close')
    if(asking) {
      add('Correct [C]','correct')
      add('Wrong [W]','wrong')
      add(g.mode==='pass'?'Pass [S]':'Skip [S]','skip')
      if(buzzer) add('Invalidate','invalidate')
    }
    if(buzzer && ['armed','listening','asking'].includes(g.stage)) add('Reset buzzes','reset')
    if(g.stage==='done' && !g.answer) add('Reveal answer','reveal')
    if(g.media && !g.media.mime.startsWith('image')) {
      if(!g.plays || g.cfg.replay) add(g.plays?'Replay':'Play on screen','play')
      if(g.playing) add('Stop media','stop')
    }
    if(['armed','listening','asking','preview'].includes(g.stage)) {
      add(g.mode==='rapid'?'End set':'End question','end')
      if(g.reserves.length) {
        const select=element('select','')
        for(const x of g.reserves) select.add(new Option(x.prompt.slice(0,45),x.i))
        tools.append(select,button('Replace',()=>game('replace',{index:+select.value})))
      }
    }
  }
  add(g.paused?'Resume [P]':'Pause [P]',g.paused?'resume':'pause')
  if(g.deadline || g.paused && g.remaining) {
    add('−5 s','time',{delta:-5});add('+5 s','time',{delta:5})
  }
  if(g.undo) add('Undo','undo')
  const rounds=element('select','')
  g.rounds.forEach((name,i)=>rounds.add(new Option((i+1)+'. '+name,i)))
  rounds.value=g.index
  if(!g.paused) tools.append(rounds,button('Go to round',()=>{
    if(confirm('Start this round from the beginning? Scores and used tiles remain.')) game('navigate',{index:+rounds.value})
  }),button('Next round',()=>game('navigate',{index:g.index+1}),g.index===g.rounds.length-1),button('Final rankings',()=>game('final')))
  tools.append(button('Adjust score',()=>{
    const seat=prompt(g.scores.map(t=>(t.i+1)+'. '+t.name).join('\n')+'\nSeat number')
    if(!seat)return
    const delta=prompt('Points to add or subtract (e.g. -5)')
    if(delta)game('adjust',{team:Number(seat)-1,delta:Number(delta)})
  }),button('Exit event',()=>confirm('Clear live scores and return to check-in? Saved packages remain.') && send('exit')))
  const log=element('details','')
  log.open=actions.querySelector('details')?.open || false
  log.append(element('summary','Recent corrections & actions'))
  for(const h of [...g.history].reverse()) log.append(element('div',[new Date(h.at).toLocaleTimeString(),h.round?'R'+h.round:'',h.question?'Q'+h.question:'',h.team,h.label,h.changes?.some(Boolean)?h.changes.join(' / '):''].join(' ')))
  actions.replaceChildren(primary,tools,log)
}
document.addEventListener('keydown',e=>{
  if(role!=='host' || location.search==='?reader' || $('settings').open || !state?.game || e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.target.matches('input,textarea,select')) return
  const op={c:'correct',w:'wrong',s:'skip',p:state.game.paused?'resume':'pause'}[e.key.toLowerCase()]
  if(op && (e.key.toLowerCase()==='p' || !state.game.paused && state.game.stage==='asking')) game(op)
})
