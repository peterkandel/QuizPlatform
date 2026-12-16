// Build only from an explicit inventory. Never archive a working Data directory.
const fs=require('node:fs')
const path=require('node:path')
const {execFileSync}=require('node:child_process')
const {createHash}=require('node:crypto')
const assert=require('node:assert/strict')
const base=path.dirname(__dirname)
const dist=path.join(base,'dist')
const run=(command,args,cwd)=>execFileSync(command,args,{windowsHide:true,cwd,encoding:'utf8'})
const sha=file=>createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const runtime='b3094d0b49f9ad602262a9921551737bb97637c05dd357a06ae98188d7290aa3'
assert.equal(process.platform,'win32')
assert.equal(process.arch,'x64')
assert.equal(process.version,'v24.16.0','Review the runtime, checksum and license together before changing versions.')
assert.equal(sha(process.execPath),runtime,'Unexpected Node executable')
fs.mkdirSync(dist,{recursive:true})
const staging=fs.mkdtempSync(path.join(dist,'build-'))
const bundle=path.join(staging,'QuizPlatform')
const app=path.join(bundle,'App')
require('./payload')(app)
fs.copyFileSync(process.execPath,path.join(app,'node.exe'))
fs.copyFileSync(path.join(__dirname,'START HERE.txt'),path.join(bundle,'START HERE.txt'))
const compiler=path.join(process.env.SystemRoot,'Microsoft.NET','Framework64','v4.0.30319','csc.exe')
const {version,numeric,tag}=require('./version')
const icon=path.join(staging,'Signal.ico')
require('./icon')(icon)
const meta=path.join(staging,'Version.cs')
fs.writeFileSync(meta,[
  'using System.Reflection;',
  '[assembly:AssemblyCompany("QuizPlatform")]',
  '[assembly:AssemblyProduct("QuizPlatform")]',
  '[assembly:AssemblyVersion("'+numeric+'")]',
  '[assembly:AssemblyFileVersion("'+numeric+'")]',
  '[assembly:AssemblyInformationalVersion("'+version+'")]'
].join('\n'))
function compile(output,sources,options=[]){
  try{
    run(compiler,['/nologo','/codepage:65001','/target:winexe','/optimize+','/platform:x64','/win32icon:'+icon,
      ...['System.Windows.Forms','System.Drawing','System.IO.Compression','System.IO.Compression.FileSystem','Microsoft.CSharp'].map(lib=>'/r:'+lib+'.dll'),
      '/out:'+output,meta,...options,...sources.map(name=>path.join(__dirname,name+'.cs'))],staging)
  }catch(e){console.error(e.stdout);throw e}
}
compile(path.join(bundle,'QuizPlatform.exe'),['Launcher'])
const tar=path.join(process.env.SystemRoot,'System32','tar.exe')
function archive(filename,cwd,items){
  const zip=path.join(staging,filename)
  run(tar,['-a','-cf',zip,...items],cwd)
  const entries=run(tar,['-tf',zip],cwd).trim().split(/\r?\n/)
  assert.ok(!entries.some(p=>/\/data\/|\.sqlite|\.git\/|\.test\.js|\.log$/i.test(p)))
  return zip
}
const portable=archive('QuizPlatform-Windows-Portable.zip',staging,['QuizPlatform'])
const setup=path.join(staging,'QuizPlatform-Windows-Setup.exe')
compile(path.join(staging,'Uninstall.exe'),['Install'],['/define:REMOVE'])
compile(setup,['Install','Wizard'],['/resource:QuizPlatform-Windows-Portable.zip,Payload','/resource:Uninstall.exe,Removal'])
const samples=archive('Sample-Quizzes.zip',base,['examples/demonstration.json','examples/all-rounds.json','examples/minimal.json','IMPORT_GUIDE.md'])
const templates=path.join(staging,'templates')
fs.mkdirSync(templates)
for(const [file,source] of [['Single-round','minimal'],['Seven-round','all-rounds']]){
  const data=require('../examples/'+source+'.json')
  data.name=file+' template'
  for(const r of data.rounds)for(const [i,q] of r.questions.entries()){
    q.prompt='Replace with '+r.type+' question '+(i+1)
    q.answer='Replace with accepted answer'
    delete q.alternatives
    delete q.explanation
  }
  fs.writeFileSync(path.join(templates,file+'.json'),JSON.stringify(data,null,2))
}
fs.copyFileSync(path.join(base,'IMPORT_GUIDE.md'),path.join(templates,'IMPORT_GUIDE.md'))
const forms=archive('Import-Templates.zip',templates,fs.readdirSync(templates))
const msi=require('./msi')(staging,compiler)
const assets=[setup,msi,portable,samples,forms]
const out=path.join(dist,'windows')
fs.mkdirSync(out,{recursive:true})
for(const file of assets)fs.copyFileSync(file,path.join(out,path.basename(file)))
fs.writeFileSync(path.join(out,'SHA256SUMS.txt'),assets.map(file=>sha(file)+'  '+path.basename(file)+'\n').join(''))
console.log(tag,out)
if(path.dirname(staging)===dist && path.basename(staging).startsWith('build-'))fs.rmSync(staging,{recursive:true})
