// Compile only fixed, repository-owned programs. No player input reaches seed.
import {readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import {spawnSync,execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'

const base=readFileSync('src/lab.blood','utf8')
const branch='{ home(tank) } else { store(tank) }'
assert(base.includes(branch))
const expressions=['store(tank)','home(tank)','lab(tank)','clinic(tank)','home(tank) + lab(tank)']
const programs={}
copyFileSync('src/station.blood','build/station.blood')
for(const [a,left] of expressions.entries()) for(const [b,right] of expressions.entries()){
  const code=base.replace(branch,'{ '+left+' } else { '+right+' }')
  const id=''+a+b
  const file='build/response'+id+'.blood'
  writeFileSync(file,code)
  const snippet=code.slice(code.indexOf('fn response('),code.indexOf('\nfn test(')).trim()
  if(a===4 || b===4){
    const check=spawnSync('.tools/blood/seed',['check',file],{encoding:'utf8'})
    assert.equal(check.status,1)
    const output=check.stderr+check.stdout
    assert.match(output,/error\[E0802\]: linear value used more than once/)
    assert.doesNotMatch(output,/error\[(?!E0802)|panic|crash/i)
    programs[id]={snippet,error:'E0802'}
    continue
  }
  const binary='build/response'+id
  execFileSync('.tools/blood/seed',['build',file,'-o',binary],{stdio:'pipe'})
  const runs={}
  for(const row of execFileSync(binary,{encoding:'utf8'}).trim().split('\n')){
    const [pipe,trigger,damage,...step]=row.split(' ').map(Number)
    runs[""+pipe+trigger+damage]=step
  }
  programs[id]={snippet,runs}
}
writeFileSync('build/lab.json',JSON.stringify(programs))
