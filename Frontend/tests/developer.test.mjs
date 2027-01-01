import test from 'node:test'
import assert from 'node:assert/strict'
import {tracks, inspect} from '../public/developer-models.mjs'

for(const track of tracks)track.goals.forEach(([title],i)=>{
  test(track.name+' · '+title,()=>{
    const defaults=track.knobs.map(k=>k[4])
    assert.equal(inspect(track,i,defaults).pass,false)
    assert.throws(()=>inspect(track,i,[NaN,0,0]))
    let solutions=0
    function walk(values){
      if(values.length===3){
        const result=inspect(track,i,values)
        assert.ok(result.metrics.every(Number.isFinite))
        if(result.pass)solutions++
        return
      }
      const [,min,max,step]=track.knobs[values.length]
      for(let n=min;n<=max;n+=step)walk([...values,n])
    }
    walk([])
    assert.ok(solutions>0)
  })
})
