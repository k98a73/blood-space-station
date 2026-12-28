// Compile only fixed, repository-owned programs. No player input reaches Blood.
import {readFileSync,writeFileSync,copyFileSync,mkdirSync} from 'node:fs'
import {spawnSync,execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'

const cwd='build/policies'
mkdirSync(cwd,{recursive:true})
for(const file of ['common.blood','station.blood','package.blood'])
  copyFileSync('src/'+file,cwd+'/'+file)
const base=readFileSync('src/lab.blood','utf8')
const branch='{ home(move tank) } else { store(move tank) }'
assert(base.includes(branch))
const helpers=base.slice(0,base.indexOf('pub fn response('))
const template=base.slice(helpers.length)
const expressions=['store(move tank)','home(move tank)','lab(move tank)','clinic(move tank)','home(move tank) + lab(move tank)']
const programs={}
const valid=[]
const calls=[]
const source=cwd+'/main.blood'
function reject(program, diagnostic) {
  assert.notEqual(program, base)
  writeFileSync(source,program+'\npub fn main() -> u8 { provide { std.sys.Host } { simulation() } }\n')
  const check=spawnSync('blood',['check'],{cwd,encoding:'utf8'})
  const output=check.stderr+check.stdout
  assert.equal(check.status,1,output)
  assert.match(output,diagnostic)
  assert.doesNotMatch(output,/panic|crash|internal compiler error/i)
}

// Keep these compiler experiments separate from the browser's 25 policies.
reject(base.replace(branch, '{ 0 } else { store(move tank) }'),
  /linear_not_consumed: linear value .tank./)
reject(base.replace('provide { Incident.Simulator } { response(trigger, damage) }', 'response(trigger, damage)'),
  /service_wiring: .*Incident/)
console.log('linear_not_consumed and service_wiring confirmed')

for(const [a,left] of expressions.entries()) for(const [b,right] of expressions.entries()){
  const code=template.replace(branch,'{ '+left+' } else { '+right+' }')
  const id=''+a+b
  const snippet=code.slice(0,code.indexOf('\npub fn trial(')).trim()
  writeFileSync('build/response'+id+'.blood',helpers+code)
  if(a===4 || b===4){
    reject(helpers+code, /use_after_move: use of moved value .tank./)
    programs[id]={snippet,error:'use_after_move'}
    continue
  }
  valid.push(code.replace(/\b(response|trial|simulation)\(/g,'$1_'+id+'('))
  calls.push('        print_str("@'+id+'\\n")\n        let _ = simulation_'+id+'()')
  programs[id]={snippet,runs:{}}
}
// Compile the valid functions together. Only their names differ from the snippets.
writeFileSync(source,helpers+valid.join('\n')+`
pub fn main() {
    provide { std.sys.Host } {
${calls.join('\n')}
    }
}
`)
execFileSync('blood',['build','--dev','-o','../policies-bin'],{cwd,stdio:'inherit'})
let runs
for(const row of execFileSync('build/policies-bin',{encoding:'utf8'}).trim().split('\n')){
  if(row.startsWith('@')){ runs=programs[row.slice(1)].runs; continue }
  const [pipe,trigger,damage,...step]=row.split(' ').map(Number)
  runs[''+pipe+trigger+damage]=step
}
console.log('use_after_move confirmed for all 9 invalid programs')
writeFileSync('build/lab.json',JSON.stringify(programs))
