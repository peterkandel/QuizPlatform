const test=require('node:test')
const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {initial,change,view}=require('./event')
const {start,command,context}=require('./engine')
const {validate}=require('./format')
const {sessions,copySession}=require('./session')
const {library,parse}=require('./library')
const demo=require('./examples/demonstration.json')

function fixture(count){
  const doc=structuredClone(demo)
  doc.teams=Array.from({length:count},(_,i)=>['काठमाडौँ','École 🦉','A & B <North>'][i]||'Team '+(i+1))
  const r=doc.rounds[2]
  const template=r.questions.slice(0,r.settings.count)
  r.questions=doc.teams.flatMap((name,i)=>template.map(q=>({...q,team:i+1,prompt:name+' · '+q.prompt})))
  doc.rounds[0].questions[0].prompt='What is the shortest year? '+ 'λ'.repeat(1973)
  assert.deepEqual(validate(doc,true),[])
  return doc
}
for(const count of [3,5,10])test(count+' teams complete nine rounds with independently calculated totals',()=>{
  const db=new DatabaseSync(':memory:')
  const books=library(db)
  const quiz=fixture(count)
  books.save(quiz)
  let s=initial()
  start(s,books.prepare(quiz.name))
  s.teams.forEach((t,i)=>t.device='d'+i)
  let now=10000
  const act=(op,fields={})=>{
    const next=copySession(s)
    command(next,{op,...fields},now)
    s=next
    now+=50
  }
  const round=index=>act('navigate',{index})
  const buzz=(i,token=s.round)=>change(s,{action:'buzz',round:token},'d'+i,[])
  const totals=Array(count).fill(0)
  const check=()=>assert.deepEqual(s.game.p.scores,totals)
  act('next')
  assert.equal(view(s,'screen').game.prompt.length,2000)
  act('correct');totals[0]+=10
  act('next');act('wrong');totals[1]-=5
  act('next');act('correct');totals[2]+=10
  check()
  round(1)
  act('next')
  for(let k=0;k<3;k++){
    assert.equal(s.game.p.team,(k+1)%count)
    act('skip')
  }
  assert.equal(s.game.p.stage,'done')
  act('next');assert.equal(s.game.p.team,2)
  act('wrong');totals[2]-=2
  act('correct');totals[3%count]+=5
  act('next');act('correct');totals[3%count]+=10
  check()
  round(2)
  for(let i=0;i<count;i++){
    act('next')
    const end=s.game.p.deadline
    assert.equal(s.game.p.team,i)
    act('skip')
    act('wrong');totals[i]--
    assert.equal(s.game.p.deadline,end)
    if(i===0){now=end;act('timeout')}
    else for(let j=0;j<7;j++){act('correct');totals[i]+=5}
    assert.equal(s.game.p.stage,'done')
  }
  check()
  round(3)
  act('next');act('open')
  const expired=s.round
  for(let i=count-1;i>=0;i--)buzz(i)
  assert.throws(()=>buzz(0))
  act('close')
  for(let i=count-1;i>0;i--){
    assert.equal(s.game.p.team,i)
    act('wrong');totals[i]-=5
  }
  act('correct');totals[0]+=10
  assert.throws(()=>buzz(0,expired))
  act('next');act('open');assert.throws(()=>buzz(1,expired))
  buzz(0);act('invalidate');buzz(1);act('correct');totals[1]+=10
  act('next');act('open');buzz(0);act('timeout')
  assert.equal(s.phase,'closed')
  act('open');buzz(1);act('correct');totals[1]+=10
  check()
  for(const index of [4,5,6]){
    round(index);act('next')
    assert.equal(s.game.p.stage,'preview')
    act('play');act('stop');act('guess')
    if(index===4)act('skip')
    if(index===6)buzz(0)
    totals[s.game.p.team]+=index===4?5:10
    act('correct');check()
    act('reveal')
    assert.ok(view(s,'screen').game.answer)
  }
  round(7)
  for(let i=0;i<4;i++){
    act('next',{index:i});act('correct')
    totals[i%count]+=i%2?20:10
  }
  assert.throws(()=>act('next',{index:1}))
  check()
  act('adjust',{team:0,delta:7});act('undo');check()
  const top=Math.max(...totals)+10
  for(const team of [0,1]){
    act('adjust',{team,delta:top-totals[team]})
    totals[team]=top
  }
  round(8);act('next');act('open')
  assert.throws(()=>buzz(2))
  buzz(1);act('correct');totals[1]++
  act('final');check()
  assert.equal(view(s,'screen').game.ranks[0].i,1)
  assert.equal(s.game.p.stage,'final')
  db.close()
})

test('extended event: 12 simulated hours, 2160 timed questions, 10 seats, repeated recovery',()=>{
  const db=new DatabaseSync(':memory:')
  const doc=fixture(10)
  doc.rounds=[{type:'direct',name:'Marathon',questions:Array.from({length:2160},(_,i)=>({prompt:'Question '+i,answer:'Private '+i}))}]
  let store=sessions(db),s=initial()
  start(s,doc)
  let now=Date.now()
  for(let i=0;i<2160;i++){
    const next=copySession(s)
    command(next,{op:'next'},now)
    assert.equal(next.game.p.deadline,now+20000)
    assert.equal(next.game.p.team,i%10)
    now+=20000
    command(next,{op:'correct'},now-1)
    store.save(next)
    s=next
    if(i%360===359){
      store=sessions(db)
      s=store.state
      store.recover()
      assert.ok(s.game.p.paused)
      command(s,{op:'resume'},now)
    }
  }
  assert.deepEqual(s.game.p.scores,Array(10).fill(2160))
  assert.equal(s.game.undo.length,50)
  assert.equal(s.game.history.length,100)
  assert.ok(db.prepare('SELECT length(snapshot) AS bytes FROM event').get().bytes<100000)
  db.close()
})

test('untrusted package errors, large input, Unicode matching and missing media',()=>{
  const doc=fixture(3)
  doc.teams[1]='E\u0301cole'
  const s=initial()
  start(s,doc)
  assert.equal(s.teams[1].name,'École')
  assert.throws(()=>parse('{"a":1,"\\u0061":2}'),/Duplicate/)
  assert.equal(parse('\uFEFF{"large":"'+'x'.repeat(4000000)+'"}').large.length,4000000)
  for(const x of [null,[],{},false,{...doc,rounds:[null]},{...doc,rounds:[{type:'rapid',questions:[{team:4294967294}]}]}])assert.ok(validate(x).length)
  delete doc.rounds[4].questions[0].media
  assert.match(validate(doc,true).join(' '),/media/)
})
test('undo cannot accidentally restart a paused timer and additional tie questions are reversible',()=>{
  const s=initial()
  start(s,fixture(3))
  const act=(op,fields={})=>command(s,{op,...fields})
  act('next');act('time',{delta:5});act('pause');act('undo')
  assert.equal(s.game.p.deadline,null)
  assert.ok(s.game.p.paused)
  act('resume');act('navigate',{index:8})
  for(let i=0;i<3;i++){act('next');act('end')}
  act('next');act('extra',{prompt:'One more',answer:'OK'})
  assert.equal(context(s).r.questions.length,4)
  act('undo')
  assert.equal(context(s).r.questions.length,3)
})
