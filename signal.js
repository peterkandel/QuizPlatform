// Loaded exclusively on the loopback host page.
const reader=location.search==='?reader'
document.body.classList.toggle('reader',reader)
$('links').hidden=reader
const scenes={welcome:'Welcome',join:'Join QR',teams:'Teams',rules:'Rules',live:'Live',standings:'Standings',break:'Break'}
const soundLabels={mute:'Master mute',open:'Buzzers open',buzz:'Registered buzz',correct:'Correct',wrong:'Incorrect',pass:'Pass',warning:'Last five seconds',timeout:'Time up',intro:'Round intro',winner:'Winner'}
$('options').onclick=()=>{
  $('organizer').value=state?.show?.label||''
  $('settingsError').textContent=''
  $('settings').showModal()
}
$('saveLabel').onclick=()=>send('brand',{label:$('organizer').value})
$('removeLogo').onclick=()=>send('logo',{media:null})
$('upload').onchange=event=>{
  const file=event.target.files[0]
  if(!file)return
  event.target.value=''
  if(file.size>1000000){$('settingsError').textContent='Choose an image under 1 MB.';return}
  const fileReader=new FileReader()
  fileReader.onload=()=>send('logo',{media:{mime:file.type,src:fileReader.result}})
  fileReader.readAsDataURL(file)
}
for(const [key,label] of Object.entries(soundLabels)){
  const input=element('input','')
  input.type='checkbox'
  input.id='mix-'+key
  input.onchange=async()=>{
    if(!await send('sound',{key,value:input.checked}))input.checked=!input.checked
  }
  const wrap=element('label',label)
  wrap.prepend(input)
  $('mixer').append(wrap)
}
let outlineRequest=0
function sendPreview(){
  if(!state?.publicView)return
  $('preview').firstChild?.contentWindow.postMessage({type:'projector',publicView:state.publicView,deadline:localDeadline},location.origin)
}
async function outline(g){
  const request=++outlineRequest
  const panel=$('outline')
  try{
    const res=await fetch('/rundown')
    if(!res.ok)throw Error()
    const list=await res.json()
    if(request!==outlineRequest)return
    panel.replaceChildren(...list.map((q,i)=>{
      const row=element('details','')
      const title=element('summary',(q.reserve?'R':String(i+1).padStart(2,'0'))+'   '+q.prompt)
      row.append(title,element('p',q.prompt))
      if(q.reserve)row.append(button('Replace current',()=>game('replace',{index:i})))
      return row
    }))
    highlight(state?.game)
  }catch{panel.textContent='Question list unavailable'}
}
function highlight(g){
  for(const [i,item] of [...$('outline').children].entries()){
    const active=g?.current===i
    if(active && !item.classList.contains('current'))$('outline').scrollTop=Math.max(0,item.offsetTop-90)
    item.classList.toggle('current',active)
  }
}
function operatorView(s,old){
  const g=s.game
  $('pending').textContent=s.requests.length?'('+s.requests.length+')':''
  $('rehearse').hidden=!!g
  for(const key in soundLabels)$('mix-'+key).checked=s.show?.sound?.[key]??key!=='mute'
  if(!g){
    $('preview').replaceChildren()
    if(reader)$('title').textContent='Waiting for the organizer'
    return
  }
  const seat=g.team && g.prompt?g.team:g.stage==='ready'?'Ready':g.stage
  $('turn').textContent=[g.paused?'Paused':seat,g.pass?'Pass '+g.pass:'',g.prompt && !g.board?'Q '+g.number+(g.total?' / '+g.total:''):''].filter(Boolean).join('   /   ')
  if(g.paused && g.team)$('turn').textContent=g.team
  $('nextCopy').replaceChildren(element('small','NEXT  /  PRIVATE'),element('p',g.upcoming || (g.board?'Selected on the board':'End of round')))
  if(reader){
    for(const control of $('question').querySelectorAll('button'))control.disabled=true
    return
  }
  if(!$('preview').firstChild){
    const frame=element('iframe','')
    frame.title='Silent public projector preview'
    frame.src='/screen?preview'
    frame.onload=sendPreview
    frame.tabIndex=-1
    $('preview').append(frame)
  }
  sendPreview()
  $('scene').textContent=g.scene
  $('scenes').replaceChildren(...Object.entries(scenes).map(([scene,label])=>
    button(label,()=>send('scene',{scene}),g.paused || scene===g.scene || !['ready','done','complete','final'].includes(g.stage))))
  $('buzzList').replaceChildren(...s.order.map(name=>element('li',name)))
  if(!s.order.length)$('buzzList').textContent='No buzzes yet'
  $('scores').replaceChildren(...g.scores.map(t=>{
    const b=button('',()=>{
      const delta=prompt('Adjust '+t.name+' by signed points','0')
      if(delta && Number(delta))game('adjust',{team:t.i,delta:Number(delta)})
    })
    b.append(element('span',t.name),element('strong',t.score))
    b.title='Adjust '+t.name
    if(g.prompt && t.name===g.team)b.className='active'
    return b
  }))
  if(!old?.game || old.game.index!==g.index || old.game.name!==g.name || g.current>= $('outline').children.length)outline(g)
  else highlight(g)
}
if(state)operatorView(state)
