const {initial}=require('./event')
const engine=require('./engine')
const {randomUUID}=require('node:crypto')

// The prepared definition is immutable during a run. Only small, mutable
// checkpoints belong on the path of a phone submission.
function snapshot(s) {
  if(!s.game)return s
  const {quiz,...live}=s.game
  return {...s,game:live}
}
function copySession(s){
  const next=structuredClone(snapshot(s))
  if(next.game)next.game.quiz=s.game.quiz
  return next
}
function sessions(db) {
  db.exec('CREATE TABLE IF NOT EXISTS event(id INTEGER PRIMARY KEY, snapshot TEXT NOT NULL); CREATE TABLE IF NOT EXISTS active_quiz(id INTEGER PRIMARY KEY, body TEXT NOT NULL)')
  const write=db.prepare('INSERT OR REPLACE INTO event VALUES(1,?)')
  const row=db.prepare('SELECT snapshot FROM event WHERE id=1').get()
  let state=row?JSON.parse(row.snapshot):initial()
  let definition
  // Stage 1–3 snapshots stored the entire quiz inline.
  if(state.game && !state.game.quiz){
    definition=JSON.parse(db.prepare('SELECT body FROM active_quiz WHERE id=1').get().body)
    state.game.quiz=definition
  }
  function save(next) {
    next.savedAt=Date.now()
    const text=JSON.stringify(snapshot(next))
    if(next.game?.quiz===definition) return write.run(text)
    db.exec('BEGIN IMMEDIATE')
    try{
      if(next.game)db.prepare('INSERT OR REPLACE INTO active_quiz VALUES(1,?)').run(JSON.stringify(next.game.quiz))
      else db.exec('DELETE FROM active_quiz')
      write.run(text)
      db.exec('COMMIT')
      definition=next.game?.quiz
    }catch(error){db.exec('ROLLBACK');throw error}
  }
  function recover(){
    if(state.game){
      if(!state.game.p.paused) engine.pause(state,state.savedAt||Date.now())
      state.revision=randomUUID()
    }else if(state.phase==='open')state.phase='closed'
    if(row)save(state)
    state=null
  }
  return {state,save,recover}
}
module.exports={sessions,copySession}
