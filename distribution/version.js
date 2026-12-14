const assert=require('node:assert/strict')
const {version}=require('../package.json')
const match=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(beta|rc)\.([1-9]\d*))?$/.exec(version)
assert(match,'Use MAJOR.MINOR.PATCH with optional -beta.N or -rc.N')
assert(match.slice(1,4).every(v=>Number(v)<=65534) && (!match[5] || +match[5]<=29999))
const revision=match[4]?(match[4]==='rc'?30000:0)+Number(match[5]):65534
const numeric=[...match.slice(1,4),revision].join('.')
const tag='v'+version
if(process.env.RELEASE_TAG)assert.equal(process.env.RELEASE_TAG,tag)
assert.equal(require('../package-lock.json').packages[''].version,version)
module.exports={version,numeric,tag}
if(require.main===module)console.log(tag)
