// Shared by the organizer and the server. Version 1 defaults are part of the file format.
const Format = (() => {
  const types = ['direct','pass','rapid','buzzer','media','category','tie']
  const defaults = {
    start:1, points:10, penalty:0, seconds:20, passPoints:5, passSeconds:10, passes:31,
    count:8, duration:60, revisit:true, reopen:'manual', mode:'direct', replay:true
  }
  const fields = {
    direct:['start','points','penalty','seconds'],
    pass:['start','points','penalty','seconds','passPoints','passSeconds','passes'],
    rapid:['start','points','penalty','count','duration','revisit'],
    buzzer:['points','penalty','seconds','reopen'],
    category:['start','penalty','seconds'],
    tie:['points','penalty','seconds','reopen']
  }
  function options(type,mode) {
    return type === 'media' ? ['mode','replay',...fields[mode || 'direct']] : fields[type]
  }
  const choices = {mode:['direct','pass','buzzer'],reopen:['manual','auto','never']}
  const mime = ['image/png','image/jpeg','image/webp','audio/mpeg','audio/wav','audio/ogg','video/mp4','video/webm']
  function filename(name){
    let base=Array.from(name.normalize().replace(/[<>:"/\\|?*\x00-\x1f]/g,'_')).slice(0,60).join('').trim().replace(/[. ]+$/,'')
    if(/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(base))base='_'+base
    return (base||'Quiz')+'.json'
  }
  function relative(src){
    return typeof src==='string' && src.startsWith('media/') && src.split('/').every(part=>part && !/[. ]$/.test(part) && !/[<>:"\\|?*%\x00-\x1f]/.test(part))
  }
  function validate(doc,offline=false,folder=false) {
    const errors = []
    const bad = (p,msg) => errors.push(p+' — '+msg)
    function object(x,p,keys) {
      if (!x || typeof x !== 'object' || Array.isArray(x)) {bad(p,'expected an object'); return false}
      for (const k of Object.keys(x)) if (!keys.includes(k)) bad(p+'.'+k,'unknown field')
      return true
    }
    function str(x,p,max=2000) {
      if (typeof x !== 'string' || !x.trim() || x.length>max) bad(p,'expected nonblank text, max '+max)
    }
    function int(x,p,min=0,max=10000) {
      if (!Number.isInteger(x) || x<min || x>max) bad(p,'expected integer '+min+' to '+max)
    }
    function list(x,p,min,max) {
      if (!Array.isArray(x) || x.length<min || x.length>max) {bad(p,'expected array of '+min+' to '+max+' items');return []}
      return x
    }
    if (!object(doc,'quiz',['version','name','teams','negative','rounds'])) return errors
    if (doc.version!==1) bad('version','expected 1')
    str(doc.name,'name',100)
    if (doc.negative!==undefined && typeof doc.negative!=='boolean') bad('negative','expected boolean')
    const teams = list(doc.teams,'teams',2,32)
    const names = new Set()
    teams.forEach((n,i)=>{
      const p='teams['+i+']'
      str(n,p,32)
      if (typeof n!=='string') return
      const key=n.trim().normalize().toLowerCase()
      if (names.has(key) || n!==n.trim() || /[\x00-\x1f]/.test(n)) bad(p,'duplicate name, control character or outer whitespace')
      names.add(key)
    })
    function settings(x,p,allowed) {
      if (x===undefined || !object(x,p,allowed)) return
      for (const [k,v] of Object.entries(x)) {
        if (!allowed.includes(k)) continue
        const key=p+'.'+k
        if (choices[k]) {if (!choices[k].includes(v)) bad(key,'choose '+choices[k].join(', '))}
        else if (typeof defaults[k]==='boolean') {if(typeof v!=='boolean') bad(key,'expected boolean')}
        else if (k==='start') int(v,key,1,teams.length)
        else if (k==='passes') int(v,key,0,31)
        else if (k==='count') int(v,key,1,100)
        else if (['seconds','duration','passSeconds'].includes(k)) int(v,key,1,3600)
        else int(v,key)
      }
    }
    list(doc.rounds,'rounds',1,100).forEach((r,i)=>{
      const p='rounds['+i+']'
      if (!object(r,p,['type','name','settings','questions'])) return
      if (!types.includes(r.type)) return bad(p+'.type','choose '+types.join(', '))
      str(r.name,p+'.name',100)
      const cfg={...defaults,...r.settings}
      const allowed=options(r.type,choices.mode.includes(cfg.mode)?cfg.mode:'direct')
      settings(r.settings,p+'.settings',allowed)
      if (r.type==='tie' && cfg.points===0) bad(p+'.settings.points','sudden death requires positive points')
      const tiles=new Set(), counts=teams.map(()=>0)
      const rapid=r.type==='rapid', board=r.type==='category'
      list(r.questions,p+'.questions',1,3200).forEach((q,j)=>{
        const a=p+'.questions['+j+']'
        if (!object(q,a,['prompt','answer','alternatives','explanation','difficulty','settings','media','reserve',
          ...(board?['category','value']:[]),...(['direct','pass','rapid'].includes(r.type)||r.type==='media'&&cfg.mode!=='buzzer'?['team']:[])])) return
        str(q.prompt,a+'.prompt')
        str(q.answer,a+'.answer')
        if (q.explanation!==undefined) str(q.explanation,a+'.explanation')
        if (q.alternatives!==undefined) list(q.alternatives,a+'.alternatives',0,50).forEach((v,n)=>str(v,a+'.alternatives['+n+']'))
        if (q.difficulty!==undefined) int(q.difficulty,a+'.difficulty',1,5)
        if (q.reserve!==undefined && typeof q.reserve!=='boolean') bad(a+'.reserve','expected boolean')
        if (q.team!==undefined || rapid) int(q.team,a+'.team',1,teams.length)
        if (rapid && !q.reserve && Number.isInteger(q.team) && q.team>=1 && q.team<=teams.length) counts[q.team-1]++
        if (board) {
          str(q.category,a+'.category',60)
          int(q.value,a+'.value',1)
          const tile=JSON.stringify([q.category,q.value])
          if (!q.reserve && tiles.has(tile)) bad(a,'duplicate category and value')
          if (!q.reserve) tiles.add(tile)
        }
        settings(q.settings,a+'.settings',allowed.filter(k=>!['mode','start','count','duration','revisit'].includes(k)))
        if (r.type==='tie' && q.settings?.points===0) bad(a+'.settings.points','sudden death requires positive points')
        if (r.type==='media' || q.media!==undefined) {
          if (!object(q.media,a+'.media',['mime','src'])) return
          const {mime:m,src}=q.media
          if (!mime.includes(m)) bad(a+'.media.mime','unsupported format')
          if (typeof src!=='string') bad(a+'.media.src','missing source')
          else if(folder && !offline && relative(src)){ /* Resolved only from a user-selected folder. */ }
          else if (/^https:\/\//.test(src)) {
            try {const u=new URL(src); if (u.username || u.password) throw Error()} catch {bad(a+'.media.src','invalid HTTPS URL')}
            if (offline) bad(a+'.media.src','prepare locally before launch')
          } else {
            const prefix='data:'+m+';base64,', b=src.slice(prefix.length)
            if (!src.startsWith(prefix) || !b.length || b.length%4 || !/^[a-zA-Z0-9+/]+={0,2}$/.test(b)) bad(a+'.media.src','expected matching base64 data URL or HTTPS URL')
          }
        }
      })
      if (Array.isArray(r.questions) && !r.questions.some(q=>q && !q.reserve)) bad(p+'.questions','include a playable question')
      if (rapid) counts.forEach((n,t)=>{if(n!==cfg.count) bad(p+'.questions','team '+(t+1)+' needs '+cfg.count+' active questions, found '+n)})
    })
    return errors
  }
  async function resolveMedia(doc,entries,encode){
    const errors=validate(doc,false,true)
    if(errors.length)throw Error(errors.join('\n'))
    const files=new Map()
    for(const [name,file] of entries){
      const key=name.normalize()
      if(files.has(key))throw Error('Duplicate file '+key)
      files.set(key,file)
    }
    let size=JSON.stringify(doc).length
    for(const round of doc.rounds)for(const q of round.questions){
      if(!relative(q.media?.src))continue
      const {src,mime}=q.media
      const file=files.get(src.normalize())
      if(!file)throw Error('Missing file '+src)
      size+=4*Math.ceil(file.size/3)+mime.length+13-src.length
      if(file.size>47000000 || size>64000000)throw Error('Media exceeds package limit at '+src)
      q.media.src=await encode(file,mime)
    }
  }
  return {validate,defaults,types,options,choices,mime,filename,relative,resolveMedia}
})()
if (typeof module !== 'undefined') module.exports=Format
