import test from 'node:test'
import assert from 'node:assert/strict'
import {paths,empty,merge,readLegacy,routeProgress} from '../src/pages/campus/progress.mjs'

test('old completions retain rank without invented visit dates',()=>{
  const migrated=readLegacy([true,false,true,true],{0:100,1:100,3:101},100)
  assert.equal(migrated.join(','),'100,-1,0,0,-1,-1,-1,-1,-1,-1')
})
test('merging visits is monotone, idempotent and order independent',()=>{
  const a=[40,60,-1,20],b=[50,42,90,-1]
  const m=merge(a,b,100)
  assert.equal(m.join(','),'50,60,90,20,-1,-1,-1,-1,-1,-1')
  assert.equal(merge(m,m,100).join(','),m.join(','))
  assert.equal(merge(b,a,100).join(','),m.join(','))
  assert.equal(merge([101,1.2,'2',true],[],100).join(','),empty().join(','))
})
test('all paths use distinct existing labs and share completed nodes',()=>{
  const ids=new Set()
  for(const p of paths){
    assert.equal(new Set(p[1]).size,4)
    for(const i of p[1])ids.add(i)
    const done=empty().map(()=>false)
    for(const i of p[1]){
      assert.equal(routeProgress(p,done).next,i)
      done[i]=true
    }
    assert.ok(routeProgress(p,done).earned)
  }
  assert.equal([...ids].sort().join(','),'0,1,2,3,4,5,6,7,8,9')
  assert.equal(routeProgress(paths[3],[false,false,false,true]).remaining,3)
})
