import {newSim,simAction,simView,simHelp} from './simulator-BUILD.mjs'
import {validate,drillDate, faults, nodes, reasons} from './contract-BUILD.mjs'
import {board,names,pipes} from './board-BUILD.mjs'
const build='BUILD'
const app=document.querySelector('#app')
const dialog=document.querySelector('dialog')
const notice=document.querySelector('#notice')
const esc=t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const done=new Set()
let data,level,s,previous,tankUse,hints=0,revision=0,request=0
const number=n=>String(n).padStart(2,'0')
const icons=[
 '<path d="M6 24h10l5-14 7 28 5-14h9"/><circle cx="24" cy="24" r="21" stroke-dasharray="50 16" transform="rotate(22 24 24)"/>',
 '<rect x="5" y="6" width="13" height="13" rx="3"/><rect x="30" y="29" width="13" height="13" rx="3"/><path d="M18 12h18v9M30 36H12v-9M20 28l8-8"/>',
 '<path d="M24 5L44 16 24 27 4 16ZM4 24l20 11 20-11M4 32l20 11 20-11"/>',
 '<path d="M7 12h7c11 0 9 24 20 24h8m-7-7 7 7-7 7M7 36h7q4 0 7-6m6-12q3-6 7-6h8m-7-7 7 7-7 7"/>'
]
function render(html,focus,top=false){
  revision++
  const inspecting=app.querySelector('#bloodTrace')?.open
  app.innerHTML=html
  const trace=app.querySelector('#bloodTrace')
  if(trace && inspecting) trace.open=true
  if(top) window.scrollTo(0,0)
  const target=document.getElementById(focus)||app.querySelector('h1')
  target.focus({preventScroll:top})
  if(top && target.getBoundingClientRect().bottom>innerHeight) target.scrollIntoView({block:'center'})
}
function bloodTrace(effect,description){
  return `<details class="inset" id="bloodTrace"><summary>Bloodインスペクター</summary>
    <strong class="mint">${effect}</strong><p>${description}</p></details>`
}
const ops=[
  ['途絶える通信','配管を一度も替えずに救援を待つ','後半は研究室への配管が連続で破断。繰り返し壊れる経路を探そう。'],
  ['暗闇の中継区','ボンベを使わずに全室を守る','配管Yは整備中。Bが止まると、Bにつながる配管Xも使えない。'],
  ['最後の夜明け','最終ターンにドローンを出動させて救う','Aが二度停止する。前半と後半で、守るべき部屋が変わる。']
]
let sim=null
const dailyWins=new Set()
function simMenu(){
  const {date}=drillDate(Date.now())
  return `<div class="row intro"><h2>Blood 実験室</h2><strong class="gold">デイリー達成 ${dailyWins.size} 日</strong></div>
    <div class="menu missions">
    <button class="mission" id="simulate" style="--accent:var(--primary)"><span><span class="num">SIMULATOR</span>
    <strong>故障シミュレーター</strong><span class="muted">作戦の分岐比較・Bloodインスペクター</span></span><span class="arrow" aria-hidden="true">→</span></button>
    <button class="mission" id="daily" style="--accent:var(--tank)"><span><span class="num">${date}　${dailyWins.has(date)?'✓ 達成':'未達成'}</span>
    <strong>デイリーチャレンジ</strong><span class="muted">1つの作戦で今日の故障をすべて乗り切ろう</span></span><span class="arrow" aria-hidden="true">→</span></button>
    </div>`
}
function simulateClick(key){
  if(key==='seeEditor'||key==='seeTrials'){
    const goal=document.getElementById(key==='seeEditor'?'editor':'trials')
    goal.focus()
    goal.scrollIntoView()
    return
  }
  const start=key==='simulate'||key==='daily'
  if(start) sim=newSim(key==='daily')
  else if(simAction(sim,key,data.lab)){
    dailyWins.add(sim.date)
    saveProgress()
  }
  const {html,status}=simView(sim,data.lab)
  render(html,start?'':key,start)
  notice.textContent=status
}
const crewRanks=[0,0,0]
const evacTitles=['外壁の亀裂','冷却系の暴走','日陰軌道']
const awards=['深呼吸','最後の一滴','消えない灯']
const supplies=['酸素','水','電力']
const hazards=['酸素漏れ','過熱','停電']
const crewNames=['','ソラ','リン','ユウ','カイ']
const quarters=['','居住区','研究室','医務室','格納庫']
const crewHelp='毎ターン、災害の前に1人を脱出艇へ。酸素漏れには酸素、過熱には水、停電には電力を各1使います。救出済みの区画は以後も消費ゼロ。残量がちょうど0なら安全です。3回しのぐと救援船が最後の1人を回収します。'
let evac=null
const awardText=m=>`★ ${awards[m]} ｜ ${supplies[m]}を1以上残す`
function crewMenu(){
  return `<div class="row intro"><h2>クルー救出</h2><strong class="gold">実績 ★ ${crewRanks.filter(n=>n===2).length} / 3</strong></div>
    <p>災害の前に1人ずつ救出。酸素・水・電力をやりくりして4人を帰還させよう。</p>
    <div class="menu missions">${evacTitles.map((title,i)=>`<button class="mission" id="evac${i}" style="--accent:var(--spare)">
    <span><span class="num">CREW 0${i+1}　${['未クリア','✓ 全員帰還','★ 実績獲得'][crewRanks[i]]}</span>
    <strong>${title}</strong><span class="muted">${awardText(i)}</span></span><span class="arrow" aria-hidden="true">→</span></button>`).join('')}</div>`
}
function crewScreen(focus){
  const {m,path,pick,help}=evac
  const {forecast,paths}=data.crew[m]
  const {rank,stock,hint}=paths[path]
  const turn=rank?path.length:path.length+1
  const preview=paths[path+pick]
  const projected=path+pick
  const alarm=forecast[turn-1]
  const trapped=!rank && !hint
  const lost=rank<0
  const remaining=[1,2,3,4].find(id=>!path.includes(id))
  const order=[...path].map(id=>crewNames[id]).join(' → ')
  const deficit=values=>values.flatMap((n,i)=>n<0?[crewNames[alarm[i]]+'の'+supplies[i]]:[]).join('・')
  const summary=lost?deficit(stock)+'が不足しました。':rank?
    `${order} の順で脱出。救援船が${crewNames[remaining]}を回収しました。`:
    trapped?'この順では全員を救えません。救出順を変えましょう。':
    '毎ターン1人を救出。救出した区画は以後も消費ゼロ。最後の1人は救援船に任せよう。'
  const feedback=!pick?'1人を選ぶと残量の変化がわかります。':preview.rank<0?
    deficit(preview.stock)+'が不足し、救出失敗になります。':
    help && !preview.rank && !preview.hint?'今回は安全ですが、次から全員を救えません。':
    crewNames[pick]+'を選択。今回の不足はありません。'
  const rewindButton=path?`<button id="crewUndo" class="${lost||trapped?'primary':'plain'}">${lost||trapped?'救えるターンまで戻る':'1手戻す'}</button>`:''
  render(`<div class="row"><div><div class="kicker">CREW 0${m+1}　${evacTitles[m]}</div>
    <h1 tabindex="-1">${lost?'救出失敗':rank?'全員帰還！':'誰を救う？'}　ターン ${turn} / 3</h1></div>
    <div class="buttons"><button id="crewReset">最初から</button><button id="back">問題選択</button></div></div>
    <div class="guide ${lost||trapped?'blocked':''}"><p>${summary}</p></div>
    <div class="game"><section class="panel stack">
    ${!rank?`<div class="crewGrid">${[1,2,3,4].map(id=>{
      const saved=path.includes(id), chosen=pick===String(id)
      const danger=hazards[alarm.indexOf(id)]
      return `<button id="seat${id}" ${saved?'disabled':'aria-pressed="'+chosen+'"'}><svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><circle cx="20" cy="19" r="16"/><rect x="8" y="13" width="24" height="14" rx="7"/><path d="M13 18h8M12 33v4h16v-4M20 4v5"/></svg>
      <span>${chosen||saved?'✓ ':''}${crewNames[id]}<span class="quarter">${quarters[id]}</span>${saved?'救出済み':danger||'異常なし'}</span></button>`
    }).join('')}</div>`:''}
    <div class="crewGrid stocks">${supplies.map((name,i)=>`<div class="inset"><strong>${name}</strong><br>
    <b class="${stock[i]<0||preview?.stock[i]<0?'danger':'mint'}">${stock[i]<0?'不足':stock[i]}${pick?' → '+(preview.stock[i]<0?'不足':preview.stock[i]):''}</b></div>`).join('')}</div>
    ${rank?`<strong class="gold">${rank===2?'実績獲得！ ':rank===1?'未達成　':''}${awardText(m)}</strong>
    ${rank>0 && m<2?`<button class="commit" id="evac${m+1}">次の救出へ　${evacTitles[m+1]}</button>`:''}`:
    `<strong class="${preview?.rank<0?'danger':''}">${feedback}</strong>
    <button id="crewGo" ${!pick?'disabled':preview.rank<0?'class="danger"':'class="commit"'}>${!pick?'救出する人を選択':preview.rank<0?'不足のまま確定（失敗）':crewNames[pick]+'の救出を確定'}</button>`}
    ${rewindButton}
    ${hint?`<button id="crewHint" class="plain">${help?'ヒントを閉じる':'ヒントを見る'}</button>
    ${help?`<p>${crewNames[hint]}を次に救うと全員帰還の道が残ります。</p>`:''}`:''}
    </section><aside class="panel stack"><h2>複合災害の予報</h2>
    <p>該当する人が残っていると、各資源を1消費。選択中の人も救出した場合の予報です。</p>
    ${forecast.map((event,i)=>`<div class="inset" ${turn===i+1?'aria-current="step"':''}>
    <strong>T${i+1}　${i<path.length?crewNames[path[i]]+'を救出':i===path.length?'今回':'予報'}</strong>
    ${[...event].map((id,j)=>`<div class="row"><span>${hazards[j]}・${crewNames[id]}</span><span class="${projected.slice(0,i+1).includes(id)?'mint':''}">${supplies[j]}${projected.slice(0,i+1).includes(id)?' 消費なし':' −1'}</span></div>`).join('')}</div>`).join('')}
    ${bloodTrace('Schedule · Emergency.alarm()',`警報 ${alarm} は酸素漏れ・過熱・停電の順で ${[...alarm].map(id=>crewNames[id]).join('・')} を指します。settle は救出済みなら残量を維持し、それ以外では1を引きます。`)}
    <p>3ターン後、救援船が最後の1人を回収します。</p><strong class="gold">${awardText(m)}</strong></aside></div>`,focus,!focus)
  notice.textContent=focus==='crewHint'?(help?'先に救う候補は'+crewNames[hint]:''):focus?feedback:summary
}
function crewClick(key){
  const {m,path,pick}=evac
  if(key.startsWith('seat')){
    evac.pick=key.slice(4)
    return crewScreen(key)
  }
  if(key==='crewHint'){
    evac.help=!evac.help
    return crewScreen(key)
  }
  if(key==='crewUndo'){
    const {paths}=data.crew[m]
    do { evac.path=evac.path.slice(0,-1) } while(evac.path && !paths[evac.path].hint)
  }else if(key==='crewGo' && pick){
    evac.path=path+pick
    const {rank}=data.crew[m].paths[evac.path]
    if(rank>crewRanks[m]){
      crewRanks[m]=rank
      saveProgress()
    }
  }else if(key==='crewReset') evac.path=''
  evac.pick=''
  crewScreen()
}
const medals=[0,0,0]
const progressKey='blood-space-station.progress.v1'
let storageOK=true,confirming=false
function restoreProgress(){
  try{
    const raw=localStorage.getItem(progressKey)
    if(!raw) return
    const {cleared,ranks,crew,days}=JSON.parse(raw)
    if(Array.isArray(cleared) && cleared.every(n=>[1,2,3,4].includes(n)) &&
       Array.isArray(ranks) && ranks.length===3 && ranks.every(n=>[0,1,2].includes(n))){
      if(Array.isArray(days) && days.every(d=>typeof d==='string' && /^\d{4}-\d{2}-\d{2}$/.test(d))) days.forEach(d=>dailyWins.add(d))
      cleared.forEach(n=>done.add(n))
      medals.splice(0,3,...ranks)
      if(Array.isArray(crew) && crew.length===3 && crew.every(n=>[0,1,2].includes(n))) crewRanks.splice(0,3,...crew)
    }
  }catch{ storageOK=false }
}
function saveProgress(){
  try{
    if(dailyWins.size || done.size || medals.some(Boolean) || crewRanks.some(Boolean)){
      localStorage.setItem(progressKey,JSON.stringify({cleared:[...done],ranks:medals,crew:crewRanks,days:[...dailyWins]}))
    }else localStorage.removeItem(progressKey)
    storageOK=true
  }catch{ storageOK=false }
}
function progressPanel(){
  return `<div class="row intro"><p>${storageOK?'クリアと最高評価をこのブラウザに保存します。':'保存を利用できません。記録はこの画面を閉じるまで有効です。'}</p>
    ${confirming?'<div class="buttons"><strong>全問の達成記録を消しますか？</strong><button id="cancelErase">取り消す</button><button class="danger" id="confirmErase">記録を消す</button></div>':
    '<button class="plain" id="erase">達成記録を消去</button>'}</div>`
}
let sortie=null
const routeName=i=>['','X　B–H','Y　L–M','Z　A–M'][i]
const droneHelp='予告に合わせて6ターン分を計画します。最初の配管は1本。指定したターンの開始時に一度だけ別の配管に替えられます。ドローンは選んだ1ターンの故障を防ぎます。ボンベは最初に孤立した1室に自動で使います。2室同時なら居住区が優先です。'
function operationsMenu(){
  return `<div class="row intro"><h2>救難作戦</h2><strong class="gold">★ ${medals.filter(x=>x===2).length} / 3</strong></div>
    <p>6ターンを先読み。配管の切り替えと修理ドローンをそれぞれ1回使えます。</p>
    <div class="menu missions">${ops.map(([title,goal],i)=>`<button class="mission" id="op${i}" style="--accent:var(--tank)">
    <span><span class="num">RESCUE 0${i+1}　${['未達成','✓ 救援成功','★ 特別成功'][medals[i]]}</span>
    <strong>${title}</strong><span class="muted">★ ${goal}</span></span><span class="arrow" aria-hidden="true">→</span></button>`).join('')}</div>`
}
function launch(m){
  sortie={m,first:1,second:0,change:4,repair:0,view:0,attempt:0}
  notice.textContent=''
  rescue('',true)
}
function options(group,values,current,label){
  return `<div class="choices">${values.map(n=>`<button id="${group}${n}" aria-pressed="${n===current}">${n===current?'✓ ':''}${label(n)}</button>`).join('')}</div>`
}
function selectedPlan(){
  const {m,first,second,change,repair}=sortie
  return data.operations[m].plans[[first,second||first,second?change:0,repair].join('')]
}
function rescue(focus,top=false){
  const {m,first,second,change,repair,view,attempt}=sortie
  const [title,goal,tip]=ops[m]
  const {forecast}=data.operations[m]
  const {rank,steps}=selectedPlan()
  const routes=m===1?[1,3]:[1,2,3]
  const [damage,pipe,tank,,...parent]=steps[(view||1)-1]
  const rooms=Object.fromEntries([3,4,5].map(n=>[nodes[n],tank===n?'tank':parent[n]<0?'missing':'pipe']))
  const uses=steps.findIndex(row=>row[2])
  const repaired=(view||1)===repair
  const outcome=rank===2?'★ 特別成功':rank?'救援成功！':`ターン${steps.length}で供給停止`
  if(view && rank>medals[m]){ medals[m]=rank; saveProgress() }
  const log=forecast.map((f,i)=>{
    const t=i+1, row=steps[i]
    const choice=second && t>=change?second:first
    const status=!view?'':!row?'未到達':row[3]?'× '+String(row[3]).split('').map(n=>names[n]).join('・'):row[2]?'ボンベ → '+names[row[2]]:'✓ 全室供給'
    const content=`<b>${t}　${faults[f]}</b><span class="violet">${routeName(choice)}</span>
      ${repair===t?'<span class="gold">修理予定</span>':''}<span class="${row?.[3]?'danger':row?.[2]?'gold':'mint'}">${status}</span>`
    return view && row?`<button class="row" id="log${t}" aria-pressed="${view===t}">${content.replace('修理予定','修理済み')}</button>`:`<div class="row inset">${content}</div>`
  }).join('')
  const turn=n=>n?'T'+n+' '+faults[forecast[n-1]].split(' ')[0]:'なし'
  const setup=`<h2>作戦を組む</h2>
    <div class="stack smallgap"><h3>1　最初の配管</h3><p>H 居住区・L 研究室・M 医務室</p>${options('first',routes,first,routeName)}</div>
    <div class="stack smallgap"><h3>2　切り替え先</h3><p>別の配管を選ぶと、替える時期を指定できます。</p>
    ${options('second',[0,...routes.filter(v=>v!==first)],second,n=>n?routeName(n):'変更なし')}
    ${second?'<p>いつから替える？</p>'+options('change',[2,3,4,5,6],change,turn):''}</div>
    <div class="stack smallgap"><h3>3　修理ドローン</h3>
    <p>指定したターンの故障を防ぎます。</p>${options('repair',[0,1,2,3,4,5,6],repair,turn)}</div>
    <p class="inset">${routeName(first)}${second?' → T'+change+'から '+routeName(second):' を維持'}<br>修理　${turn(repair)}　／　ボンベは自動</p>
    <button class="commit" id="runPlan">6ターンを実行</button>`
  const report=view?`<h2 class="${rank?'mint':'danger'}">${outcome}</h2>
    <p>挑戦 ${attempt} 回目　／　${uses<0?'ボンベ未使用':'T'+(uses+1)+'で'+names[steps[uses][2]]+'にボンベ使用'}</p>
    ${rank?'':`<p class="danger">${String(steps.at(-1)[3]).split('').map(n=>names[n]).join('・')}が未供給。T${steps.length}の故障を防ぐか、ボンベをここまで残そう。</p>`}
    <p>${rank===2?'特別目標も達成しました。':rank?'次は★の条件に挑戦しよう。':tip}</p>
    <button id="revise" class="primary">計画を練り直す</button>
    ${rank && m<2?`<button id="op${m+1}">次の作戦へ</button>`:''}
    <h3>記録を選んで経路を確認</h3><div class="stack smallgap">${log}</div>`:''
  render(`<div class="row"><div><div class="kicker">RESCUE 0${m+1}</div><h1 tabindex="-1">${title}${view?'　'+outcome:''}</h1></div>
    <button id="back">問題選択</button></div>
    <p class="gold">★ ${goal}</p>
    <div class="game"><section class="panel stack">
    ${view?'':`<h2>故障予告　T1〜T6</h2><p>${tip}　6ターン連続で3室を守れば成功。ボンベ1本は最初の未供給室に自動配分されます。</p>
    <div class="forecastGrid">${log}</div><button class="jump" id="jumpPlan">配管と修理を選ぶ ↓</button>`}
    <h2 tabindex="-1" id="frame">${view?'記録 T'+view:'初手の予測'}　${faults[damage]}${repaired?' → 修理済み':''}</h2>
    ${board({parent,pipe,rooms,confirmed:!!view},repaired?0:damage)}
    ${bloodTrace('Repairs · Incident.fault()',`T${view||1} の故障番号 ${damage} を受け取り、${repaired?'電池を使って正常（0）':'故障番号 '+damage+' のまま'}で再開。${tank?names[tank]+'にボンベを1本配分。':'このターンのボンベ使用なし。'}`)}
    ${view?'<button class="jump" id="jumpReport">作戦結果と記録 ↓</button>':''}
    </section><section class="panel stack" id="controls" tabindex="-1">${view?report:setup}</section></div>`,focus,top)
}
function rescueClick(key){
  if(key==='jumpPlan'||key==='jumpReport'){
    document.getElementById('controls').focus()
    document.getElementById('controls').scrollIntoView()
    return
  }
  if(key==='revise'){ sortie.view=0; return rescue('',true) }
  if(key==='runPlan'){
    sortie.view=selectedPlan().steps.length
    sortie.attempt++
    return rescue('',true)
  }
  const [,field,value]=key.match(/^(first|second|change|repair|log)(\d)$/)
  if(field==='log'){
    sortie.view=Number(value)
    rescue(key)
    const frame=document.querySelector('#frame')
    notice.textContent=frame.textContent
    if(innerWidth<840){
      frame.focus()
      frame.scrollIntoView()
    }
    return
  }
  sortie[field]=Number(value)
  if(sortie.first===sortie.second) sortie.second=0
  rescue(key)
  notice.textContent=document.querySelector('#controls .inset').innerText
}

