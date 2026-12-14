const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const engine=require('./engine')
const {initial,view,change}=require('./event')
const {cue}=require('./presentation')
const sample=require('./examples/all-rounds.json')
function rehearsal(){
  const s=initial()
  engine.start(s,structuredClone(sample))
  const screen=()=>view(s,'screen')
  const host=()=>view(s,'host',null,new Set()).game
  const scene=scene=>change(s,{action:'scene',scene})
  const act=(op,fields={})=>{
    const before=structuredClone(s)
    const input={action:'game',op,...fields}
    change(s,input)
    cue(before,s,input)
  }
  return {s,screen,host,scene,act}
}
test('safe display scenes, recovery, private previews and explicit reveal',()=>{
  const {s,screen,host,scene,act}=rehearsal()
  assert.equal(screen().game.scene,'welcome')
  assert.match(host().upcoming,/planet/)
  for(const name of ['teams','standings','rules','break','join']){
    scene(name)
    assert.equal(screen().game.scene,name)
    assert.doesNotMatch(JSON.stringify(screen()),/planet|Mercury|alternatives|upcoming|history/)
  }
  act('next')
  assert.match(host().upcoming,/cube/)
  assert.doesNotMatch(JSON.stringify(screen()),/cube|Mercury/)
  assert.throws(()=>scene('join'))
  act('pause')
  assert.equal(screen().game.scene,'pause')
  assert.equal(screen().game.prompt,undefined)
  act('resume');act('correct')
  assert.deepEqual(s.cue.list,['correct'])
  assert.equal(screen().game.answer,undefined)
  act('reveal')
  assert.equal(screen().game.answer,'Mercury')
  scene('join')
  assert.equal(screen().game.answer,undefined)
  assert.equal(screen().game.scores[0].score,10)
  act('final')
  assert.equal(screen().game.stage,'final')
  assert.deepEqual(s.cue.list,['winner'])
})
test('pass cues, rapid progress, countdown and settings privacy',()=>{
  const {s,screen,host,act}=rehearsal()
  act('navigate',{index:1})
  assert.deepEqual(s.cue.list,['intro'])
  act('next');act('wrong')
  assert.deepEqual(s.cue.list,['wrong','pass'])
  assert.equal(screen().game.pass,1)
  act('navigate',{index:2});act('next')
  assert.equal(screen().game.number,1)
  assert.equal(screen().game.total,8)
  const upcoming=host().upcoming
  act('correct')
  assert.equal(screen().game.prompt,upcoming)
  assert.equal(screen().game.number,2)
  change(s,{action:'sound',key:'mute',value:true})
  assert.equal(screen().show.sound.mute,true)
  assert.throws(()=>change(s,{action:'sound',key:'unknown',value:true}))
  assert.equal(view(s,'phone','other').show,undefined)
})
test('nine original audio motifs, warning deduplication, master and per-effect mute',async()=>{
  let notes=0
  const gain={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}
  class AudioContext{
    state='running'
    currentTime=0
    resume(){}
    createGain(){return {connect(){},gain}}
    createOscillator(){return {frequency:{},connect:x=>x,start(){notes++},stop(){}}}
  }
  const fx=vm.runInNewContext(fs.readFileSync('sounds.js','utf8')+'\nsoundtrack()',{AudioContext})
  await fx.enable()
  for(const name of ['open','buzz','correct','wrong','pass','timeout','intro','winner']){
    const before=notes
    fx.update({cue:{id:name,list:[name]}},{})
    assert.ok(notes>before,name)
  }
  const before=notes
  fx.tick(5);fx.tick(5)
  assert.equal(notes,before+1)
  fx.update({show:{sound:{buzz:false}},cue:{id:'2',list:['buzz']}},{})
  fx.update({show:{sound:{mute:true}},cue:{id:'3',list:['winner']}},{})
  fx.tick(4)
  assert.equal(notes,before+1)
})
