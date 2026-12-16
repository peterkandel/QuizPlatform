// Build only from an explicit inventory. Never archive a working Data directory.
const fs=require('node:fs')
const path=require('node:path')
const {createHash}=require('node:crypto')
const assert=require('node:assert/strict')
const base=path.dirname(__dirname)
const license=fs.readFileSync(path.join(__dirname,'Node-LICENSE.txt'),'utf8').replaceAll('\r\n','\n')
assert.equal(createHash('sha1').update('blob '+Buffer.byteLength(license)+'\0'+license).digest('hex'),'403ea3c5717087b20e9cddaa2b4881256b6b4858','Unexpected Node license')
const files=['app.js','engine.js','event.js','format.js','library.js','live.js','presentation.js','server.js','session.js','signal.js','sounds.js','stage.js','startup.js','studio.js','index.html','phone.html','screen.html','studio.html','signal.css','style.css','examples/minimal.json','examples/all-rounds.json','examples/demonstration.json','vendor/LICENSE',
  ...['LICENSE-MIT','index.js','QR8bitByte.js','QRBitBuffer.js','QRErrorCorrectLevel.js','QRMaskPattern.js','QRMath.js','QRMode.js','QRPolynomial.js','QRRSBlock.js','QRUtil.js'].map(name=>'vendor/QRCode/'+name)]
const docs=['INSTALLATION.md','IMPORT_GUIDE.md','HOST_MANUAL.md','VENUE_SETUP.md','TROUBLESHOOTING.md','TESTING_CHECKLIST.md','CHANGELOG.md','THIRD_PARTY_NOTICES.md']
module.exports=function payload(app){
  fs.mkdirSync(app,{recursive:true})
  for(const file of files){
    const dest=path.join(app,file)
    fs.mkdirSync(path.dirname(dest),{recursive:true})
    fs.copyFileSync(path.join(base,file),dest)
  }
  for(const doc of docs)fs.copyFileSync(path.join(base,doc),path.join(app,doc))
  fs.writeFileSync(path.join(app,'Node-LICENSE.txt'),license)
}
