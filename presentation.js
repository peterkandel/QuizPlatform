const {randomUUID}=require('node:crypto')
const {context,requireRule}=require('./engine')
const {defaults}=require('./format')

const scenes=['live','welcome','join','teams','rules','standings','break']
const sounds=['open','buzz','correct','wrong','pass','warning','timeout','intro','winner']

function configure(s,input) {
  const show=s.show??={}
  if(input.action==='sound'){
    requireRule([...sounds,'mute'].includes(input.key) && typeof input.value==='boolean')
    show.sound??={}
    show.sound[input.key]=input.value
  } else if(input.action==='brand'){
    requireRule(typeof input.label==='string' && input.label.length<=80)
    show.label=input.label.trim()
  } else {
    const p=s.game?.p
    requireRule(p && scenes.includes(input.scene))
    requireRule(!p.paused && ['ready','done','complete','final'].includes(p.stage),'Finish the question or use emergency pause.')
    p.scene=input.scene
    p.playing=false
    s.phase=input.scene==='join'?'join':'closed'
  }
}
function rules(mode,cfg,n,type) {
  const intro=type==='media'?'Watch or listen first. ':''
  const penalty=cfg.penalty?' Wrong answers cost '+cfg.penalty+' points.':''
  const timing=cfg.seconds+' seconds'
  const rule={
    direct:'Answer in clockwise order. '+timing+' for '+cfg.points+' points.',
    pass:timing+' for '+cfg.points+' points. Up to '+Math.min(n-1,cfg.passes)+' clockwise passes, '+cfg.passSeconds+' seconds for '+cfg.passPoints+' points each.',
    rapid:cfg.count+' questions in '+cfg.duration+' seconds per team. '+cfg.points+' points each. '+(cfg.revisit?'Skipped questions return once.':'Skips are final.'),
    category:'Choose an unused tile in turn. Answer within '+timing+' for the value shown.',
    buzzer:(type==='tie'?'Tied teams only. First correct answer wins. ':'Buzz once when the host opens. ')+timing+' to answer for '+cfg.points+' points.'
  }
  return intro+rule[mode]+penalty
}
function present(s,result,host) {
  const {p,r,mode,cfg,n}=context(s)
  const g=result.game
  g.scene=p.paused?'pause':p.scene || (s.phase==='join'?'join':'live')
  g.rules=rules(mode,{...defaults,...r.settings},n,r.type)
  if(mode==='rapid'){
    g.total=cfg.count
    g.number=r.questions.filter((q,i)=>!q.reserve && q.team===p.team+1 && i<=p.i).length
    g.revisit=p.skipped?.includes(p.i)
  }
  if(host) {
    g.current=p.replacement??p.i
    const indices=r.questions.flatMap((q,i)=>q.reserve?[]:[i])
    let next=indices[p.stage==='ready'?0:p.turn+1]
    if(mode==='category' || p.stage==='final' || p.winner) next=undefined
    if(mode==='rapid' && p.stage!=='final'){
      const turn=p.stage==='ready'?0:p.turn+1
      const team=(cfg.start-1+turn)%n+1
      next=(p.stage==='asking'?p.queue?.[0]:undefined) ?? (turn<n?indices.find(i=>r.questions[i].team===team):undefined)
    }
    if(next!==undefined) g.upcoming=r.questions[p.replacements?.[next]??next]?.prompt
    return
  }
  if(g.scene!=='live'){
    for(const key of ['prompt','answer','explanation','media','board','chooser','team','winner','playing','tied']) delete g[key]
    result.order=[]
  }
}
function cue(before,after,input) {
  const a=before.game?.p,b=after.game?.p
  const list=[]
  if(input.action==='buzz') list.push('buzz')
  if(after.phase==='open' && before.phase!=='open') list.push('open')
  if(input.action==='game' && ['correct','wrong','timeout'].includes(input.op)) list.push(input.op)
  if(b && b.pass>a?.pass) list.push('pass')
  if(input.action==='scene' && input.scene==='rules' || input.action==='game' && input.op==='navigate') list.push('intro')
  if(input.action==='game' && input.op==='final' || (b?.winner && !a?.winner)) list.push('winner')
  if(list.length) after.cue={id:randomUUID(),list}
}
module.exports={configure,present,cue}
