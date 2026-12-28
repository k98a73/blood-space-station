export const nodes = 'SABHLM'
export const actions = ['X','Y','Z','H','L','M','undo','reset','commit','advance']
export const faults = {3:'A–H 破断',4:'A–L 破断',5:'B–M 破断',6:'A 停止'}
export const phases = ['plan','passed','won','lost']
export const reasons = {
  locked:'変更不可', selected:'選択中', supplied:'供給済み', empty:'残りなし',
  reserved:'予約中', unchanged:'変更なし', choosePipe:'先に予備配管を選んでください。'
}

function requireValid(value) {
  if (!value) throw Error('Invalid puzzle data')
}

export function validate(data, build) {
  const {schemaVersion, buildId, levels, states} = data
  requireValid(schemaVersion === 1 && buildId === build && levels.length === 4)
  requireValid(Object.keys(states).length === 95)
  levels.forEach((l,i)=>{
    requireValid(Array.isArray(l.hints) && l.hints.length>0)
    requireValid(l.id === i+1 && states[l.startId]?.level === l.id)
    requireValid(l.faults.length === [1,1,3,4][i] && l.faults.every(f=>Object.hasOwn(faults,f)))
    requireValid([l.title,l.difficulty,...l.hints].every(t=>typeof t==='string' && t.length))
  })
  for (const [id,s] of Object.entries(states)) {
    requireValid(/^[1-4]-[1-4]-[01]-[01]-[0-3]-[0-3]-[0345]-[01]$/.test(id))
    requireValid(s.id===id && id===[s.level,s.turn,s.stock,s.moves,s.installed,s.pipe,s.room,+s.confirmed].join('-'))
    requireValid(s.turn <= levels[s.level-1].faults.length && phases.includes(s.phase))
    requireValid(s.confirmed === (s.phase!=='plan') && [0,1].includes(s.moveCost))
    requireValid(Array.isArray(s.missing) && s.missing.every(r=>['H','L','M'].includes(r)))
    requireValid(Array.isArray(s.parent) && s.parent.length===6 && s.parent[0]===0)
    for (let i=1;i<6;i++){
      let p=i
      const visited=new Set()
      while (p!==0 && p!==-1){
        requireValid(Number.isInteger(p) && p>0 && p<6 && !visited.has(p))
        visited.add(p)
        p=s.parent[p]
      }
      requireValid(p===0 || visited.size===1)
    }
    for(const room of 'HLM'){
      requireValid(['pipe','tank','missing'].includes(s.rooms[room]))
      requireValid((s.rooms[room]==='pipe')===(s.parent[nodes.indexOf(room)]>=0))
      requireValid(s.missing.includes(room)===(s.rooms[room]==='missing'))
    }
    for(const [key,target] of Object.entries(s.next)){
      requireValid(actions.includes(key) && states[target]?.level===s.level && target!==id)
    }
    for(const [key,reason] of Object.entries(s.disabled)){
      requireValid(actions.includes(key) && Object.hasOwn(reasons,reason) && !s.next[key])
    }
  }
}