function menu(focus){
  if(sim) focus=sim.date?'daily':'simulate'
  sim=null
  if(evac) focus='evac'+evac.m
  evac=null
  const lastOp=sortie?.m
  sortie=null
  const last=level?.id
  s=previous=level=tankUse=null
  notice.textContent=''
  render(`<section class="hero">
    <div class="kicker">ORBITAL RESCUE</div>
    <h1 tabindex="-1">酸素供給を維持せよ</h1>
    <p>救援まで、3つの部屋に酸素を届けよう。<br>使えるボンベは、たった1本。</p>
    <div class="buttons"><button id="learn" class="commit">遊びながら覚える</button><button id="challenge">救難作戦へ →</button><button id="evacStart">クルー救出へ →</button></div>
  </section>
  ${simMenu()}
  <div class="row intro"><h2>基本ミッション</h2>
    <div class="label"><span class="ticks" aria-hidden="true">${data.levels.map(l=>`<i class="${done.has(l.id)?'done':''}"></i>`).join('')}</span>${done.size} / 4 クリア</div>
  </div>
  <div class="menu">${data.levels.map((l,i)=>`
    <button class="mission" id="stage${l.id}" style="--accent:var(--${['primary','action','tank','spare'][i]})">
      <span class="icon"><svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${icons[i]}</svg></span>
      <span><span class="num">MISSION ${number(l.id)}${done.has(l.id)?'　✓ 済':''}</span>
      <strong>${esc(l.title)}</strong><span class="muted">${esc(l.difficulty)}　·　${l.faults.length} ターン</span></span>
      <span class="arrow" aria-hidden="true">→</span>
    </button>`).join('')}</div>${operationsMenu()}${crewMenu()}${progressPanel()}`,focus || (lastOp!=null?'op'+lastOp:last?'stage'+last:''),!focus)
}
function control(key,label,extra=''){
  const reason=s.disabled[key]
  const selectable='XYZ'.includes(key)
  const selected=reason==='selected'
  return `<button class="row" id="${key}" ${selectable?'aria-pressed="'+selected+'"':''} ${reason&&!selected?'disabled':''}>
  ${selected?'✓ ':''}${label}<span>${extra||reasons[reason]||''}</span></button>`
}
function tankNote(){
  return tankUse ? `<p class="gold">ターン${tankUse.turn}で${names[tankUse.room]}に使用済み</p>` : ''
}
function releaseText(){
  return previous?.phase==='plan' && previous.room && !s.room && previous.pipe!==s.pipe
    ? names[previous.room]+'への仮配分を解除しました。' : ''
}
function plan(){
  const reserve=s.room!==0
  return `<h2>供給プラン</h2>
   <p class="inset" id="supply">${faults[level.faults[s.turn-1]]}　${s.missing.length
     ? '<span class="danger">未供給　'+s.missing.map(k=>names[nodes.indexOf(k)]).join('・')+'</span>'
     : '<span class="mint">全3室に供給予定</span>'}
     ${releaseText()?'<br>'+releaseText():''}</p>
   ${s.level===1?'':`<div class="stack smallgap"><h3>予備配管</h3>
     <p>設置済み ${s.installed?'-XYZ'[s.installed]:'なし'}　付け替え残り ${s.moves} 回</p>
     ${['X','Y','Z'].map((k,i)=>control(k,k+'　'+['中継区B ↔ 居住区','研究室 ↔ 医務室','中継区A ↔ 医務室'][i],k==='Z'&&level.faults[s.turn-1]===6?'A停止中':'')).join('')}
     ${s.spareBlocked?'<p class="danger">A停止中のためZは通れません。</p>':''}
     ${s.moveCost?'<p class="violet">確定時に付け替えを1回使います。</p>':''}
     </div><hr>`}
   ${s.level>1&&!s.pipe?'<p>配管を選ぶと仮配分が解除されます。先に配管を選びましょう。</p>':''}
   <div class="stack smallgap"><h3>ボンベ　残り ${s.stock} 本</h3>
     ${tankNote()}
     ${reserve?`<p class="gold">${names[s.room]}に仮配分中　確定後 0 本</p>
      <button id="undo">ボンベだけ取り消す</button>${s.level>1?'<p>配管変更で仮配分を解除します。</p>':''}`:
      ['H','L','M'].map((k,i)=>control(k,k+'　'+names[i+3],s.next[k]?'仮配分する':'')).join('')}
   </div>
   <div class="stack smallgap">
   ${s.next.commit?'':'<p>'+reasons.choosePipe+'</p>'}
   ${blocked()?'<button class="jump primary" id="rewindMobile">戻って選び直す</button>':rewindButton()}
   <button class="${blocked()?'plain':'commit'}" id="commit" ${s.next.commit?'':'disabled'}>${blocked()?'失敗を確認して終了':'ターンを確定'}</button>
   <button class="plain" id="reset" ${s.next.reset?'':'disabled'}>今ターンの仮選択を戻す</button></div>`
}
function nextMission(){
  if(s.phase!=='won') return
  return data.levels.find(l=>l.id>level.id && !done.has(l.id)) || data.levels.find(l=>!done.has(l.id))
}
function result(){
  const next=nextMission()
  const lost=s.phase==='lost', won=s.phase==='won'
  return `<h2 tabindex="-1" id="result" class="${lost?'danger':'mint'}">${lost?'救援失敗':won?'救援到着！':'全室供給成功'}</h2>
    ${s.next.advance?'<button id="advance" class="primary">次のターン</button>':''}
    <p>${lost?missingText():won?(done.size===4?'全4問クリア！':done.size+' / 4 問クリア'):'次の故障　'+faults[level.faults[s.turn]]}</p>
    ${won && done.size===4?'<button id="op0" class="primary">救難作戦に挑む</button>':''}
    ${next?`<button id="nextMission" class="primary">問題${number(next.id)}へ進む</button>`:''}
    <p>今ターンのボンベ使用 ${s.room?1:0} 本　残り ${s.stock} 本<br>付け替え ${previous.moveCost} 回　残り ${s.moves} 回</p>
    ${tankNote()}
    ${won?'':rewindButton()}
    <button id="retry">再挑戦</button><button id="back">問題選択</button>`
}
function missingText(){
  return s.missing.map(k=>names[nodes.indexOf(k)]).join('・')+'に酸素が届きません。'
}
// Keep only the start of each visited turn. The graph cannot recover which
// route a player took, or when a previously consumed tank was used.
let checkpoints=[]
function checkpoint(){
  checkpoints.push({state:s,tankUse})
}
function returnPoint(){
  return checkpoints.findLast(p=>p.state.canWin && (s.confirmed || p.state.turn<s.turn))
}
function rewindButton(){
  const point=returnPoint()
  return point?`<button id="rewind" class="${s.canWin?'plain':'primary'}">↶ ターン${point.state.turn}に戻って選び直す</button>`:''
}
function rewind(){
  const point=returnPoint()
  if(!point) return
  checkpoints.length=point.state.turn
  s=point.state
  tankUse=point.tankUse
  previous=null
  show('',true)
  notice.textContent=`ターン${s.turn}の開始時に戻りました。ボンベ残り${s.stock}本、付け替え残り${s.moves}回。`
}
function blocked(){
  return !s.canWin && s.missing.length>0 && !s.stock
}
function cause(){
  const use=tankUse?`ボンベはターン${tankUse.turn}で${names[tankUse.room]}に使用済みです。`:''
  return use+(s.moves?'Aが停止中のため、どの配管でも少なくとも1室が孤立します。':
    `配管${'-XYZ'[s.installed]}は固定され、付け替えは残っていません。`)
}
function tips(){
  if(!s.canWin){
    const t=returnPoint()?.state.turn||1
    return [`ターン${t}まで戻ると、救援に間に合う選択が残っています。`,
      s.level===3?'最初に居住区をボンベで守り、後半は研究室と医務室をつないでみよう。':
      t===1?'最初の破断を配管で補い、Aが止まるまでボンベを残そう。':'研究室と医務室のどちらが孤立しても助け合える配管を探そう。']
  }
  if(s.level===4 && s.turn===1 && s.pipe>1) return ['次は中継区Aが止まり、居住区と研究室が同時に孤立します。','ボンベを次に残すため、今はBから居住区に酸素を送ろう。']
  if(s.spareBlocked) return ['Aが止まっているため、Aを通るZでは酸素を送れません。','XかYに替え、残った未供給室にボンベを配ろう。']
  if(s.level>1 && !s.pipe) return [level.hints[0],level.hints[1]||'Xは居住区、Yは研究室へ酸素を送れます。']
  const after=data.states[s.next.commit]
  if(!s.missing.length){
    if(!after.canWin) return ['今は全室を守れますが、このまま確定すると後の故障に対応できません。',level.hints.at(-1)]
    return [s.room?`${names[s.room]}の仮配分はこのターンだけ有効です。`:'3室とも配管でつながっています。ボンベは不要です。',
      s.turn===level.faults.length?'確定すると救援が到着します。':`次は${faults[level.faults[s.turn]]}。確定後に「次のターン」で進みます。`]
  }
  if(!s.stock) return [missingText()+'付け替えが使えます。','次の破断でも逆向きに酸素を送れる接続を探そう。']
  return [missingText()+'ボンベで守れるのは1ターンだけです。',s.level>=3?level.hints.at(-1):'未供給の部屋に仮配分し、3室に届いてから確定しよう。']
}
function guidance(){
  if(blocked()) return `<div class="guide blocked stack smallgap"><h2 class="danger">今の配管では復旧できません</h2>
    <p>${missingText()}${cause()}</p><div class="buttons">${rewindButton()}</div></div>`
  const choose=s.level>1 && (!s.pipe || s.spareBlocked || (s.missing.length && !s.stock))
  const target=choose?'pipe':s.missing.find(k=>s.next[k])||'commit'
  let title,guide,label
  if(choose){
    title='予備配管を選ぶ'
    guide=s.spareBlocked?'Aが停止中です。Aを通らない配管に替えよう。':
      s.level===3?'最初に確定した配管を3ターン使います。後半の破断も見て選ぼう。':
      s.level===4?(s.installed?'ボンベは使用済み。残り1回の付け替えで未供給室をつなごう。':'設置後に1回だけ付け替えられます。まず居住区を守ろう。'):
      'Aが止まり、居住区と研究室が孤立。まず配管で片方を救おう。'
    label='配管の候補を見る ↓'
  }else if(target!=='commit'){
    title=s.level===1?'居住区を救おう':'孤立した部屋を守る'
    guide=s.level===1?'図の × は破断、H ! は酸素が届かない居住区です。ボンベを仮配分してみよう。':
      missingText()+'ボンベは1問に1本。確定前なら取り消せます。'
    label=names[nodes.indexOf(target)]+'に仮配分'
  }else{
    title='3室に供給予定'
    guide=s.room?`${names[s.room]}にボンベを仮配分中。確定すると1本使います。`:'全室に配管で届きます。ボンベは不要です。'
    label='ターンを確定'
  }
  const step=s.level===1?(s.room?'2 / 2':'1 / 2'):s.level===2?(choose?'1 / 3':s.room?'3 / 3':'2 / 3'):''
  return `<div class="guide row"><div><strong class="mint">${step?'練習 '+step+'　':''}${title}</strong><p>${guide}</p></div>
    <button id="guide" class="${target==='commit'?'commit':'primary'}" data-target="${target}">${label}</button></div>`
}
function show(focus='',top=false){
  if(s.phase==='won' && !done.has(level.id)){ done.add(level.id); saveProgress() }
  const editing=s.phase==='plan'
  const advice=editing?tips():[]
  render(`<div class="row"><div><div class="kicker">MISSION ${number(s.level)}　/　${esc(level.difficulty)}</div>
    <h1 tabindex="-1">${esc(level.title)}　ターン ${s.turn} / ${level.faults.length}</h1></div>
    ${editing?'<div class="buttons"><button class="plain" id="retry">再挑戦</button><button class="plain" id="back">問題選択</button></div>':''}</div>
   ${editing?guidance():''}
   <div class="game"><section class="panel stack">
    <div class="row"><h2>基地の供給状況</h2><strong class="${s.missing.length?'danger':'mint'}">${3-s.missing.length} / 3 室　供給${editing?'予定':'済み'}</strong></div>
    <ol class="forecast">${level.faults.map((f,i)=>`<li ${i+1===s.turn?'aria-current="step"':''}>${i+1===s.turn?'現在 ':i+1<s.turn?'復旧済み ':''}${i+1}　${faults[f]}</li>`).join('')}</ol>
    ${board(s,level.faults[s.turn-1])}
    ${bloodTrace('Forecast · Incident.fault()',`故障番号 ${level.faults[s.turn-1]}（${faults[level.faults[s.turn-1]]}）。${s.room?names[s.room]+'へ1本'+(editing?'を仮配分':'使用'):'今回は配分なし'}。残量 ${s.stock} 本。can_win は${s.canWin?'成功できる経路あり':'成功できる経路なし'}。`)}
   </section>
   <section class="panel stack">${editing?plan():result()}
   ${editing?`<button id="hint" class="hint" aria-expanded="${hints>0}">${hints?'ヒントを閉じる':'ヒントを表示'}</button>
    ${advice.slice(0,hints).map(t=>'<p class="inset">'+esc(t)+'</p>').join('')}
    ${hints && hints<advice.length?'<button id="more">もう一つ見る</button>':''}`:''}</section></div>`,focus,top)
}
function start(opened=0){
  hints=opened
  s=data.states[level.startId]
  previous=tankUse=null
  checkpoints=[]
  checkpoint()
  notice.textContent=''
  show('',true)
}
function move(key){
  if(!s.next[key]) return
  previous=s
  s=data.states[s.next[key]]
  if(key==='commit' && s.room) tankUse={turn:s.turn,room:s.room}
  if(key==='advance') checkpoint()
  const released=previous.room&&!s.room
  let focus=key
  if(key==='commit') focus='result'
  else if(key==='advance') focus=''
  else if('HLM'.includes(key)) focus='undo'
  else if(key==='undo') focus=nodes[previous.room]
  else if(key==='reset') focus=s.level===1?'H':'XYZ'[Math.max(0,s.pipe-1)]
  show(focus,key==='advance')
  notice.textContent=s.confirmed?'':[
    released && key!=='advance'?(releaseText()||'仮配分を解除。'):'',
    s.room?names[s.room]+'に仮配分。確定後0本。':'',
    s.missing.length?missingText():'全室に供給予定。'
  ].join('')
}
let warning=null
function popup(loss){
  warning=loss?revision:null
  document.querySelector('#heading').textContent=loss?'未供給の部屋があります':'遊び方'
  document.querySelector('#detail').innerHTML=loss?
    '<p>'+missingText()+'このまま確定すると救援失敗です。</p>':
    '<p>毎ターン、居住区・研究室・医務室の3室を守ります。故障予定は最初からすべて確認できます。</p><p>酸素源Sにつながる部屋には配管で酸素が届きます。破断した線や停止中の中継区は通れません。</p><p>問題02からは双方向の予備配管を1本選びます。問題04では1回だけ付け替えられます。</p><p>ボンベは1問につき1本。未供給の1室を1ターンだけ守ります。確定前なら選び直せます。</p>'
  if(sim) document.querySelector('#detail').textContent=simHelp
  if(evac) document.querySelector('#detail').textContent=crewHelp
  if(sortie) document.querySelector('#detail').textContent=droneHelp
  document.querySelector('#accept').hidden=!loss
  document.querySelector('#close').textContent=loss?(blocked()?'盤面に戻る':'選び直す'):'閉じる'
  dialog.showModal()
}
document.querySelector('#help').onclick=()=>popup(false)
document.querySelector('#close').onclick=()=>dialog.close()
document.querySelector('#accept').onclick=()=>{
  if(dialog.open && warning===revision){
    dialog.close()
    move('commit')
  }
}
document.addEventListener('keydown',e=>{
  if(e.repeat && ['Enter',' '].includes(e.key)) e.preventDefault()
})
let lastKey=null
app.addEventListener('click',e=>{
  const btn=e.target.closest('button')
  if(!btn || btn.disabled || dialog.open) return
  const key=btn.id
  const action=btn.dataset.target||key
  // A tap on a different button can still have detail > 1 on touch screens.
  if(e.detail>1 && (action===lastKey || (lastKey==='commit' && action==='advance'))) return
  lastKey=action
  if(key==='erase'||key==='confirmErase'||key==='cancelErase'){
    if(key==='confirmErase' && confirming){
      dailyWins.clear()
      done.clear()
      medals.fill(0)
      crewRanks.fill(0)
      saveProgress()
    }
    confirming=key==='erase'
    return menu(confirming?'cancelErase':'erase')
  }
  confirming=false
  if(key==='rewind'||key==='rewindMobile') return rewind()
  if(key==='reload') return load()
  if(key==='back') return menu()
  if(sim || key==='simulate' || key==='daily') return simulateClick(key)
  if(key.startsWith('evac')){
    evac={m:key==='evacStart'?0:Number(key.slice(4)),path:'',pick:'',help:false}
    return crewScreen()
  }
  if(evac) return crewClick(key)
  if(key==='challenge') return launch(0)
  if(key.startsWith('op')) return launch(Number(key.slice(2)))
  if(sortie) return rescueClick(key)
  if(key==='learn'){ level=data.levels[0]; return start() }
  if(key==='guide'){
    const target=btn.dataset.target
    if(target==='pipe'){
      const pipe=document.getElementById([...'XYZ'].find(k=>s.next[k]))
      pipe.focus()
      pipe.scrollIntoView({block:'center'})
      return
    }
    if(target==='commit' && s.missing.length) return popup(true)
    if(target==='commit') return move(target)
    move(target)
    const guide=document.getElementById('guide')
    guide.focus()
    guide.scrollIntoView({block:'center'})
    return
  }
  if(key.startsWith('stage')){
    level=data.levels[Number(key.slice(5))-1]
    return start()
  }
  if(key==='nextMission'){
    level=nextMission()
    return start()
  }
  if(key==='retry') return start(hints)
  if(key==='hint'||key==='more'){
    hints=key==='more'?hints+1:hints?0:1
    show('hint')
    notice.textContent=tips()[hints-1]||''
    return
  }
  if(key==='commit' && s.missing.length) return popup(true)
  move(key)
})
async function load(){
  const id=++request
  render('<h1 class="error" tabindex="-1">問題データを読み込んでいます</h1>')
  const controller=new AbortController()
  const timer=setTimeout(()=>controller.abort(),10000)
  let message='問題データを読み込めません。接続を確認してください。'
  try{
    const embedded=document.querySelector('#puzzles')
    const response=embedded || await fetch('./station-'+build+'.json',{signal:controller.signal})
    if(!embedded && !response.ok) throw Error()
    message='問題データの版が一致しないか、内容が壊れています。'
    const game=embedded?JSON.parse(embedded.textContent):await response.json()
    validate(game,build)
    if(request!==id) return
    data=game
    restoreProgress()
    menu()
  }catch{
    if(request===id) render(`<section class="panel error stack"><h1 tabindex="-1">${message}</h1><button id="reload">再試行</button></section>`)
  }finally{ clearTimeout(timer) }
}
load()
