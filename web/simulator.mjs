import {faults,nodes,drillDate} from './contract-BUILD.mjs'
import {board,names,pipes} from './board-BUILD.mjs'

const incidents=[3,4,5,6,7]
const incidentName=f=>faults[f]||'正常'
const commands=['保管','H 居住区','L 研究室','M 医務室','H＋L 二重使用']
const routeLabel=n=>n?'XYZ'[n-1]+' '+pipes[n]:'なし'
const initialPlan=trigger=>({pipe:1,trigger,yes:0,no:0})
export const simHelp='1件ずつ独立した故障を試します。配管は1本。条件に一致したら上の命令、それ以外では下の命令だけが動きます。孤立した部屋にだけボンベを送り、全室に届くときは保管。各試験はボンベ1本から始まります。A案をB案にコピーし、設定を変えて結果を比べましょう。'
export function newSim(daily){
  const {date,events}=drillDate(Date.now())
  const cases=daily?events:[6,7,3,4,5,0]
  return {date:daily?date:'',cases,fault:cases[0],active:0,inspect:false,
    plans:[initialPlan(cases[0]),initialPlan(cases[0])],submitted:false}
}

function evaluatePlan(programs,plan,cases){
  const {pipe,trigger,yes,no}=plan
  const program=programs[''+yes+no]
  const results=cases.map(f=>{
    if(program.error) return {pass:false,text:'型エラー use_after_move'}
    const [room,missing,wasted,pass,...parent]=program.runs[''+pipe+trigger+f]
    const reasons=[]
    if(missing) reasons.push([...String(missing)].map(n=>names[n]).join('・')+'が未供給')
    if(wasted) reasons.push(names[room]+'は配管で供給済み')
    const text=pass?(room?names[room]+'に1本':'全室に配管・保管'):reasons.join('／')
    return {pass,text,room,parent}
  })
  return {program,results,count:results.filter(r=>r.pass).length}
}

export function simAction(sim,key,programs){
  const plan=sim.plans[sim.active]
  if(key==='inspect') sim.inspect=!sim.inspect
  else if(key==='fork'){
    sim.plans[1]={...sim.plans[0]}
    sim.active=1
  }else if(key==='submitDay'){
    sim.submitted=true
    return evaluatePlan(programs,plan,sim.cases).count===sim.cases.length
  }else{
    const [,field,value]=key.match(/^sim-(active|pipe|trigger|yes|no|fault)-(\d)$/)
    if(field==='fault'||field==='active') sim[field]=Number(value)
    else plan[field]=Number(value)
  }
  if(!key.startsWith('sim-fault') && key!=='inspect') sim.submitted=false
  return false
}

function simChoice(field,current,values,label,title){
  return `<div class="choices" role="group" aria-label="${title}">${values.map(n=>
    `<button id="sim-${field}-${n}" aria-pressed="${current===n}">${current===n?'✓ ':''}${label(n)}</button>`).join('')}</div>`
}

