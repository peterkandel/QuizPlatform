const by=id=>document.getElementById(id)
const work=by('work')
const steps=['Event & seats','Rounds','Question bank','Review & launch']
const labels={start:'First seat',points:'Correct points',penalty:'Wrong deduction',seconds:'Answer seconds',passPoints:'Passed points',passSeconds:'Passed seconds',passes:'Maximum passes',count:'Questions per team',duration:'Set seconds',revisit:'Revisit skips',reopen:'Reopen buzzing',mode:'Answer rule',replay:'Allow replay'}
const fresh=()=>({version:1,name:'New quiz',teams:['Team A','Team B','Team C'],negative:false,rounds:[]})
let doc=fresh(), step=0, ri=0, qi=0, dirty=false, saved=[]
function el(tag,text='',...children) {
  const node=document.createElement(tag)
  node.textContent=text
  node.append(...children)
  return node
}
function report(msg) {by('notice').textContent=msg}
function run(fn) {
  return async e=>{
    try {report('');await fn(e)} catch(err){report(err.message);by('notice').scrollIntoView()}
  }
}
function btn(label,fn,disabled=false) {
  const b=el('button',label)
  b.disabled=disabled
  b.onclick=run(fn)
  return b
}
function row(...nodes) {
  const div=el('div','',...nodes)
  div.className='row'
  return div
}
function select(items,value,change) {
  const s=el('select')
  for (const [id,label] of items) s.add(new Option(label,id))
  s.value=value
  s.onchange=run(()=>change(s.value))
  return s
}
function choices(items,value,change) {return select(items.map(x=>[x,x]),value,change)}
function field(label,value,change,type='text') {
  const input=el(type==='area'?'textarea':'input')
  if(type!=='area') input.type=type
  if(type==='checkbox') input.checked=!!value
  else input.value=value??''
  input.oninput=()=>{dirty=true;change(type==='checkbox'?input.checked:type==='number'&&input.value!==''?Number(input.value):input.value)}
  return el('label',label+' ',input)
}
function file(accept,fn) {
  const input=el('input')
  input.type='file'
  input.accept=accept
  input.onchange=run(async()=>{const f=input.files[0];input.value='';if(f) await fn(f)})
  return input
}
async function request(url,body) {
  const response=await fetch(url,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:typeof body==='string'?body:JSON.stringify(body)})
  const text=await response.text()
  if(!response.ok) throw Error(text || 'Request failed')
  return text && JSON.parse(text)
}
function adopt(value) {doc=value;step=ri=qi=0;dirty=false;draw()}
function discard() {return !dirty || confirm('Discard unsaved changes?')}
async function load(name) {
  if(discard()) adopt(await request('/library?name='+encodeURIComponent(name)))
}
function summary(data) {
  const panel=el('section','',el('h2',data.name),el('p',data.teams.join(' → ')),el('p',data.negative?'Negative totals allowed':'Totals stop at zero'))
  data.rounds.forEach((r,i)=>{
    const d=el('details','',el('summary',(i+1)+'. '+r.name+' · '+r.type+' · '+r.questions.length+' questions'))
    d.append(el('p',JSON.stringify(r.settings||{})))
    for(const q of r.questions) {
      const {media,...fields}=q
      d.append(el('pre',JSON.stringify(fields,null,2)+(media?' · '+media.mime:'')))
    }
    panel.append(d)
  })
  return panel
}
function modal(...nodes) {
  by('preview').replaceChildren(...nodes)
  by('dialog').showModal()
}
by('dismiss').onclick=()=>by('dialog').close()
by('dialog').onclose=()=>by('preview').replaceChildren()
async function previewImport(text) {
  text=text.replace(/^\uFEFF/,'')
  await request('/validate',text)
  const value=JSON.parse(text)
  modal(el('h2','Import preview'),summary(value),btn('Use this package',()=>{
    if(discard()){by('dialog').close();adopt(value);dirty=true}
  }))
}
function folderImport(){
  const input=el('input')
  input.type='file'
  input.webkitdirectory=true
  input.onchange=run(async()=>{
    const files=Array.from(input.files)
    input.value=''
    const relative=f=>f.webkitRelativePath.split('/').slice(1).join('/').normalize()
    const source=files.filter(f=>/^[^/]+\.json$/i.test(relative(f)))
    if(source.length!==1 || source[0].size>64000000)throw Error('Select a folder with one quiz JSON at its top level (up to 64 MB).')
    const text=await source[0].text()
    await request('/validate?folder',text)
    const value=JSON.parse(text.replace(/^\uFEFF/,''))
    await Format.resolveMedia(value,files.map(f=>[relative(f),f]),async(f,mime)=>asData(f.slice(0,f.size,mime)))
    await previewImport(JSON.stringify(value))
  })
  return el('label','Import folder ',input)
}
async function library() {
  saved=await request('/library')
  const list=select([['','Saved events…'],...saved.map(n=>[n,n])],'',()=>{})
  by('library').replaceChildren(btn('New',()=>{if(discard())adopt(fresh())}),list,btn('Open',()=>list.value && load(list.value)),
    btn('Full demo',async()=>previewImport(JSON.stringify(await request('/examples/demonstration.json')))),
    btn('Try all seven rounds',async()=>previewImport(JSON.stringify(await request('/examples/all-rounds.json')))),
    el('label','Import JSON ',file('.json',async f=>previewImport(await f.text()))),folderImport())
}
async function save() {
  if(saved.includes(doc.name) && dirty && !confirm('Overwrite saved event “'+doc.name+'”?')) return false
  await request('/library',doc)
  dirty=false
  await library()
  report('Saved '+doc.name)
  return true
}
async function download() {
  await request('/validate',doc)
  const link=el('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify(doc,null,2)],{type:'application/json'}))
  link.download=Format.filename(doc.name)
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
function move(list,i,j) {
  list.splice(j,0,list.splice(i,1)[0])
}
function mutate(fn) {fn();dirty=true;draw()}
function controls(list,i,focus) {
  const shift=j=>mutate(()=>{move(list,i,j);focus(j)})
  return [btn('↑',()=>shift(i-1),!i),btn('↓',()=>shift(i+1),i===list.length-1),
    btn('Duplicate',()=>mutate(()=>{list.splice(i+1,0,structuredClone(list[i]));focus(i+1)})),
    btn('Delete',()=>{if(confirm('Delete this item?')) mutate(()=>{list.splice(i,1);focus(Math.max(0,i-1))})})]
}
function teams() {
  work.append(field('Event name',doc.name,v=>doc.name=v),field('Allow negative totals',doc.negative,v=>doc.negative=v,'checkbox'),
    el('h2','Clockwise seating'),el('p','Assignments use seat numbers. Reordering changes who occupies each seat.'))
  doc.teams.forEach((n,i)=>work.append(row(field('Seat '+(i+1),n,v=>doc.teams[i]=v),...controls(doc.teams,i,()=>{}))))
  work.append(btn('Add seat',()=>mutate(()=>doc.teams.push('Team '+(doc.teams.length+1))),doc.teams.length>=32))
}
function settings(r,q) {
  const target=q||r
  const config=target.settings??={}
  const group=el('div')
  group.className='settings'
  for (const k of Format.options(r.type,r.settings?.mode)) {
    if(q && ['count','duration','start','mode','revisit'].includes(k)) continue
    const base=r.settings?.[k]??Format.defaults[k]
    const set=v=>{
      dirty=true
      config[k]=v
      if(k==='mode'){
        const allowed=Format.options('media',v)
        for(const obj of [r,...r.questions]){
          for(const key of Object.keys(obj.settings||{})) if(!allowed.includes(key)) delete obj.settings[key]
          if(v==='buzzer') delete obj.team
        }
        draw()
      }
    }
    const value=config[k]??base
    const control=Format.choices[k]?el('label',labels[k]+' ',choices(Format.choices[k],value,set)):
      field(labels[k],value,set,typeof base==='boolean'?'checkbox':'number')
    if(q) {
      const enabled=k in config
      control.lastChild.disabled=!enabled
      group.append(el('div','',field('Override',enabled,v=>mutate(()=>{if(v)config[k]=base;else delete config[k]}),'checkbox'),control))
    } else group.append(control)
  }
  return group
}
function rounds() {
  const type=choices(Format.types,'direct',()=>{})
  work.append(row(type,btn('Add round',()=>mutate(()=>{
    ri=doc.rounds.length;qi=0
    doc.rounds.push({name:type.value+' '+(ri+1),type:type.value,questions:[]})
  }))))
  doc.rounds.forEach((r,i)=>{
    const panel=el('article','',row(el('strong',(i+1)+' · '+r.type),field('Title',r.name,v=>r.name=v),
      ...controls(doc.rounds,i,j=>{ri=j;qi=0}),btn('Questions ('+r.questions.length+')',()=>{ri=i;qi=0;go(2)})),settings(r))
    work.append(panel)
  })
}
function asData(blob) {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result)
    reader.onerror=()=>reject(reader.error)
    reader.readAsDataURL(blob)
  })
}
async function embed(q,blob) {
  if(!Format.mime.includes(blob.type)) throw Error('Unsupported media MIME type '+blob.type)
  if(blob.size>47000000) throw Error('Media exceeds package limit')
  q.media={mime:blob.type,src:await asData(blob)}
  dirty=true
}
async function prepare(q) {
  const url=new URL(q.media.src)
  if(url.protocol!=='https:') throw Error('Use a direct HTTPS media link')
  const res=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(30000)})
  if(!res.ok) throw Error('Media returned HTTP '+res.status)
  await embed(q,await res.blob())
}
function mediaElement(m) {
  const node=el(m.mime.startsWith('image/')?'img':m.mime.split('/')[0])
  node.controls=true
  node.src=m.src
  return node
}
function editMedia(q) {
  const box=el('article','',el('h3','Media'),file(Format.mime.join(','),async f=>{await embed(q,f);draw()}))
  const link=field('Direct HTTPS URL',q.media?.src.startsWith('https:')?q.media.src:'',()=>{} )
  const mime=choices(Format.mime,q.media?.mime||'image/png',()=>{})
  box.append(row(link,mime,btn('Attach URL',()=>mutate(()=>q.media={src:link.lastChild.value,mime:mime.value}))))
  if(q.media) {
    if(q.media.src.startsWith('data:')) box.append(mediaElement(q.media))
    else box.append(el('p',q.media.src),btn('Prepare permitted copy',async()=>{await prepare(q);draw()}))
    box.append(btn('Remove media',()=>mutate(()=>delete q.media)))
  }
  return box
}
function bank() {
  const r=doc.rounds[ri]
  if(!r) return work.append(btn('Create rounds first',()=>go(1)))
  const picker=select(doc.rounds.map((v,i)=>[i,(i+1)+'. '+v.name]),ri,v=>{ri=+v;qi=0;draw()})
  const list=el('div')
  let filter='',kind='All'
  function show() {
    list.replaceChildren()
    doc.rounds.forEach((round,i)=>round.questions.forEach((q,j)=>{
      if((!filter && kind==='All' && i!==ri) || (kind!=='All' && round.type!==kind)) return
      if(![q.prompt,q.answer,q.category,q.explanation,...q.alternatives||[]].join(' ').toLowerCase().includes(filter)) return
      list.append(btn((filter?round.name+' · ':'')+(j+1)+' '+(q.reserve?'[R] ':'')+(q.prompt||'Untitled').slice(0,60),()=>{ri=i;qi=j;draw()},i===ri && j===qi))
    }))
  }
  const search=field('Search all rounds','',v=>{filter=v.toLowerCase();show()})
  search.lastChild.oninput=()=>{filter=search.lastChild.value.toLowerCase();show()}
  work.append(row(picker,btn('Add question',()=>mutate(()=>{
    qi=r.questions.length
    r.questions.push({prompt:'',answer:'',...(r.type==='rapid'?{team:1}:{}),...(r.type==='category'?{category:'',value:10}:{})})
  })),search,choices(['All',...Format.types],kind,v=>{kind=v;show()})),list)
  show()
  const q=r.questions[qi]
  if(!q) return
  const target=select(doc.rounds.map((x,i)=>[i,x.name]),ri,()=>{})
  work.append(row(el('b','Question '+(qi+1)),...controls(r.questions,qi,i=>qi=i),target,btn('Move to round',()=>mutate(()=>{
    r.questions.splice(qi,1);ri=+target.value;qi=doc.rounds[ri].questions.push(q)-1
    const dest=doc.rounds[ri]
    if(dest.type!=='category'){delete q.category;delete q.value}
    if(!['rapid','pass','direct','media'].includes(dest.type) || dest.settings?.mode==='buzzer') delete q.team
    delete q.settings
  }))))
  const box=el('article')
  for(const [key,label] of [['prompt','Public prompt'],['answer','Private answer'],['explanation','Explanation on reveal']])
    box.append(field(label,q[key],v=>{if(v || key!=='explanation')q[key]=v;else delete q[key]},'area'))
  box.append(field('Alternatives · one per line',q.alternatives?.join('\n'),v=>q.alternatives=v.split('\n').filter(Boolean),'area'))
  const meta=row(field('Reserve',q.reserve,v=>q.reserve=v,'checkbox'),field('Difficulty 1–5',q.difficulty,v=>{if(v==='')delete q.difficulty;else q.difficulty=v},'number'))
  if(['direct','pass','rapid'].includes(r.type)||r.type==='media' && r.settings?.mode!=='buzzer')
    meta.append(el('label','Seat ',select([['','Rotation'],...doc.teams.map((t,i)=>[i+1,t])],q.team||'',v=>{dirty=true;if(v)q.team=+v;else delete q.team})))
  if(r.type==='category') meta.append(field('Category',q.category,v=>q.category=v),field('Points',q.value,v=>q.value=v,'number'))
  box.append(meta,settings(r,q),editMedia(q),btn('Public preview',()=>{
    const panel=el('section','',el('h2',r.name),el('h1',q.prompt))
    panel.className='screen'
    if(q.media?.src.startsWith('data:')) panel.append(mediaElement(q.media))
    modal(panel)
  }))
  work.append(box)
}
async function checkMedia() {
  await request('/validate',doc)
  for(const [i,r] of doc.rounds.entries()) for(const [j,q] of r.questions.entries()) {
    if(!q.media) continue
    const path='Round '+(i+1)+', question '+(j+1)
    if(!q.media.src.startsWith('data:')) throw Error(path+' needs a local copy')
    await new Promise((resolve,reject)=>{
      const node=mediaElement(q.media)
      const fail=()=>reject(Error(path+' cannot be decoded in this browser'))
      const timer=setTimeout(fail,12000)
      node.onload=node.onloadedmetadata=()=>{clearTimeout(timer);resolve()}
      node.onerror=()=>{clearTimeout(timer);fail()}
      node.preload='metadata'
    })
  }
}
function review() {
  const errors=Format.validate(doc,true)
  work.append(el('h2',errors.length?'Fix before launch':'Structure valid'),el('pre',errors.join('\n')))
  for(const r of doc.rounds.filter(x=>x.type==='rapid')) {
    const counts=doc.teams.map((name,i)=>{
      const set=r.questions.filter(q=>!q.reserve && q.team===i+1)
      return name+' · '+set.length+' questions · difficulty '+set.map(q=>q.difficulty||'?').join(', ')
    })
    work.append(el('p',r.name+' — '+counts.join(' / ')))
  }
  work.append(row(btn('Prepare permitted URLs',async()=>{
    if(!confirm('Download only media you have permission to copy. Continue?'))return
    for(const r of doc.rounds) for(const q of r.questions) if(q.media?.src.startsWith('https:')) await prepare(q)
    draw()
  }),btn('Check offline readiness',async()=>{await checkMedia();report('Media readable. Ready offline.')}),btn('Save & launch',async()=>{
    if(!confirm('Use these seats and reset check-in requests? Matching team names keep their phones.'))return
    await checkMedia()
    if(await save()){await request('/admin',{action:'launch',name:doc.name});location.href='/host'}
  },!!errors.length)),summary(doc))
}
function go(i){step=i;draw()}
function draw() {
  by('steps').replaceChildren(...steps.map((label,i)=>btn((i+1)+' · '+label,()=>go(i),step===i)))
  work.replaceChildren()
  ;[teams,rounds,bank,review][step]()
  by('footer').replaceChildren(btn('Back',()=>go(step-1),!step),btn('Save event',save),btn('Export JSON',download),btn('Continue',()=>go(step+1),step===3))
}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}})
draw()
run(library)()
