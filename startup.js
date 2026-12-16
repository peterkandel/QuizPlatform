const fs=require('node:fs')
const path=require('node:path')
const readline=require('node:readline')
const {DatabaseSync}=require('node:sqlite')

function desktopData(platform=process.platform,home=require('node:os').homedir(),xdg=process.env.XDG_DATA_HOME){
  if(platform==='darwin')return path.join(home,'Library','Application Support','QuizPlatform')
  if(platform==='linux')return path.join(xdg && path.isAbsolute(xdg)?xdg:path.join(home,'.local','share'),'quizplatform')
  throw Error('Unsupported desktop platform')
}
function run(createServer,portable=false,installed=false,desktop=false){
  const dir=desktop?desktopData():path.resolve(__dirname,installed?'../../Data':portable?'../Data':'data')
  const file=path.join(dir,'event.sqlite')
  let server,stopped=false
  function stop(){
    if(stopped)return
    stopped=true
    try{server.shutdown()}catch{console.log('ERROR Could not save the final pause. Check disk space.');process.exitCode=1}
    if(portable)process.stdin.destroy()
  }
  function backup(){
    const folder=path.join(dir,'Backups')
    try{
      fs.mkdirSync(folder,{recursive:true})
      const name='Quiz-'+new Date().toISOString().replace(/[:.]/g,'-')+'.sqlite'
      const destination=path.join(folder,name)
      server.backup(destination)
      const copy=new DatabaseSync(destination,{readOnly:true})
      try{
        if(copy.prepare('PRAGMA quick_check').get().quick_check!=='ok')throw Error('Backup check failed')
      }finally{copy.close()}
      console.log('BACKUP '+name)
    }catch(e){
      console.log('NOTICE '+(e.message.startsWith('Pause')?e.message:'Backup failed. Check free space and write access to Data.'))
    }
  }
  try{
    fs.mkdirSync(dir,{recursive:true,mode:0o700})
    server=createServer(file)
  }catch(e){
    console.log('ERROR Cannot open the application or Data folder. Extract the complete ZIP into a writable local folder. If the database is damaged, preserve it and restore a backup.')
    if(!portable)console.error(e)
    process.exitCode=1
    return
  }
  server.on('error',e=>{
    console.log('ERROR '+(e.code==='EADDRINUSE'?'Port 8787 is in use. Close the other quiz server before starting this copy.':'Cannot listen on port 8787. Check Windows network permissions.'))
    process.exitCode=1
    if(portable)process.stdin.destroy()
  })
  server.listen(8787,'0.0.0.0',()=>{
    process.once('SIGINT',stop)
    process.once('SIGTERM',stop)
    if(portable){
      const commands=readline.createInterface({input:process.stdin,terminal:false})
      commands.on('line',line=>{
        if(line==='STOP')stop()
        if(line==='BACKUP' && !stopped)backup()
      })
      commands.on('close',stop)
      process.stdin.on('error',stop)
      process.stdout.on('error',stop)
    }
    console.log('READY http://127.0.0.1:8787/host')
  })
}
module.exports={run,desktopData}
