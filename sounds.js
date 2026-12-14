// Original tones. Only the projector produces show audio. Nothing waits on playback.
function soundtrack() {
  let ctx,master,lastSecond,settings={}
  const motifs={
    open:[587,880], buzz:[988,784], correct:[523,659,784,1047],
    wrong:[277,207], pass:[392,523], warning:[740], timeout:[330,247,165],
    intro:[294,440,587,740,880], winner:[392,494,587,784,740,784,988,1175]
  }
  function play(name,delay=0) {
    if(!ctx || ctx.state!=='running' || settings.mute || settings[name]===false)return
    const step=({buzz:.055,open:.085,wrong:.16,warning:.05,winner:.15})[name]||.11
    motifs[name]?.forEach((hz,i)=>{
      const at=ctx.currentTime+delay+i*step
      const osc=ctx.createOscillator(),env=ctx.createGain()
      osc.type=['wrong','timeout'].includes(name)?'triangle':'sine'
      osc.frequency.value=hz
      env.gain.setValueAtTime(0,at)
      env.gain.linearRampToValueAtTime(.15,at+.009)
      const duration=name==='warning'?.09:step*1.8
      env.gain.exponentialRampToValueAtTime(.0001,at+duration)
      osc.connect(env).connect(master)
      osc.start(at);osc.stop(at+duration+.01)
    })
  }
  return {
    async enable(){
      if(!ctx){
        ctx=new AudioContext()
        master=ctx.createGain()
        master.connect(ctx.destination)
      }
      await ctx.resume()
      master.gain.value=settings.mute?0:1
      play('open')
    },
    update(s,old){
      settings=s.show?.sound||{}
      if(master)master.gain.value=settings.mute?0:1
      if(old && s.cue && s.cue.id!==old.cue?.id) s.cue.list.forEach((name,i)=>play(name,i*.34))
    },
    tick(value){
      if(value>0 && value<=5 && value!==lastSecond)play('warning')
      lastSecond=value
    }
  }
}
