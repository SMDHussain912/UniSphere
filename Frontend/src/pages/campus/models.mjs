export const labs = [
  ['algorithms','Algorithm tower','Step through a sort and watch every swap.','#70ebff'],
  ['database','Data vault','Design tables, link keys and inspect SQL.','#b59bff'],
  ['systems','Cloud district','Build a request path and find its bottleneck.','#77efbd'],
  ['git','Branch station','Create commits, switch branches and merge a history.','#ffac74'],
  ['physics','Gravity park','Launch a projectile and land on the target.','#ff88ad'],
  ['mobile','Pocket studio','Design a phone screen and export a component.','#8aafff'],
  ['security','Shield HQ','Investigate sign-in alerts and protect accounts.','#5be2cf'],
  ['ml','Model foundry','Train a line on sample data and watch its error.','#efcc77'],
  ['duel','Code arena','Two players, one device. Predict JavaScript output.','#eb9fff'],
  ['career','Launch pad','Turn your work into a project case study.','#9de580']
]
export function steps(values){
  const a=values.slice(),log=[]
  for(let end=a.length-1;end>0;end--){
    let changed=false
    for(let j=0;j<end;j++){
      const swap=a[j]>a[j+1]
      log.push({values:a.slice(),j,swap})
      if(swap){[a[j],a[j+1]]=[a[j+1],a[j]];changed=true}
    }
    if(!changed)break
  }
  return [...log,{values:a,j:-1}]
}
export function schema(parent,child,field){
  const names=[parent,child,field].map(s=>s.trim().toLowerCase())
  if(names.some(s=>!/^[a-z][a-z0-9_]{0,29}$/.test(s)))throw Error('Use short identifiers starting with a letter.')
  const [a,b,f]=names
  if(a===b||f==='id')throw Error('Use two different table names and a field other than id.')
  return 'CREATE TABLE "'+a+'" (id INTEGER PRIMARY KEY, "'+f+'" TEXT NOT NULL);\nCREATE TABLE "'+b+'" (id INTEGER PRIMARY KEY, "'+a+'_id" INTEGER NOT NULL REFERENCES "'+a+'"(id));\n\nSELECT p."'+f+'", COUNT(c.id) AS total\nFROM "'+a+'" p LEFT JOIN "'+b+'" c ON c."'+a+'_id" = p.id\nGROUP BY p.id, p."'+f+'";'
}
export function network(rate,n,hit,down){
  const servers=n-Number(down)
  const requests=rate*(100-hit)/100
  const ok=rate<=servers*150&&requests<=180
  return {servers,requests,ok,cost:n*35+(hit?30:0)}
}
export function flight(v,angle,g){
  const a=angle*Math.PI/180,t=2*v*Math.sin(a)/g
  return Array.from({length:61},(_,i)=>{
    const s=t*i/60
    return [v*Math.cos(a)*s,Math.max(0,v*Math.sin(a)*s-g*s*s/2)]
  })
}
export const points=[[1,2],[2,5],[3,6],[4,9],[5,10]]
export function fit(m,b,rate){
  const errors=points.map(([x,y])=>m*x+b-y)
  const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
  const loss=mean(errors.map(e=>e*e))
  return {loss,m:m-2*rate*mean(errors.map((e,i)=>e*points[i][0])),b:b-2*rate*mean(errors)}
}
export function history(){
  const nodes=[{parents:[],branch:'main'}],heads={main:0,feature:0}
  return {nodes,heads,add(branch,merge=false){
    const target=heads[branch],other=heads[branch==='main'?'feature':'main']
    const seen=new Set()
    function visit(id){if(seen.has(id))return;seen.add(id);nodes[id].parents.forEach(visit)}
    visit(target)
    if(merge&&seen.has(other))return false
    heads[branch]=nodes.length
    nodes.push({branch,parents:merge?[target,other]:[target]})
    return true
  }}
}
export function question(round,offset){
  const a=2+(round+offset)%7,b=round%3+2
  return [
    ['['+a+', '+b+'].reduce((s,n) => s+n, 0)',a+b],
    [a+' % '+b,a%b],
    ['Array.from({length:'+a+'}, (_, i) => i).at(-1)',a-1],
    ['['+a+', '+b+'].map(n => n*2)[1]',2*b],
    ['Math.max('+a+', '+b+') ** 2',Math.max(a,b)**2]
  ][Math.floor(round/2)%5]
}
