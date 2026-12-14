const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const {initial,change,view} = require('./event')

function client(pathname) {
  const nodes = {}
  class Element {
    append() {}
    replaceChildren(...children) { this.children = children }
  }
  for (const [,id] of fs.readFileSync('index.html','utf8').matchAll(/id="([^"]+)"/g))
    nodes[id] = new Element()
  let stream
  const context = {
    location:{pathname}, window:{addEventListener(){}}, setInterval(){},
    document:{body:{}, getElementById:id=>nodes[id], createElement:()=>new Element(),addEventListener(){}},
    EventSource:class {constructor(){stream=this}}, Option:Element
  }
  vm.runInNewContext(fs.readFileSync('app.js','utf8'),context)
  return {nodes,render:data=>stream.onmessage({data:JSON.stringify(data)}),disconnect:()=>stream.onerror()}
}

test('client state transitions with simulated DOM and stream interruptions',()=>{
  const phone = client('/')
  const screen = client('/screen')
  const host = client('/host')
  const s = initial()
  const url = 'http://192.168.1.4:8787/'
  function render() {
    phone.render(view(s,'phone','device'))
    screen.render({...view(s,'screen'),url})
    host.render({...view(s,'host',null,new Set(['device'])),url,addresses:['192.168.1.4']})
  }
  render()
  assert.equal(screen.nodes.url.textContent,url)
  assert.equal(phone.nodes.join.hidden,false)
  change(s,{action:'join',name:'Ruby'},'device')
  render()
  assert.ok(phone.nodes.status.textContent.includes(s.requests[0].id.slice(0,6)))
  assert.equal(host.nodes.requests.children.length,1)
  change(s,{action:'approve',id:s.requests[0].id,target:null})
  render()
  assert.equal(phone.nodes.title.textContent,'Ruby')
  assert.equal(phone.nodes.buzz.disabled,true)
  change(s,{action:'open'})
  render()
  assert.equal(screen.nodes.instructions.hidden,true)
  assert.equal(phone.nodes.buzz.disabled,false)
  phone.disconnect()
  assert.equal(phone.nodes.buzz.disabled,true)
  render()
  assert.equal(phone.nodes.buzz.disabled,false)
  change(s,{action:'buzz',round:s.round},'device')
  render()
  assert.equal(phone.nodes.buzz.disabled,true)
  assert.equal(screen.nodes.order.children[0].textContent,'Ruby')
  assert.equal(host.nodes.queue.children[0].textContent,'Ruby')
})
