import {validate} from '../web/contract.mjs'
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
