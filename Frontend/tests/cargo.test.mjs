import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cargoLevels, runCargo} from '../public/orbit/cargo.js'
import {pilotRank} from '../public/orbit/rules.js'

const solutions=[
  'c.append(a.pop())',
  'a.reverse()',
  'for i in range(4):\n    b.append(a.pop())',
  'c.append(a.pop(0))',
  'for i in range(3):\n    b.append(a.pop(0))',
  'for i in range(2):\n    b.append(a.pop())\n    c.append(a.pop())',
  'for i in range(2):\n    c.append(a.pop(0))\n    a.append(b.pop(0))\n    b.append(c.pop(0))',
  'for i in range(4):\n    c.append(a.pop(0))\n    c.append(b.pop(0))'
]
test('all dispatches have solutions and preserve the cargo at every step',()=>{
  assert.equal(cargoLevels.length,solutions.length)
  for(const [i,l] of cargoLevels.entries()){
    assert.equal(runCargo(l,l.starter).won,false)
    const result=runCargo(l,solutions[i])
    assert.equal(result.won,true,l.name)
    assert.deepEqual(result.frames.at(-1).bays,l.target)
    const contents=bays=>[...bays.join('')].sort()
    for(const frame of result.frames)assert.deepEqual(contents(frame.bays),contents(l.start))
  }
  assert.equal(pilotRank(Array(8).fill(3),Array(4).fill(true),Array(8).fill(true)).xp,600)
})
test('invalid commands produce feedback without executing arbitrary Python',()=>{
  for(const code of [null,[],{},'a'.repeat(801),'while True:', 'a.clear()', 'for i in range(9):\n    a.reverse()','    a.reverse()', 'for i in range(2):\na.reverse()', 'a.append(c.pop())','b.append(a.pop(-1))']){
    const result=runCargo(cargoLevels[6],code)
    assert.equal(result.won,false)
    assert.ok(result.error)
  }
  const failed=runCargo(cargoLevels[2],'for i in range(5):\n    b.append(a.pop())')
  assert.equal(failed.line,2)
  assert.equal(failed.frames.length,5)
  assert.equal(failed.won,false)
  assert.equal(runCargo(cargoLevels[1],'a.reverse()\na.reverse()').won,false)
})
