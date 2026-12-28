import {validate, faults, nodes, reasons} from './contract-BUILD.mjs'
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
  app.innerHTML=html
  if(top) window.scrollTo(0,0)
  const target=document.getElementById(focus)||app.querySelector('h1')
  target.focus({preventScroll:top})
  if(top && target.getBoundingClientRect().bottom>innerHeight) target.scrollIntoView({block:'center'})
}
function menu(){
  const last=level?.id
  s=previous=level=tankUse=null
  notice.textContent=''
  render(`<section class="hero">
    <div class="kicker">ORBITAL RESCUE</div>
    <h1 tabindex="-1">酸素供給を維持せよ</h1>
    <p>救援まで、3つの部屋に酸素を届けよう。<br>使えるボンベは、たった1本。</p>
  </section>
  <div class="row intro"><h2>ミッション選択</h2>
    <div class="label"><span class="ticks" aria-hidden="true">${data.levels.map(l=>`<i class="${done.has(l.id)?'done':''}"></i>`).join('')}</span>${done.size} / 4 クリア</div>
  </div>
  <div class="menu">${data.levels.map((l,i)=>`
    <button class="mission" id="stage${l.id}" style="--accent:var(--${['primary','action','tank','spare'][i]})">
      <span class="icon"><svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${icons[i]}</svg></span>
      <span><span class="num">MISSION ${number(l.id)}${done.has(l.id)?'　✓ 済':''}</span>
      <strong>${esc(l.title)}</strong><span class="muted">${esc(l.difficulty)}　·　${l.faults.length} ターン</span></span>
      <span class="arrow" aria-hidden="true">→</span>
    </button>`).join('')}</div>`,last?'stage'+last:'',true)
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
     ${['X','Y','Z'].map((k,i)=>control(k,k+'　'+pipes[i+1],k==='Z'&&level.faults[s.turn-1]===6?'A停止中':'')).join('')}
     ${s.spareBlocked?'<p class="danger">A停止中のためZは通れません。</p>':''}
     ${s.moveCost?'<p class="violet">確定時に付け替えを1回使います。</p>':''}
     </div><hr>`}
   <div class="stack smallgap"><h3>ボンベ　残り ${s.stock} 本</h3>
     ${tankNote()}
     ${reserve?`<p class="gold">${names[s.room]}に仮配分中　確定後 0 本</p>
      <button id="undo">配分を取り消す</button>${s.level>1?'<p>配管変更で仮配分を解除します。</p>':''}`:
      ['H','L','M'].map((k,i)=>control(k,k+'　'+names[i+3],s.next[k]?'配分する':'')).join('')}
   </div>
   <div class="stack smallgap">
   ${s.next.commit?'':'<p>'+reasons.choosePipe+'</p>'}
   <button class="commit" id="commit" ${s.next.commit?'':'disabled'}>ターンを確定</button>
   <button class="plain" id="reset" ${s.next.reset?'':'disabled'}>仮選択をリセット</button></div>`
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
    ${next?`<button id="nextMission" class="primary">問題${number(next.id)}へ進む</button>`:''}
    <p>今ターンのボンベ使用 ${s.room?1:0} 本　残り ${s.stock} 本<br>付け替え ${previous.moveCost} 回　残り ${s.moves} 回</p>
    ${tankNote()}
    <button id="retry">再挑戦</button><button id="back">問題選択</button>`
}
function missingText(){
  return s.missing.map(k=>names[nodes.indexOf(k)]).join('・')+'に酸素が届きません。'
}
function show(focus='',top=false){
  if(s.phase==='won') done.add(level.id)
  const editing=s.phase==='plan'
  render(`<div class="row"><div><div class="kicker">MISSION ${number(s.level)}　/　${esc(level.difficulty)}</div>
    <h1 tabindex="-1">${esc(level.title)}　ターン ${s.turn} / ${level.faults.length}</h1></div>
    ${editing?'<div class="buttons"><button class="plain" id="retry">再挑戦</button><button class="plain" id="back">問題選択</button></div>':''}</div>
   <div class="game"><section class="panel stack">
    <div class="row"><h2>基地の供給状況</h2><strong class="${s.missing.length?'danger':'mint'}">${3-s.missing.length} / 3 室　供給${editing?'予定':'済み'}</strong></div>
    <ol class="forecast">${level.faults.map((f,i)=>`<li ${i+1===s.turn?'aria-current="step"':''}>${i+1===s.turn?'現在 ':i+1<s.turn?'復旧済み ':''}${i+1}　${faults[f]}</li>`).join('')}</ol>
    ${board(s,level.faults[s.turn-1])}
   </section>
   <section class="panel stack">${editing?plan():result()}
   ${editing?`<button id="hint" class="hint" aria-expanded="${hints>0}">${hints?'ヒントを閉じる':'ヒントを表示'}</button>
    ${level.hints.slice(0,hints).map(t=>'<p class="inset">'+esc(t)+'</p>').join('')}
    ${hints && hints<level.hints.length?'<button id="more">もう一つ見る</button>':''}`:''}</section></div>`,focus,top)
}
function start(){
  hints=0
  s=data.states[level.startId]
  previous=tankUse=null
  notice.textContent=''
  show('',true)
}
function move(key){
  if(!s.next[key]) return
  previous=s
  s=data.states[s.next[key]]
  if(key==='commit' && s.room) tankUse={turn:s.turn,room:s.room}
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
  document.querySelector('#accept').hidden=!loss
  document.querySelector('#close').textContent=loss?'選び直す':'閉じる'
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
  // A tap on a different button can still have detail > 1 on touch screens.
  if(e.detail>1 && (key===lastKey || (lastKey==='commit' && key==='advance'))) return
  lastKey=key
  if(key==='reload') return load()
  if(key.startsWith('stage')){
    level=data.levels[Number(key.slice(5))-1]
    return start()
  }
  if(key==='nextMission'){
    level=nextMission()
    return start()
  }
  if(key==='back') return menu()
  if(key==='retry') return start()
  if(key==='hint'||key==='more'){
    hints=key==='more'?hints+1:hints?0:1
    show('hint')
    notice.textContent=level.hints[hints-1]||''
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
    menu()
  }catch{
    if(request===id) render(`<section class="panel error stack"><h1 tabindex="-1">${message}</h1><button id="reload">再試行</button></section>`)
  }finally{ clearTimeout(timer) }
}
load()
