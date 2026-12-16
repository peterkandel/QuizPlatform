const {validate}=require('./format')
const {Invalid,requireRule}=require('./engine')
const {createHash}=require('node:crypto')

// JSON.parse handles syntax. Walk the token stream as well to reject repeated keys.
function parse(text) {
  text=text.replace(/^\uFEFF/,'')
  const value=JSON.parse(text)
  const stack=[]
  // Skip whole string values without a large regexp backtracking stack on videos.
  for(let i=0;i<text.length;i++){
    if(text[i]==='{')stack.push(new Set())
    if(text[i]==='}')stack.pop()
    if(text[i]!=='"')continue
    const start=i
    while(++i<text.length && text[i]!=='"')if(text[i]==='\\')i++
    let j=i+1
    while(j<text.length && /\s/.test(text[j]))j++
    if(text[j]!==':')continue
    const key=JSON.parse(text.slice(start,i+1))
    if (stack.at(-1).has(key)) throw new Invalid('Duplicate key '+key+' at character '+(start+1))
    stack.at(-1).add(key)
  }
  return value
}
function decode(media) {
  const bytes=Buffer.from(media.src.split(',')[1],'base64')
  const starts=magic=>bytes.subarray(0,magic.length).equals(Buffer.from(magic,'latin1'))
  const kind=bytes.toString('ascii',8,12)
  const matches={
    'image/png':starts('\x89PNG\r\n\x1a\n'),
    'image/jpeg':starts('\xff\xd8\xff'),
    'image/webp':starts('RIFF') && kind==='WEBP',
    'audio/mpeg':starts('ID3') || bytes[0]===255 && (bytes[1]&224)===224,
    'audio/ogg':starts('OggS'),
    'audio/wav':starts('RIFF') && kind==='WAVE',
    'video/mp4':bytes.toString('ascii',4,8)==='ftyp',
    'video/webm':starts('\x1a\x45\xdf\xa3')
  }
  requireRule(bytes.length<=47000000,'Media file exceeds 47 MB')
  requireRule(matches[media.mime] && bytes.length>12,'Invalid or mismatched '+media.mime+' file')
  return bytes
}
function library(db) {
  db.exec('CREATE TABLE IF NOT EXISTS packages(name TEXT PRIMARY KEY, body TEXT); CREATE TABLE IF NOT EXISTS media(id TEXT PRIMARY KEY, bytes BLOB)')
  function inspect(doc,offline=false,folder=false) {
    const errors=validate(doc,offline,folder)
    if (!errors.length) doc.rounds.forEach((r,i)=>r.questions.forEach((q,j)=>{
      if (q.media?.src.startsWith('data:')) {
        try {decode(q.media)} catch(e) {errors.push('rounds['+i+'].questions['+j+'].media — '+e.message)}
      }
    }))
    if (errors.length) throw new Invalid(errors.join('\n'))
  }
  function save(doc) {
    inspect(doc)
    db.prepare('INSERT OR REPLACE INTO packages VALUES (?,?)').run(doc.name,JSON.stringify(doc))
  }
  function read(name) {
    const row=db.prepare('SELECT body FROM packages WHERE name=?').get(name)
    requireRule(row,'Event not found')
    return JSON.parse(row.body)
  }
  function prepare(name) {
    const quiz=read(name)
    inspect(quiz,true)
    for (const r of quiz.rounds) for (const q of r.questions) if (q.media) {
      const bytes=decode(q.media)
      const id=createHash('sha256').update(bytes).digest('hex')
      db.prepare('INSERT OR IGNORE INTO media VALUES (?,?)').run(id,bytes)
      q.media={mime:q.media.mime,id}
    }
    return quiz
  }
  function serve(media,req,res) {
    const row=db.prepare('SELECT length(bytes) AS size FROM media WHERE id=?').get(media.id)
    if(!row){res.writeHead(404);return res.end('Media missing from event database')}
    const size=row.size
    const range=req.headers.range
    let first=0,last=size-1
    if (range) {
      const m=/^bytes=(\d*)-(\d*)$/.exec(range)
      if (m) {
        first=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]))
        if (m[1] && m[2]) last=Math.min(last,Number(m[2]))
      }
      if (!m || first>last) {
        res.writeHead(416,{'Content-Range':'bytes */'+size})
        return res.end()
      }
      res.setHeader('Content-Range','bytes '+first+'-'+last+'/'+size)
    }
    res.writeHead(range?206:200,{'Content-Type':media.mime,'Accept-Ranges':'bytes','Content-Length':last-first+1})
    const block=db.prepare('SELECT substr(bytes,?,?) AS data FROM media WHERE id=?')
    function pump(){
      while(first<=last && !res.destroyed){
        const length=Math.min(512*1024,last-first+1)
        const chunk=block.get(first+1,length,media.id).data
        first+=length
        if(!res.write(chunk))return res.once('drain',pump)
      }
      res.end()
    }
    pump()
  }
  function logo(media){
    requireRule(['image/png','image/jpeg','image/webp'].includes(media?.mime) && typeof media.src==='string' && media.src.startsWith('data:'+media.mime+';base64,'),'Choose a PNG, JPEG or WebP image')
    const bytes=decode(media)
    const id=createHash('sha256').update(bytes).digest('hex')
    db.prepare('INSERT OR IGNORE INTO media VALUES (?,?)').run(id,bytes)
    return {id,mime:media.mime}
  }
  return {inspect,read,save,prepare,serve,logo,list:()=>db.prepare('SELECT name FROM packages ORDER BY name').all().map(x=>x.name)}
}
module.exports={library,parse}
