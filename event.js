const {randomUUID} = require('node:crypto')

const engine = require('./engine')
const presentation=require('./presentation')
const {Invalid} = engine
function check(condition, message = 'Action unavailable. Check the current state.') {
  if (!condition) throw new Invalid(message)
}

function initial() {
  return {phase:'join', limit:5, teams:[], requests:[], order:[], round:null}
}

function nameOf(value) {
  const name = typeof value === 'string' && value.trim().normalize()
  check(name && name.length <= 32 && !/[\x00-\x1f]/.test(name), 'Enter a name of 1–32 characters.')
  return name
}

function change(s, input, device, addresses) {
  const {action, id} = input
  if (['sound','brand','scene'].includes(action)) return presentation.configure(s,input)
  if (s.game) {
    if (action==='game') {
      check(input.op!=='timeout')
      return engine.command(s,input)
    }
    if (action==='exit') {
      delete s.game
      s.phase='join'
      s.order=[]
      return
    }
    check(['approve','reject','join','cancel','buzz','address','release'].includes(action),'Use quiz controls during an event.')
  }
  const mine = s.teams.find(t => t.device === device)
  const pending = s.requests.find(r => r.device === device)
  const team = s.teams.find(t => t.id === id)
  const same = name => s.teams.find(t => t.name.toLowerCase() === name.toLowerCase())
  function add(name, device = null) {
    check(s.teams.length < s.limit && !same(name), 'Check capacity and duplicate names.')
    s.teams.push({id:randomUUID(), name, device})
  }
  switch (action) {
    case 'join':
      check(device && !mine && !pending && s.requests.length < 50 && s.phase !== 'open')
      s.requests.push({id:randomUUID(), device, name:nameOf(input.name)})
      break
    case 'cancel':
      check(pending)
      s.requests.splice(s.requests.indexOf(pending),1)
      break
    case 'buzz':
      check(mine && s.phase === 'open' && input.round === s.round && !s.order.includes(mine.id), 'Buzz unavailable')
      if (s.game) engine.buzz(s,mine,Date.now())
      else s.order.push(mine.id)
      break
    case 'open':
      check(s.phase !== 'open')
      s.phase = 'open'
      s.round = randomUUID()
      s.order = []
      break
    case 'close':
      s.phase = 'closed'
      break
    case 'reset':
    case 'lobby':
      s.phase = action === 'reset' ? 'closed' : 'join'
      s.order = []
      break
    case 'address':
      check(addresses.includes(input.address))
      s.address = input.address
      break
    case 'limit':
      check(Number.isInteger(input.limit) && input.limit >= Math.max(1,s.teams.length) && input.limit <= 32, 'Choose 1–32, at least the current roster size.')
      s.limit = input.limit
      break
    case 'approve':
    case 'reject': {
      const request = s.requests.find(r => r.id === id)
      check(request)
      if (action === 'approve') {
        const existing = same(request.name)
        check(s.phase !== 'open' && (existing?.id ?? null) === input.target, 'Close buzzing and verify the team.')
        if (existing) existing.device = request.device
        else add(request.name, request.device)
      }
      s.requests.splice(s.requests.indexOf(request),1)
      break
    }
    case 'add':
      add(nameOf(input.name))
      break
    case 'rename': {
      const name = nameOf(input.name)
      check(team && (!same(name) || same(name) === team), 'Choose a unique team name.')
      team.name = name
      break
    }
    case 'release':
      check(team)
      team.device = null
      break
    case 'remove':
      check(team && s.phase !== 'open', 'Close buzzing first.')
      s.teams.splice(s.teams.indexOf(team),1)
      s.order = s.order.filter(key => key !== id)
      break
    case 'move': {
      check(team && [-1,1].includes(input.step))
      const i = s.teams.indexOf(team)
      const j = i + input.step
      check(s.teams[j])
      ;[s.teams[i],s.teams[j]] = [s.teams[j],s.teams[i]]
      break
    }
    default: throw new Invalid('Unknown action')
  }
}

function view(s, role, device, online) {
  const {phase, order, teams} = s
  if (role === 'phone') {
    const team = teams.find(t => t.device === device)
    const request = s.requests.find(r => r.device === device)
    const canBuzz=!s.game || engine.eligible(s,teams.indexOf(team))
    return {phase:canBuzz ? phase : 'closed', name:team?.name, pending:request?.name, code:request?.id.slice(0,6),
      position:team && order.indexOf(team.id)+1, round:team && phase === 'open' ? s.round : null}
  }
  const result = {phase, teams:teams.map(t => t.name), order:order.map(id => teams.find(t => t.id === id).name)}
  if (s.show) result.show=s.show
  if (s.cue) result.cue=s.cue
  if (s.game) {
    result.game=engine.projection(s,role==='host')
    presentation.present(s,result,role==='host')
  }
  if (role === 'host') {
    if(s.storageError)result.storageError=true
    result.limit = s.limit
    result.requests = s.requests.map(({id,name,device}) => ({id,name,online:online.has(device)}))
    result.roster = teams.map(({id,name,device}) => ({id,name,status:!device ? 'Unpaired' : online.has(device) ? 'Online' : 'Offline'}))
  }
  return result
}
module.exports = {initial, change, view, Invalid}