export function simView(sim,programs){
  const {fault,active,plans,cases,date,submitted}=sim
  const {pipe,trigger,yes,no}=plans[active]
  const comparison=plans.map(p=>evaluatePlan(programs,p,cases))
  const {program,results,count}=comparison[active]
  const result=results[cases.indexOf(fault)]
  const {parent,room}=result
  const rooms=parent && Object.fromEntries([3,4,5].map(n=>[nodes[n],parent[n]>=0?'pipe':room===n?'tank':'missing']))
  const branch=fault===trigger?'一致':'それ以外'
  const action=commands[fault===trigger?yes:no]
  const status=program.error?'use_after_move　1本のボンベを同じ分岐で2回使っています。HかLの片方を選び直してください。':
    incidentName(fault)+' → '+branch+' → '+action+'。'+result.text
  const cleared=count===cases.length
  const report=date && submitted?(cleared?'全試験合格！ この日の任務を達成しました。':'未達成。×の故障を選んで作戦を見直しましょう。'):''
  const labels=['A案','B案']
  const matrix=cases.map((f,i)=>`<div class="trial inset" ${fault===f?'aria-current="true"':''}>
    <button id="sim-fault-${f}" aria-pressed="${fault===f}">${fault===f?'✓ ':''}${incidentName(f)}</button>
    ${comparison.map(({results:r},j)=>`<span class="${r[i].pass?'mint':'danger'}">${labels[j]} ${r[i].pass?'○':'×'} ${r[i].text}</span>`).join('')}</div>`).join('')
  const trace=program.error?'型検査で停止。故障の発生前に、両方の枝を検査します。':
    `型検査通過。Incident.Simulator が ${fault}（${incidentName(fault)}）を返します。trigger = ${trigger} なので${branch}の枝を実行。ボンベは1本から${room?0:1}本へ。`
  const code=program.snippet.replaceAll('&','&amp;').replaceAll('<','&lt;')
  const html=`<div class="row"><div><div class="kicker">BLOOD　/　${date||'SIMULATOR'}</div>
    <h1 tabindex="-1">${date?'デイリーチャレンジ':'故障シミュレーター'}</h1></div><button id="back">問題選択</button></div>
    <div class="guide"><p>${date?'1つの案で全試験に合格しよう。日本時間の午前0時以降に開き直すと更新。':'自由実験です。A案をB案にコピーし、片方だけ変えて比べよう。6件すべてに合格する必要はありません。'} 各試験は独立です。孤立した部屋にだけ1本送り、不要なら保管します。</p></div>
    <div class="game sim"><section class="panel stack">
    <h2 id="trials" tabindex="-1">作戦の分岐比較</h2><button id="seeEditor" class="jump">作戦を編集 ↓</button>
    <p>故障を選ぶと、その試験の経路を表示します。</p>
    <div class="row">${comparison.map((c,i)=>`<strong>${labels[i]}　${c.count} / ${cases.length} 合格</strong>`).join('')}</div>
    <div class="stack smallgap">${matrix}</div>
    <h2>${labels[active]}　${incidentName(fault)}</h2>
    <strong class="${result.pass?'mint':'danger'}">${status}</strong>
    ${parent?board({parent,rooms,pipe,confirmed:true},fault):''}
    </section>
    <section class="panel stack"><h2 id="editor" tabindex="-1">${labels[active]}を編集中</h2>
    ${simChoice('active',active,[0,1],n=>labels[n],'編集する案')}
    <button id="fork" class="plain">A案をB案にコピーして編集</button>
    <h3>① 予備配管</h3>
    ${simChoice('pipe',pipe,date?[1,2,3]:[0,1,2,3],routeLabel,'予備配管')}
    <h3>② 条件にする故障</h3>
    ${simChoice('trigger',trigger,date?cases:incidents,incidentName,'条件にする故障')}
    <h3>一致したら</h3>
    ${simChoice('yes',yes,[0,1,2,3,4],n=>commands[n],'一致した場合のボンベ')}
    <h3>③ それ以外なら</h3>
    ${simChoice('no',no,[0,1,2,3,4],n=>commands[n],'それ以外のボンベ')}
    <div class="inset"><strong>${labels[active]}　${count} / ${cases.length} 合格</strong><p>${status}</p></div>
    ${date?`<button class="commit" id="submitDay">${labels[active]}で判定する</button>
      <strong class="${cleared?'mint':'danger'}">${report}</strong>`:''}
    <button id="inspect" aria-expanded="${sim.inspect}">Bloodインスペクター ${sim.inspect?'−':'＋'}</button>
    ${sim.inspect?`<div class="stack smallgap"><p>${trace}</p><pre><code>${code}</code></pre>
      <p>linear struct のボンベを move で渡すと、その枝ではもう渡せません。home は居住区、lab は研究室、clinic は医務室、store は保管です。</p>
      <p>anomalyco/blood v0.0.25 でビルド時に検査した関数と結果です。数値は故障の識別番号です。</p></div>`:''}
    <button id="seeTrials" class="jump">試験結果へ ↑</button>
    </section></div>`
  return {html,status:[report,status].filter(Boolean).join(" ")}
}
