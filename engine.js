const {randomUUID} = require('node:crypto')
const {defaults} = require('./format')
class Invalid extends Error {}
function requireRule(test,message='Unavailable in the current quiz state') {
  if (!test) throw new Invalid(message)
}
function context(s) {
  const {quiz,p}=s.game
  const base=quiz.rounds[p.r]
  const extra=p.extras?.[p.r]
  const r=extra ? {...base,questions:base.questions.concat(extra)} : base
  const q=r.questions[p.replacement ?? p.i]
  const cfg={...defaults,...r.settings,...q?.settings}
  const mode=r.type==='media' ? cfg.mode : r.type==='tie' ? 'buzzer' : r.type
  return {p,r,q,cfg,mode,n:s.teams.length}
}
function start(s,quiz) {
  s.teams=quiz.teams.map(name=>name.normalize()).map(name=>s.teams.find(t=>t.name===name) || {name,id:randomUUID(),device:null})
  s.limit=s.teams.length
  s.requests=[]
  s.game={quiz,p:{scores:s.teams.map(()=>0)},history:[],undo:[]}
  navigate(s,0)
  s.game.p.scene='welcome'
}
function clearBuzz(s) {
  s.phase='closed'
  s.order=[]
  s.round=null
}
function navigate(s,r) {
  const {game}=s
  requireRule(Number.isInteger(r) && game.quiz.rounds[r])
  const old=game.p
  game.p={scores:old.scores,r,stage:'ready',extras:old.extras,used:old.boards?.[r] || [],boards:old.boards || {},
    turn:0,pass:0,tried:[],consumed:old.consumed || {},serial:randomUUID()}
  const {p,cfg}=context(s)
  p.team=cfg.start-1
  p.scene='rules'
  clearBuzz(s)
}
function clock(p,seconds,now) {
  p.deadline=now+seconds*1000
}
function active(r) {
  return r.questions.flatMap((q,i)=>q.reserve ? [] : [i])
}
function loadQuestion(s,i,now) {
  const {p,r}=context(s)
  requireRule(Number.isInteger(i) && r.questions[i] && !r.questions[i].reserve)
  Object.assign(p,{i,pass:0,tried:[],revealed:false,stage:'asking',serial:randomUUID(),playing:false,plays:0})
  p.replacement=p.replacements?.[i]
  clearBuzz(s)
  const {q,cfg,mode,n}=context(s)
  if (mode==='rapid') return
  p.team=mode==='buzzer'?null:(q.team ? q.team-1 : (cfg.start-1+p.turn)%n)
  p.origin=p.team
  p.deadline=null
  if (r.type==='media') p.stage='preview'
  else if (mode==='buzzer') p.stage='armed'
  else clock(p,cfg.seconds,now)
}
function next(s,now,input={}) {
  const {p,r,cfg,n,mode}=context(s)
  requireRule(['ready','done'].includes(p.stage))
  if (p.stage==='done') p.turn++
  const indices=active(r)
  if (r.type==='tie' && !p.tied) {
    const high=Math.max(...p.scores)
    const group=input.tied ?? p.scores.flatMap((v,i)=>v===high?[i]:[])
    requireRule(Array.isArray(group) && group.length>=2 && group.every(i=>Number.isInteger(i) && s.teams[i] && p.scores[i]===p.scores[group[0]]) && new Set(group).size===group.length,'Choose at least two teams on equal scores')
    p.tied=group
  }
  if (mode==='category') {
    requireRule(indices.includes(input.index) && !p.used.includes(input.index),'Choose an unused tile')
    p.turn=p.used.length
    p.used.push(input.index)
    p.boards[p.r]=p.used
    loadQuestion(s,input.index,now)
  } else if (mode==='rapid' && p.turn<n) {
    p.team=(cfg.start-1+p.turn)%n
    p.skipped=[]
    p.queue=indices.filter(i=>r.questions[i].team===p.team+1)
    clock(p,cfg.duration,now)
    loadQuestion(s,p.queue.shift(),now)
  } else if ((mode!=='rapid' && indices[p.turn]!==undefined) && !p.winner) {
    loadQuestion(s,indices[p.turn],now)
  } else {
    p.stage='complete'
    p.playing=false
    clearBuzz(s)
  }
}
function eligible(s,i) {
  const {p}=s.game
  return !!s.teams[i] && (!p.tied || p.tied.includes(i)) && !p.tried.includes(i)
}
function open(s) {
  const {p,mode,cfg}=context(s)
  requireRule(mode==='buzzer' && p.stage==='armed' && !p.revealed && s.teams.some((_,i)=>eligible(s,i)))
  requireRule(!p.tried.length || cfg.reopen!=='never')
  s.phase='open'
  s.round=randomUUID()
  p.stage='listening'
}
function buzz(s,team,now) {
  const {p}=s.game
  const i=s.teams.indexOf(team)
  requireRule(!p.paused && eligible(s,i) && ['listening','asking'].includes(p.stage))
  s.order.push(team.id)
  if (p.stage==='listening') pick(s,now)
}
function finish(s) {
  const {p}=s.game
  p.stage='done'
  p.playing=false
  p.deadline=null
  s.phase='closed'
}
function pick(s,now) {
  const {p,cfg}=context(s)
  const i=s.order.map(id=>s.teams.findIndex(t=>t.id===id)).find(i=>eligible(s,i))
  if (i!==undefined) {
    p.team=i
    p.stage='asking'
    clock(p,cfg.seconds,now)
    return
  }
  s.phase='closed'
  p.team=null
  p.deadline=null
  p.stage='armed'
  if (!s.teams.some((_,i)=>eligible(s,i)) || cfg.reopen==='never') finish(s)
  else if (cfg.reopen==='auto') open(s)
}
function award(s,i,delta) {
  const {p,quiz}=s.game
  requireRule(Number.isInteger(i) && s.teams[i] && Number.isSafeInteger(delta) && Math.abs(delta)<=10000)
  const score=p.scores[i]+delta
  p.scores[i]=quiz.negative ? score : Math.max(0,score)
}
function judge(s,result,now) {
  const {p,r,q,cfg,mode,n}=context(s)
  requireRule(p.stage==='asking' && ['correct','wrong','skip','timeout','invalidate'].includes(result))
  const correct=result==='correct'
  if (result==='invalidate') requireRule(mode==='buzzer')
  if (result==='timeout' && mode==='rapid') return finish(s)
  const points=mode==='category'?q.value:p.pass?cfg.passPoints:cfg.points
  if (correct) award(s,p.team,points)
  if (result==='wrong') award(s,p.team,-cfg.penalty)
  if (mode==='rapid') {
    if (result==='skip' && cfg.revisit && !p.skipped.includes(p.i)) {
      p.skipped.push(p.i)
      p.queue.push(p.i)
    }
    if (p.queue.length) return loadQuestion(s,p.queue.shift(),now)
  }
  if (mode==='pass' && !correct && p.pass<Math.min(n-1,cfg.passes)) {
    p.pass++
    p.team=(p.origin+p.pass)%n
    clock(p,cfg.passSeconds,now)
    return
  }
  if (mode==='buzzer') {
    p.tried.push(p.team)
    if (!correct) return pick(s,now)
    if (r.type==='tie') p.winner=p.team+1
  }
  finish(s)
}
function pause(s,now) {
  const {p}=s.game
  p.paused=true
  p.playing=false
  p.remaining=p.deadline ? Math.max(1,p.deadline-now) : null
  p.previousPhase=s.phase
  p.deadline=null
  p.wasOpen=s.phase==='open'
  s.phase='closed'
}
function log(game,entry) {
  game.history.push(entry)
  if(game.history.length>100)game.history.splice(0,game.history.length-100)
}
function record(s,label,now) {
  const {p,history,undo}=s.game
  undo.push(structuredClone({p,phase:s.phase,order:s.order,at:now}))
  if (undo.length>50) undo.shift()
  log(s.game,{label,at:now,round:p.r+1,question:p.i===undefined?null:p.i+1,team:s.teams[p.team]?.name})
}
function command(s,input,now=Date.now()) {
  const {op}=input
  const {p,r,cfg,mode,q}=context(s)
  const g=s.game
  if (op==='undo') {
    const back=g.undo.pop()
    requireRule(back,'Nothing left to undo')
    g.p=back.p
    s.order=back.order
    s.phase=back.phase
    s.round=randomUUID()
    if (g.p.deadline) g.p.deadline=now+Math.max(1000,g.p.deadline-back.at)
    g.p.serial=randomUUID()
    if(p.paused && !g.p.paused)pause(s,now)
    log(g,{label:'undo',at:now})
    return
  }
  if (op==='pause') {
    requireRule(!p.paused)
    return pause(s,now)
  }
  if (op==='resume') {
    requireRule(p.paused)
    p.paused=false
    if (p.remaining) p.deadline=now+p.remaining
    p.remaining=null
    if (p.wasOpen) {s.phase='open';s.round=randomUUID()}
    else if(p.previousPhase==='join')s.phase='join'
    return
  }
  requireRule(!p.paused || ['adjust','time'].includes(op),'Resume the quiz first')
  record(s,op,now)
  if(['next','extra','reveal','final','play'].includes(op)) {
    p.scene='live'
    if(s.phase==='join') s.phase='closed'
  }
  const entry=g.history.at(-1)
  switch(op) {
    case 'navigate': navigate(s,input.index); entry.label+=' → '+(input.index+1); break
    case 'next': next(s,now,input); break
    case 'extra': {
      requireRule(r.type==='tie' && !p.winner && p.stage==='complete' && p.tied)
      for(const text of [input.prompt,input.answer]) requireRule(typeof text==='string' && text.trim() && text.length<=2000,'Enter a prompt and answer')
      p.extras??={}
      const list=p.extras[p.r]??=[]
      list.push({prompt:input.prompt,answer:input.answer})
      loadQuestion(s,r.questions.length,now)
      break
    }
    case 'correct': case 'wrong': case 'skip': case 'invalidate': case 'timeout':
      judge(s,op,now); break
    case 'end':
      requireRule(['asking','listening','preview','armed'].includes(p.stage))
      finish(s); break
    case 'open': open(s); break
    case 'close':
      requireRule(s.phase==='open')
      s.phase='closed'
      if (p.stage==='listening') p.stage='armed'
      break
    case 'reset':
      requireRule(mode==='buzzer' && ['asking','listening','armed'].includes(p.stage))
      clearBuzz(s)
      Object.assign(p,{stage:'armed',deadline:null,team:null,tried:[]})
      break
    case 'reveal': requireRule(p.stage==='done'); p.revealed=true; break
    case 'guess':
      requireRule(p.stage==='preview')
      if (mode==='buzzer') {p.stage='armed';open(s)}
      else {p.stage='asking';clock(p,cfg.seconds,now)}
      break
    case 'play': case 'stop':
      requireRule(q?.media && !['complete','final'].includes(p.stage))
      if (op==='play') {
        requireRule(!p.plays || cfg.replay,'Replay disabled')
        p.plays++
      }
      p.playing=op==='play'
      break
    case 'time': {
      const key=p.paused?'remaining':'deadline'
      requireRule(p[key] && Number.isInteger(input.delta) && Math.abs(input.delta)<=3600)
      p[key]=Math.max((p.paused?0:now)+1000,p[key]+input.delta*1000)
      entry.label+=' '+input.delta+'s'
      break
    }
    case 'adjust':
      award(s,input.team,input.delta)
      entry.team=s.teams[input.team].name
      entry.label+=' '+input.delta
      break
    case 'replace': {
      const alt=r.questions[input.index]
      const key=p.r+':'+input.index
      requireRule(['asking','preview','armed','listening'].includes(p.stage) && Number.isInteger(input.index) && alt?.reserve && !p.consumed[key])
      requireRule(!alt.team || alt.team-1===(p.origin??p.team),'Reserve belongs to another team')
      if (mode==='category') requireRule(alt.value===q.value && alt.category===q.category,'Choose a matching tile')
      const original=p.origin
      p.replacements??={}
      p.replacements[p.i]=input.index
      loadQuestion(s,p.i,now)
      if (mode!=='rapid' && mode!=='buzzer') p.team=p.origin=original
      p.consumed[key]=true
      if (p.deadline && mode!=='rapid') clock(p,context(s).cfg.seconds,now)
      break
    }
    case 'final': finish(s); p.stage='final'; clearBuzz(s); break
    default: throw new Invalid('Unknown quiz command')
  }
  entry.changes=g.p.scores.map((v,i)=>v-g.undo.at(-1).p.scores[i])
}
function projection(s,host=false) {
  const {p,r,q,mode,cfg}=context(s)
  const {quiz,history,undo}=s.game
  const visible=q && !['complete','final','ready'].includes(p.stage)
  const scores=s.teams.map((t,i)=>({name:t.name,score:p.scores[i],i}))
  const ranks=[...scores].sort((a,b)=>b.score-a.score)
  ranks.forEach(t=>{t.rank=1+ranks.findIndex(x=>x.score===t.score)})
  const result={name:quiz.name,round:r.name,type:r.type,mode,index:p.r,stage:p.stage,
    scores,ranks,team:s.teams[p.team]?.name,pass:p.pass,paused:p.paused,remaining:p.remaining,
    deadline:p.deadline,serial:p.serial,number:p.turn+1,winner:s.teams[p.winner-1]?.name,
    tied:p.tied?.map(i=>s.teams[i].name),playing:p.playing,plays:p.plays}
  if (visible) {
    result.prompt=q.prompt
    if (q.media) result.media={mime:q.media.mime,src:'/current/'+p.serial}
    if (p.revealed) Object.assign(result,{answer:q.answer,explanation:q.explanation})
  }
  if (mode==='category') {
    result.board=active(r).map(i=>({index:i,category:r.questions[i].category,value:r.questions[i].value,used:p.used.includes(i)}))
    if (['ready','done'].includes(p.stage)) result.chooser=s.teams[(cfg.start-1+p.used.length)%scores.length].name
  }
  if (host) Object.assign(result,{key:visible?{answer:q.answer,alternatives:q.alternatives,explanation:q.explanation}:null,
    rounds:quiz.rounds.map(r=>r.name),history:history.slice(-25),undo:undo.length,cfg,
    reserves:r.questions.flatMap((x,i)=>x.reserve && !p.consumed[p.r+':'+i] &&
      (!x.team || x.team-1===(p.origin??p.team)) &&
      (mode!=='category' || x.value===q?.value && x.category===q?.category) ? [{i,prompt:x.prompt}] : [])})
  return result
}
module.exports={start,command,buzz,eligible,pause,projection,context,Invalid,requireRule}
