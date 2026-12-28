export const nodes = 'SABHLM'
export const actions = ['X','Y','Z','H','L','M','undo','reset','commit','advance']
export const faults = {3:'A–H 破断',4:'A–L 破断',5:'B–M 破断',6:'A 停止',7:'B 停止'}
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
  for(const a of '01234') for(const b of '01234'){
    const {snippet,error,runs}=data.lab[a+b]
    requireValid(typeof snippet==='string' && snippet.startsWith('pub fn response('))
    if(a==='4'||b==='4'){
      requireValid(error==='use_after_move' && !runs)
      continue
    }
    requireValid(!error && Object.keys(runs).length===120)
    for(const pipe of '0123') for(const trigger of '34567') for(const fault of '034567'){
      const [room,missing,wasted,pass,...parent]=runs[pipe+trigger+fault]
      requireValid([0,3,4,5].includes(room) && [0,3,4,5,34].includes(missing))
      requireValid([0,1].includes(wasted) && pass===Number(!missing && !wasted))
      validatePath(parent)
    }
  }
  requireValid(data.crew?.length===3)
  for(const {forecast,paths} of data.crew){
    requireValid(forecast.length===3 && forecast.every(x=>typeof x==='string' && /^[1-4]{3}$/.test(x)))
    function visitCrew(path){
      const {stock,rank,hint}=paths[path]
      requireValid(stock.length===3 && stock.every(n=>Number.isInteger(n) && n>=-1 && n<=2))
      requireValid([-1,0,1,2].includes(rank) && [0,1,2,3,4].includes(hint))
      requireValid(stock.some(n=>n<0)?rank===-1:path.length===3?rank>0:rank===0)
      if(rank!==0) return rank>0
      const viable=[1,2,3,4].filter(id=>!path.includes(id) && visitCrew(path+id))
      requireValid(viable.length?viable.includes(hint):hint===0)
      return !!hint
    }
    requireValid(visitCrew(''))
  }
  requireValid(data.operations?.length===3)
  data.operations.forEach(({forecast,plans},m)=>{
    requireValid(forecast.length===6 && forecast.every(f=>Number.isInteger(f) && f>=3 && f<=7))
    const choices=m===1?[1,3]:[1,2,3]
    for(const a of choices) for(const b of choices)
      for(const change of a===b?[0]:[2,3,4,5,6]) for(let repair=0;repair<=6;repair++){
        const {rank,steps}=plans[[a,b,change,repair].join('')]
        requireValid([0,1,2].includes(rank) && steps.length>=1 && steps.length<=6 && (!rank||steps.length===6))
        steps.forEach(([damage,pipe,tank,lost,...parent],i)=>{
          requireValid(damage===forecast[i] && pipe===(i+1<change?a:b))
          requireValid([0,3,4,5].includes(tank) && [0,3,4,5,34].includes(lost))
          requireValid(!!lost===(!rank && i===steps.length-1))
          validatePath(parent)
        })
      }
  })
  levels.forEach((l,i)=>{
    requireValid(Array.isArray(l.hints) && l.hints.length>0)
    requireValid(l.id === i+1 && states[l.startId]?.level === l.id)
    requireValid(l.faults.length === [1,1,3,4][i] && l.faults.every(f=>Object.hasOwn(faults,f)))
    requireValid([l.title,l.difficulty,...l.hints].every(t=>typeof t==='string' && t.length))
  })
  for (const [id,s] of Object.entries(states)) {
    requireValid(/^[1-4]-[1-4]-[01]-[01]-[0-3]-[0-3]-[0345]-[01]$/.test(id))
    requireValid(typeof s.canWin==='boolean')
    requireValid(s.id===id && id===[s.level,s.turn,s.stock,s.moves,s.installed,s.pipe,s.room,+s.confirmed].join('-'))
    requireValid(s.turn <= levels[s.level-1].faults.length && phases.includes(s.phase))
    requireValid(s.confirmed === (s.phase!=='plan') && [0,1].includes(s.moveCost))
    requireValid(Array.isArray(s.missing) && s.missing.every(r=>['H','L','M'].includes(r)))
    validatePath(s.parent)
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

function validatePath(parent){
    requireValid(Array.isArray(parent) && parent.length===6 && parent[0]===0)
    for (let i=1;i<6;i++){
      let p=i
      const visited=new Set()
      while (p!==0 && p!==-1){
        requireValid(Number.isInteger(p) && p>0 && p<6 && !visited.has(p))
        visited.add(p)
        p=parent[p]
      }
      requireValid(p===0 || visited.size===1)
    }
}

// Each string lists independent incidents, in display order, for one UTC+9 day.
export const drillDeck=['345','346','357','367','456','347','467','356','457','3457','567','4567']
export function drillDate(now){
  const day=Math.floor((now+9*3600000)/86400000)
  return {date:new Date(day*86400000).toISOString().slice(0,10),
    events:Array.from(drillDeck[(day%drillDeck.length+drillDeck.length)%drillDeck.length],Number)}
}
