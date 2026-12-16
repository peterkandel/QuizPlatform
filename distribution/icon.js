// Original Signal twin-stripe mark. Encode a multi-resolution Windows ICO.
const fs=require('node:fs')
module.exports=function icon(file){
  const sizes=[16,24,32,48,64,128,256]
  const header=Buffer.alloc(6+16*sizes.length)
  header.writeUInt16LE(1,2)
  header.writeUInt16LE(sizes.length,4)
  let offset=header.length
  const frames=sizes.map((size,i)=>{
    const pos=6+i*16
    const pixels=size*size*4
    const frame=Buffer.alloc(40+pixels+Math.ceil(size/32)*4*size)
    frame.writeUInt32LE(40)
    frame.writeUInt32LE(size,4)
    frame.writeUInt32LE(size*2,8)
    frame.writeUInt16LE(1,12)
    frame.writeUInt16LE(32,14)
    frame.writeUInt32LE(pixels,20)
    header[pos]=header[pos+1]=size%256
    header.writeUInt16LE(1,pos+4)
    header.writeUInt16LE(32,pos+6)
    header.writeUInt32LE(frame.length,pos+8)
    header.writeUInt32LE(offset,pos+12)
    offset+=frame.length
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const color=pixel(x,y,size)
      const p=40+4*((size-1-y)*size+x)
      if(!color[3]){
        frame[40+pixels+(size-1-y)*Math.ceil(size/32)*4+(x>>3)]|=128>>(x%8)
        continue
      }
      frame.set(color,p)
    }
    return frame
  })
  fs.writeFileSync(file,Buffer.concat([header,...frames]))
}

function pixel(x,y,size){
  const u=(x+.5)/size,v=(y+.5)/size
  if(Math.hypot(Math.max(0,Math.abs(u-.5)-.29),Math.max(0,Math.abs(v-.5)-.29))>.2)return [0,0,0,0]
  const a=u+(v-.5)*.31
  const stripe=v>.21 && v<.79
  return stripe&&a>.30&&a<.46?[67,202,255,255]:stripe&&a>.53&&a<.69?[255,247,238,255]:[54,29,11,255]
}
module.exports.pixel=pixel
