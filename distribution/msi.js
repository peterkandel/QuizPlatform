// Author a per-user MSI from the same allowlisted directory as EXE and ZIP.
const fs=require('node:fs'),path=require('node:path')
const {execFileSync}=require('node:child_process')
const {createHash}=require('node:crypto')
const {version,msi}=require('./version')
const id=name=>createHash('sha256').update('QuizPlatform/'+name).digest('hex').slice(0,24)
function guid(name){
  const h=createHash('sha256').update('QuizPlatform/'+name).digest('hex').toUpperCase()
  return '{'+[h.slice(0,8),h.slice(8,12),'5'+h.slice(13,16),'A'+h.slice(17,20),h.slice(20,32)].join('-')+'}'
}
module.exports=function build(dir,compiler){
  const run=(cmd,args)=>execFileSync(cmd,args,{cwd:dir,windowsHide:true,stdio:['ignore','ignore','inherit']})
  function table(name,spec,keys,rows){
    const fields=spec.split(' ').map(f=>f.split(':'))
    const lines=[fields.map(f=>f[0]),fields.map(f=>f[1]),[name,...keys.split(' ')],...rows]
    for(const row of rows)if(row.length!==fields.length)throw Error(name+' column count')
    fs.writeFileSync(path.join(dir,name+'.idt'),lines.map(r=>r.join('\t')).join('\r\n')+'\r\n','ascii')
  }
  const upgrade=guid('upgrade')
  table('Property','Property:s72 Value:l0','Property',Object.entries({
    ProductName:'QuizPlatform',ProductVersion:msi,ProductLanguage:'1033',Manufacturer:'QuizPlatform',
    ProductCode:guid('product/'+version),UpgradeCode:upgrade,ARPPRODUCTICON:'Signal.ico',
    ARPCOMMENTS:'QuizPlatform '+version,ARPURLINFOABOUT:'https://github.com/peterkandel/QuizPlatform',
    SecureCustomProperties:'OLDER;NEWER;EXEFOUND',INSTALLLEVEL:'1'
  }))
  fs.mkdirSync(path.join(dir,'Icon'))
  fs.copyFileSync(path.join(dir,'Signal.ico'),path.join(dir,'Icon','Signal.ico'))
  table('Icon','Name:s72 Data:v0','Name',[['Signal.ico','Signal.ico']])
  const directories=[['TARGETDIR','','SourceDir'],['LocalAppDataFolder','TARGETDIR','.'],['ProgramMenuFolder','TARGETDIR','.'],
    ['ProductRoot','LocalAppDataFolder','QUIZPLAT|QuizPlatform'],['INSTALLDIR','ProductRoot','Program']]
  const components=[],files=[],cab=['.OPTION EXPLICIT','.Set Cabinet=ON','.Set Compress=ON','.Set CompressionType=MSZIP',
    '.Set CabinetNameTemplate=quiz.cab','.Set DiskDirectoryTemplate=.','.Set MaxDiskSize=0','.Set MaxCabinetSize=0']
  const root=path.join(dir,'QuizPlatform')
  fs.writeFileSync(path.join(root,'managed.version'),version)
  function walk(rel,parent){
    for(const entry of fs.readdirSync(path.join(root,rel),{withFileTypes:true})){
      const name=entry.name,src=path.join(rel,name),suffix=id(src),alias='Q'+suffix.slice(0,7)
      if(entry.isDirectory()){
        directories.push(['D'+suffix,parent,alias+'|'+name])
        walk(src,'D'+suffix)
      }else{
        const file='F'+suffix,component='C'+suffix
        components.push([component,guid(src),parent,256,'',file])
        files.push([file,component,alias+'|'+name,fs.statSync(path.join(root,src)).size,'','',512,files.length+1])
        cab.push('"QuizPlatform\\'+src+'" '+file)
      }
    }
  }
  walk('','INSTALLDIR')
  table('Directory','Directory:s72 Directory_Parent:S72 DefaultDir:l255','Directory',directories)
  table('Component','Component:s72 ComponentId:S38 Directory_:s72 Attributes:i2 Condition:S255 KeyPath:S72','Component',components)
  table('File','File:s72 Component_:s72 FileName:l255 FileSize:i4 Version:S72 Language:S20 Attributes:I2 Sequence:i2','File',files)
  table('Feature','Feature:s38 Feature_Parent:S38 Title:L64 Description:L255 Display:I2 Level:i2 Directory_:S72 Attributes:i2','Feature',
    [['Main','','QuizPlatform','Offline competition host',1,1,'INSTALLDIR',0]])
  table('FeatureComponents','Feature_:s38 Component_:s72','Feature_ Component_',components.map(([c])=>['Main',c]))
  table('Media','DiskId:i2 LastSequence:i2 DiskPrompt:L64 Cabinet:S255 VolumeLabel:S32 Source:S72','DiskId',[[1,files.length,'','#quiz.cab','','']])
  const app=id('QuizPlatform.exe')
  table('Shortcut','Shortcut:s72 Directory_:s72 Name:l128 Component_:s72 Target:s72 Arguments:S255 Description:L255 Hotkey:I2 Icon_:S72 IconIndex:I2 ShowCmd:I2 WkDir:S72','Shortcut',
    [['Host','ProgramMenuFolder','QUIZPLAT|QuizPlatform','C'+app,'[#F'+app+']','','QuizPlatform','','Signal.ico',0,1,'INSTALLDIR']])
  table('Upgrade','UpgradeCode:s38 VersionMin:S20 VersionMax:S20 Language:S255 Attributes:i4 Remove:S255 ActionProperty:s72','UpgradeCode VersionMin VersionMax Language Attributes',
    [[upgrade,'0.0.0',msi,'',256,'','OLDER'],[upgrade,msi,'','',2,'','NEWER']])
  // AppSearch queries Signature even for raw registry values. FindExe must have no file constraint.
  table('Signature','Signature:s72 FileName:s255 MinVersion:S20 MaxVersion:S20 MinSize:I4 MaxSize:I4 MinDate:I4 MaxDate:I4 Languages:S255','Signature',[])
  table('RegLocator','Signature_:s72 Root:i2 Key:s255 Name:S255 Type:I2','Signature_',
    [['FindExe',1,'Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\QuizPlatform','InstallLocation',18]])
  table('AppSearch','Property:s72 Signature_:s72','Property Signature_',[['EXEFOUND','FindExe']])
  table('LaunchCondition','Condition:s255 Description:l255','Condition',[
    ['Installed OR NOT EXEFOUND','Remove the EXE installation first. Saved events will be kept.'],
    ['Installed OR NOT NEWER','A newer version of QuizPlatform is installed.'],
    ['Installed OR NOT ALLUSERS','Run this per-user package in the user account.']])
  const early={FindRelatedProducts:25,AppSearch:50,LaunchConditions:100,CostInitialize:800,FileCost:900,CostFinalize:1000}
  const sequence=(name,actions)=>table(name,'Action:s72 Condition:S255 Sequence:I2','Action',Object.entries(actions).map(([a,n])=>[a,'',n]))
  sequence('InstallUISequence',{...early,ExecuteAction:1300})
  const cost={CostInitialize:800,FileCost:900,CostFinalize:1000}
  sequence('AdminUISequence',{...cost,ExecuteAction:1300})
  sequence('AdminExecuteSequence',{...cost,InstallValidate:1400,InstallInitialize:1500,InstallAdminPackage:3900,InstallFiles:4000,InstallFinalize:6600})
  sequence('InstallExecuteSequence',{...early,InstallValidate:1400,InstallInitialize:1500,RemoveExistingProducts:1510,
    ProcessComponents:1600,UnpublishFeatures:1800,RemoveShortcuts:3200,RemoveFiles:3500,InstallFiles:4000,CreateShortcuts:4500,
    RegisterUser:6000,RegisterProduct:6100,PublishFeatures:6300,PublishProduct:6400,InstallFinalize:6600})
  fs.writeFileSync(path.join(dir,'cab.ddf'),cab.join('\r\n')+'\r\n')
  run(path.join(process.env.SystemRoot,'System32/makecab.exe'),['/V0','/F','cab.ddf'])
  run(compiler,['/nologo','/platform:x64','/out:MsiDatabase.exe',path.join(__dirname,'MsiDatabase.cs')])
  const target=path.join(dir,'QuizPlatform-Windows-Setup.msi')
  run(path.join(dir,'MsiDatabase.exe'),[target,version,String(files.length)])
  run(path.join(dir,'MsiDatabase.exe'),[target])
  fs.mkdirSync(path.join(dir,'extracted'))
  run(path.join(process.env.SystemRoot,'System32/expand.exe'),['check.cab','-F:*','extracted'])
  for(const line of cab.filter(l=>l.startsWith('"'))){
    const [,source,key]=line.match(/^"(.+)" (F\w+)$/)
    if(!fs.readFileSync(path.join(dir,source)).equals(fs.readFileSync(path.join(dir,'extracted',key))))
      throw Error('MSI content mismatch '+source)
  }
  console.log('Verified '+files.length+' embedded MSI files')
  return target
}
