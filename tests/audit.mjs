import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'

const lab = JSON.parse(readFileSync('build/lab.json', 'utf8'))
const policies = Object.values(lab)
  .filter(policy => policy.runs)
const rows = execFileSync('build/play', ['audit'], {encoding: 'utf8'}).trim().split('\n')
const faults = [0, 3, 4, 5, 6, 7]
assert.equal(policies.length, 16)
assert.equal(rows.length, 24)
console.log('pipe  best fixed  adaptive')
for (const [pipe, name] of ['none', 'X', 'Y', 'Z'].entries()) {
  const scores = policies.flatMap(({runs}) => faults.slice(1).map(trigger =>
    faults.reduce((sum, fault) => sum + runs[`${pipe}${trigger}${fault}`][3], 0)))
  const best = Math.max(...scores)
  let passed = 0
  for (const [index, fault] of faults.entries()) {
    const row = rows[pipe * faults.length + index]
    // The store/store policy reports every isolated room, before allocation.
    const isolated = lab['00'].runs['' + pipe + 3 + fault][1]
    const room = isolated < 10 ? isolated : 0
    const missing = isolated < 10 ? 0 : isolated
    assert.equal(row, [pipe, fault, room, Number(!room), missing].join(' '))
    if (!missing) passed++
  }
  assert.deepEqual([best, passed], [[3, 5], [3, 6], [5, 6], [4, 5]][pipe])
  console.log(`${name.padEnd(6)}${best}/6         ${passed}/6`)
}
