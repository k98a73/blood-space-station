import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {resolve} from "node:path"
import {actions,phases,validate} from '../web/contract.mjs'

const levels = [
  ['最初の警報','入門','破断した配管の先にある部屋を探しましょう。'],
  ['分断された基地','初級','停止したAを通らずに、居住区か研究室に酸素を届けましょう。'],
  ['三度の破断','中級','初手でボンベを使っても構いません。','後半の2回で逆向きに使える配管を探しましょう。'],
  ['最後の付け替え','上級','2ターン目はAを通れません。ボンベを残せますか？','最後の2ターンは研究室と医務室をつなぐと助け合えます。']
].map(([title,difficulty,...hints],i)=>({id:i+1,title,difficulty,hints,faults:[]}))
const states={}
const key = n => String(n).split('').join('-')
const buildId = execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
const data={schemaVersion:1,buildId,levels,states}

// Blood emits state fields followed by a target key for each operation.
// A self-loop means a disabled control. Supply and outcomes are never simulated here.
for(const line of readFileSync('build/states.txt','utf8').trim().split('\n')){
  if(line.includes('plans:')) continue
  const [packed,canWin,fault,count,phase,moveCost,...rest]=line.split(' ').map(Number)
  const [level,turn,stock,moves,installed,pipe,room,done]=String(packed).split('').map(Number)
  const id=key(packed), parent=rest.slice(0,6)
  const l=levels[level-1]
  l.startId ??= id
  assert(turn<=count && !states[id] && rest.length===(done?7:15))
  if(l.faults[turn-1]) assert.equal(l.faults[turn-1],fault)
  l.faults[turn-1]=fault
  const rooms={}, missing=[], next={}, disabled={}
  for(const [i,r] of [...'HLM'].entries()){
    rooms[r]=room===i+3?'tank':parent[i+3]<0?'missing':'pipe'
    if(rooms[r]==='missing') missing.push(r)
  }
  rest.slice(6).forEach((target,i)=>{
    const a=actions[done?9:i]
    if(done && target===packed || !done && level===1 && i<3) return
    if(target!==packed) next[a]=key(target)
    else if(i<3) disabled[a]=pipe===i+1?'selected':'locked'
    else if(i<6) disabled[a]=!stock?'empty':rooms[a]==='pipe'?'supplied':'reserved'
    else disabled[a]=i===8?'choosePipe':'unchanged'
  })
  states[id]={id,canWin:!!canWin,level,turn,stock,moves,installed,pipe,room,confirmed:!!done,
    phase:phases[phase],parent,rooms,missing,moveCost,spareBlocked:pipe===3 && fault===6,next,disabled}
}
// Blood stops each simulation at the first loss. Longer runs also supply
// the forecast shown before launch.
data.operations=[0,1,2].map(()=>({forecast:[],plans:{}}))
for(const line of readFileSync('build/rescue.txt','utf8').trim().split('\n')){
  const [mission,a,b,change,repair,...values]=line.split(' ').map(Number)
  const operation=data.operations[mission]
  const id=[a,b,change,repair].join('')
  const rank=values.pop(), steps=[]
  assert(!operation.plans[id] && values.length%10===0)
  while(values.length){
    const step=values.splice(0,10)
    operation.forecast[steps.length]??=step[0]
    steps.push(step)
  }
  operation.plans[id]={rank,steps}
}
data.crew=Array.from({length:3},()=>({forecast:[],paths:{}}))
for(const line of readFileSync('build/crew.txt','utf8').trim().split('\n')){
  const [stage,path,air,water,power,alarm,rank,hint]=line.split(' ').map(Number)
  const {forecast,paths}=data.crew[stage]
  const key=path?String(path):''
  assert(!paths[key])
  if(alarm){
    forecast[key.length]??=String(alarm)
    assert.equal(forecast[key.length],String(alarm))
  }
  paths[key]={stock:[air,water,power],rank,hint}
}
data.lab=JSON.parse(readFileSync('build/lab.json','utf8'))
validate(data,buildId)
const json=JSON.stringify(data)
assert(Buffer.byteLength(json)<=256*1024)
mkdirSync('build/web',{recursive:true})
writeFileSync('build/web/station-'+buildId+'.json',json)
console.log(Object.keys(states).length,'states,',Buffer.byteLength(json),'bytes')
execFileSync(process.execPath,['tests/graph.mjs',resolve('build/web/station-'+buildId+'.json')],{stdio:'inherit'})

for (const filename of ['app.mjs','contract.mjs','board.mjs','simulator.mjs','index.html','orbit.svg','style.css']){
  const target=filename==='index.html' ? filename : filename.replace('.', '-'+buildId+'.')
  const content=readFileSync('web/'+filename,'utf8').replaceAll('BUILD',buildId)
    .replaceAll('orbit.svg','orbit-'+buildId+'.svg')
  writeFileSync('build/web/'+target,content)
}

// Also ship one portable file for readers without a local HTTP server.
// The first-party modules have no external imports or shared bindings.
const read=file=>readFileSync('web/'+file,'utf8')
const illustration=Buffer.from(read('orbit.svg')).toString('base64')
const style=read('style.css').replaceAll('./orbit.svg','data:image/svg+xml;base64,'+illustration)
const js=['contract.mjs','board.mjs','simulator.mjs','app.mjs'].map(file=>
  read(file).replace(/^import .*$/gm,'').replace(/^export /gm,'')
).join('\n').replaceAll('BUILD',buildId)
const offline=read('index.html')
  .replace('<link rel="stylesheet" href="./style-BUILD.css">',()=>'<style>'+style+'</style>')
  .replace('<script type="module" src="./app-BUILD.mjs"></script>',()=>
    '<script type="application/json" id="puzzles">'+json.replaceAll('<','\\u003c')+'</script>\n<script type="module">'+js+'</script>')
writeFileSync('build/blood-space-station.html',offline)
