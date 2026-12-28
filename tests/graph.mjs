import {validate,drillDeck,drillDate} from '../web/contract.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const data=JSON.parse(readFileSync(process.argv[2],'utf8'))
const {levels,states,buildId}=data
validate(data,buildId)
const visited=new Set()
function visit(id){
  if(visited.has(id)) return
  visited.add(id)
  for(const target of Object.values(states[id].next)) visit(target)
}
for(const l of levels) visit(l.startId)
assert.equal(visited.size,95)

function solve(state, prefix=''){
  const answers=[]
  for(const pipe of state.level===1?['-']:['X','Y','Z']){
    let s=state
    if(pipe!=='-' && '-XYZ'[s.pipe]!==pipe) s=states[s.next[pipe]]
    if(!s) continue
    if(s.missing.length) s=states[s.next[s.missing[0]]]
    if(!s) continue
    const result=states[s.next.commit]
    if(result.phase==='won') answers.push(prefix+pipe)
    if(result.phase==='passed') answers.push(...solve(states[result.next.advance],prefix+pipe))
  }
  return answers
}
assert.deepEqual(levels.map(l=>solve(states[l.startId])),[['-'],['X','Y'],['YYY'],['XXYY','XYYY']])
for(const corrupt of [s=>s.parent[1]=1,s=>s.next.commit='unknown',s=>s.phase='unknown']){
  const copy=structuredClone(data)
  corrupt(copy.states[levels[0].startId])
  assert.throws(()=>validate(copy,buildId))
}
assert.throws(()=>validate(data,'wrong-build'))
console.log('All graph solutions and rejection cases passed')

const counts=data.operations.map(({plans})=>{
  const totals=[0,0,0]
  for(const [id,{rank,steps}] of Object.entries(plans)){
    totals[rank]++
    let spent=0
    for(const [i,[,pipe,tank,lost,...parent]] of steps.entries()){
      if(tank) spent++
      assert(spent<=1)
      if(i+1===Number(id[3])) assert(parent.every(n=>n>=0))
      for(const room of [3,4,5]) assert.equal(parent[room]<0,room===tank||String(lost).includes(String(room)))
      assert.equal(pipe,Number(id[i+1<Number(id[2])?0:1]))
    }
  }
  return totals
})
assert.deepEqual(counts,[[218,11,2],[59,16,9],[229,1,1]])
console.log('546 rescue plans checked')

// Independent backward traversal, including cycles caused by undo and reset.
const winning=new Set(Object.keys(states).filter(id=>states[id].phase==='won'))
let before
do {
  before=winning.size
  for(const s of Object.values(states)){
    if(Object.values(s.next).some(id=>winning.has(id))) winning.add(s.id)
  }
} while(before!==winning.size)
for(const s of Object.values(states)) assert.equal(s.canWin,winning.has(s.id),s.id)
console.log('Winning continuations verified for all 95 states')

// Independently replay all 24 rescue orders per stage, including early losses.
for(const [stage,{paths,forecast}] of data.crew.entries()){
  const seen=new Set()
  let wins=0,stars=0
  function replay(path,stock){
    seen.add(path)
    const state=paths[path]
    assert.deepEqual(state.stock,stock)
    if(Math.min(...stock)<0) return assert.equal(state.rank,-1)
    if(path.length===3){
      const bonus=Number(stock[stage]>0)
      assert.equal(state.rank,1+bonus)
      wins++
      stars+=bonus
      return
    }
    assert.equal(state.rank,0)
    for(const id of '1234'){
      if(path.includes(id)) continue
      const next=path+id
      replay(next,stock.map((n,i)=>n-Number(!next.includes(forecast[path.length][i]))))
    }
  }
  replay('',[[2,2,2],[2,1,2],[1,1,2]][stage])
  assert.equal(seen.size,Object.keys(paths).length)
  assert.deepEqual([wins,stars],[[12,4],[6,2],[2,1]][stage])
  console.log('Crew',stage+1,seen.size,'states',wins,'wins',stars,'stars')
}
const brokenCrew=structuredClone(data)
brokenCrew.crew[0].paths['14'].hint=2
assert.throws(()=>validate(brokenCrew,buildId))

const solutions=drillDeck.map(()=>[])
let runsChecked=0
for(const [id,program] of Object.entries(data.lab)){
  if(id.includes('4')){
    assert.equal(program.error,'use_after_move')
    continue
  }
  for(const [key,[room,lost,wasted,pass,...parent]] of Object.entries(program.runs)){
    const [,trigger,fault]=key
    const target=[0,3,4,5][id[trigger===fault?0:1]]
    assert.equal(room,target)
    const missing=[3,4,5].filter(n=>parent[n]<0 && n!==room)
    assert.equal(lost,Number(missing.join('')))
    assert.equal(wasted,Number(room!==0 && parent[room]>=0))
    assert.equal(pass,Number(!missing.length && !wasted))
    runsChecked++
  }
  drillDeck.forEach((events,i)=>{
    for(const pipe of '123') for(const trigger of events){
      if([...events].every(f=>program.runs[pipe+trigger+f][3])) solutions[i].push(pipe+trigger+id)
    }
  })
}
assert.equal(runsChecked,1920)
assert.deepEqual(solutions.map(a=>a.length),[1,2,3,1,2,1,2,1,5,1,2,1])
const midnight=Date.parse('2026-01-01T00:00:00+09:00')
assert.equal(drillDate(midnight-1).date,'2025-12-31')
assert.equal(drillDate(midnight).date,'2026-01-01')
assert.deepEqual(drillDate(midnight).events,drillDate(midnight+drillDeck.length*86400000).events)
console.log('1920 simulations, 9 rejected policies and 12 solvable daily drills')
