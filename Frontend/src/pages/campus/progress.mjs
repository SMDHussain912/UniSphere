// One UTC day per lab. -1 means unseen, 0 means a legacy completion
// without a date. Replaying an older save cannot erase newer progress.
export const paths = [
  ['Software engineer',[0,3,2,6],'systems'],
  ['Game developer',[0,4,8,3],'games'],
  ['App developer',[5,1,6,9],'mobile'],
  ['Web developer',[3,1,2,9],'web'],
  ['Data & AI',[1,0,7,9],'data'],
  ['Cloud engineer',[3,2,6,1],'cloud']
]
export const empty=()=>Array(10).fill(-1)
export function merge(a,b,today){
  const valid=x=>Number.isInteger(x)&&x>=0&&x<=today?x:-1
  return empty().map((_,i)=>Math.max(valid(a?.[i]),valid(b?.[i])))
}
export function readLegacy(done,log,today){
  return merge(empty(),empty().map((_,i)=>done?.[i]===true?0:-1),today)
    .map((v,i)=>v===0&&Number.isInteger(log?.[i])&&log[i]>0&&log[i]<=today?log[i]:v)
}
export function routeProgress(path,done){
  const todo=path[1].filter(i=>!done[i])
  return {remaining:todo.length,next:todo[0],earned:!todo.length}
}
