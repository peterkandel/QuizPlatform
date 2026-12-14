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
const license=fs.readFileSync(path.join(__dirname,'Node-LICENSE.txt'),'utf8').replaceAll('\r\n','\n')
assert.equal(createHash('sha1').update('blob '+Buffer.byteLength(license)+'\0'+license).digest('hex'),'403ea3c5717087b20e9cddaa2b4881256b6b4858','Unexpected Node license')
const files=['app.js','engine.js','event.js','format.js','library.js','live.js','presentation.js','server.js','session.js','signal.js','sounds.js','stage.js','startup.js','studio.js','index.html','phone.html','screen.html','studio.html','signal.css','style.css','examples/minimal.json','examples/all-rounds.json','examples/demonstration.json','vendor/LICENSE',
  ...['LICENSE-MIT','index.js','QR8bitByte.js','QRBitBuffer.js','QRErrorCorrectLevel.js','QRMaskPattern.js','QRMath.js','QRMode.js','QRPolynomial.js','QRRSBlock.js','QRUtil.js'].map(name=>'vendor/QRCode/'+name)]
const docs=['README.md','AGENTS.md','PROGRESS.md','IMPORT_GUIDE.md','HOST_MANUAL.md','VENUE_SETUP.md','TROUBLESHOOTING.md','TESTING_CHECKLIST.md','CHANGELOG.md','THIRD_PARTY_NOTICES.md']
fs.mkdirSync(dist,{recursive:true})
const staging=fs.mkdtempSync(path.join(dist,'build-'))
const bundle=path.join(staging,'QuizPlatform')
const app=path.join(bundle,'App')
fs.mkdirSync(app,{recursive:true})
for(const file of files){
  const dest=path.join(app,file)
  fs.mkdirSync(path.dirname(dest),{recursive:true})
  fs.copyFileSync(path.join(base,file),dest)
}
for(const doc of docs)fs.copyFileSync(path.join(base,doc),path.join(app,doc))
fs.copyFileSync(process.execPath,path.join(app,'node.exe'))
fs.writeFileSync(path.join(app,'Node-LICENSE.txt'),license)
fs.copyFileSync(path.join(__dirname,'START HERE.txt'),path.join(bundle,'START HERE.txt'))
const compiler=path.join(process.env.SystemRoot,'Microsoft.NET','Framework64','v4.0.30319','csc.exe')
try {
  run(compiler,['/nologo','/target:winexe','/optimize+','/platform:x64','/r:System.Windows.Forms.dll','/r:System.Drawing.dll','/out:'+path.join(bundle,'QuizPlatform.exe'),path.join(__dirname,'Launcher.cs')],staging)
}catch(e){console.error(e.stdout);throw e}
const name='QuizPlatform-Windows-x64.zip'
const zip=path.join(staging,name)
const tar=path.join(process.env.SystemRoot,'System32','tar.exe')
run(tar,['-a','-cf',zip,'QuizPlatform'],staging)
const entries=run(tar,['-tf',zip],staging).trim().split(/\r?\n/)
assert.ok(entries.includes('QuizPlatform/QuizPlatform.exe'))
assert.ok(!entries.some(p=>/\/data\/|\.sqlite|\.git\/|\.test\.js|\.log$/i.test(p)))
// Refresh program files without touching user data in the existing portable folder.
fs.cpSync(bundle,path.join(dist,'QuizPlatform'),{recursive:true})
fs.copyFileSync(zip,path.join(dist,name))
fs.writeFileSync(path.join(dist,name+'.sha256'),sha(zip)+'  '+name+'\n')
console.log('Packaged '+entries.length+' entries. SHA-256 '+sha(zip))
fs.rmSync(staging,{recursive:true,force:true})
