const fs=require('node:fs'),path=require('node:path')
const {deflateSync,crc32}=require('node:zlib')
const {version,deb,msi}=require('./version')
const {pixel}=require('./icon')
const inventory=require('./payload')
const mkdir=dir=>fs.mkdirSync(dir,{recursive:true})
const write=(dir,file,value)=>{mkdir(dir);fs.writeFileSync(path.join(dir,file),value)}

// Render the same original artwork used by the Windows icon, with PNG alpha.
function png(size){
  const int=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
  function chunk(type,value){
    const bytes=Buffer.concat([Buffer.from(type),value])
    return Buffer.concat([int(value.length),bytes,int(crc32(bytes))])
  }
  const stride=1+4*size,data=Buffer.alloc(stride*size)
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const [b,g,r,a]=pixel(x,y,size)
    data.set([r,g,b,a],y*stride+1+4*x)
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([int(size),int(size),Buffer.from([8,6,0,0,0])])),
    chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))])
}
function stage(platform,dir) {
  if(platform==='mac'){
    const bundle=path.join(dir,'image','QuizPlatform.app','Contents')
    mkdir(path.join(bundle,'MacOS'))
    inventory(path.join(bundle,'Resources','App'))
    for(const n of [16,32,128,256,512])for(const scale of [1,2]){
      write(path.join(dir,'Signal.iconset'),'icon_'+n+'x'+n+(scale===2?'@2x':'')+'.png',png(n*scale))
    }
    const info={CFBundleDisplayName:'QuizPlatform',CFBundleName:'QuizPlatform',CFBundleIdentifier:'com.peterkandel.quizplatform',
      CFBundleExecutable:'QuizPlatform',CFBundleIconFile:'Signal.icns',CFBundlePackageType:'APPL',CFBundleInfoDictionaryVersion:'6.0',
      CFBundleShortVersionString:version.split('-')[0],CFBundleVersion:msi,QuizVersion:version,
      LSMinimumSystemVersion:'13.5',NSLocalNetworkUsageDescription:'Allow team phones on this network to join and buzz during your quiz.'}
    write(bundle,'Info.plist','<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0"><dict>\n'+
      Object.entries(info).map(([k,v])=>'<key>'+k+'</key><string>'+v+'</string>').join('\n')+'\n</dict></plist>\n')
  }else if(platform==='linux'){
    const root=path.join(dir,'pkg'),lib=path.join(root,'usr/lib/quizplatform')
    inventory(path.join(lib,'App'))
    write(lib,'quizplatform.png',png(512))
    write(path.join(root,'usr/share/icons/hicolor/512x512/apps'),'quizplatform.png',png(512))
    write(path.join(root,'usr/share/applications'),'quizplatform.desktop',
      '[Desktop Entry]\nName=QuizPlatform\nType=Application\nExec=quizplatform\nIcon=quizplatform\nCategories=Education;\nTerminal=false\nStartupWMClass=QuizPlatform\nComment=Host a local quiz competition\n')
    write(path.join(root,'DEBIAN'),'control','Package: quizplatform\nArchitecture: amd64\nVersion: '+deb+
      '\nMaintainer: QuizPlatform <peterkandel@users.noreply.github.com>\nSection: education\nPriority: optional\nDepends: libc6 (>= 2.35), libstdc++6, libgtk-3-0 | libgtk-3-0t64\nDescription: Offline quiz competition host with phone buzzers and projector\n')
  }else throw Error('Expected mac or linux')
}
module.exports={stage,png}
if(require.main===module)stage(process.argv[2],process.argv[3])
