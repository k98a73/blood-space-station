import {nodes} from './contract-BUILD.mjs'
const points=[[144,120],[144,40],[144,200],[48,40],[240,40],[240,200]]
const links=[[0,1],[0,2],[1,3],[1,4],[2,5],[2,3],[4,5],[1,5]]
export const names=['酸素源','第1中継区','第2中継区','居住区','研究室','医務室']
export const pipes=['なし','B–H','L–M','A–M']
const labels={pipe:['mint','配管供給'],tank:['gold','ボンベ供給'],missing:['danger','未供給']}

function segment(a,b,flow,color,dash){
  const [x,y]=a, [u,v]=b
  const angle=Math.atan2(v-y,u-x)*180/Math.PI+(flow<0?180:0)
  return `<path d="M${x} ${y}L${u} ${v}" stroke="${color}" stroke-width="3" stroke-dasharray="${dash}"/>`+
    (flow?`<path transform="translate(${(x+u)/2} ${(y+v)/2}) rotate(${angle})" d="M-5 -6L5 0L-5 6" fill="none" stroke="${color}" stroke-width="3"/>`:'')
}

export function board(s,fault){
  let svg='', rows=''
  const used=new Set()
  for(let i=3;i<=5;i++){
    const status=s.rooms[nodes[i]]
    const [color,title]=labels[status]
    const path=[]
    if(status==='pipe'){
      for(let n=i;n!==0;n=s.parent[n]){
        used.add(n)
        path.unshift(nodes[n])
      }
      path.unshift('S')
    }
    const reason=path.length?path.join(' → '):status==='tank'?(s.confirmed?'1本使用':'1本を仮配分'):'供給経路なし'
    rows+=`<div class="room"><strong>${nodes[i]}　${names[i]}</strong><b class="${color}">${title}</b><span class="muted">${reason}</span></div>`
  }
  links.forEach(([a,b],i)=>{
    const spare=i>=5
    if(spare && i!==s.pipe+4) return
    const broken=!spare && i+1===fault
    const blocked=broken || fault>=6 && (a===fault-5 || b===fault-5)
    const flow=used.has(b)&&s.parent[b]===a?1:used.has(a)&&s.parent[a]===b?-1:0
    const color=blocked?'var(--boundary)':spare?'var(--spare)':flow?'var(--primary)':'var(--boundary)'
    const draw=(u,v)=>segment(u,v,flow,color,blocked?'3 5':spare?'9 4':'none')
    if(i===5) svg+=draw(points[a],[48,200])+draw([48,200],points[b])
    else svg+=draw(points[a],points[b])
    const [x,y]=points[a], [u,v]=points[b]
    if(broken) svg+=`<g transform="translate(${(x+u)/2} ${(y+v)/2})"><circle r="12" fill="var(--canvas)"/><path d="M-5 -5L5 5M5 -5L-5 5" stroke="var(--fault)" stroke-width="3"/></g>`
    if(spare) svg+=`<text x="${[24,264,208][i-5]}" y="${[160,128,112][i-5]}" fill="var(--spare)">${'XYZ'[i-5]}</text>`
  })
  points.forEach(([x,y],i)=>{
    const stop=fault>=6 && i===fault-5
    const status=s.rooms[nodes[i]]
    const color=stop||status==='missing'?'fault':status==='tank'?'tank':s.parent[i]<0?'boundary':'primary'
    svg+=`<g transform="translate(${x} ${y})"><rect x="-24" y="-24" width="48" height="48" rx="8" stroke="var(--${color})" stroke-width="2" fill="var(--surface)"/>
    <text y="5" fill="var(--${color})">${nodes[i]}${stop?' ×':status==='missing'?' !':''}</text></g>`
  })
  return `<div class="map"><svg aria-hidden="true" viewBox="0 0 288 240">${svg}</svg>
    <div class="label legend"><span>S 酸素源</span><span>A・B 中継区</span><span class="danger">× 故障</span>
    ${s.pipe?`<span class="violet">${'-XYZ'[s.pipe]} 予備配管 ${pipes[s.pipe]}</span>`:''}</div></div>
    <div>${rows}</div>`
}
