/* global module */
// Coordinates are column, row. North is zero. Every instruction produces one frame.
const moves = { F:'Forward', L:'Left', R:'Right', D:'Forward ×2', T:'Forward ×3' }
const vectors = [[0,-1],[1,0],[0,1],[-1,0]]
const missions = [
  ['First light', 'Collect both crystals and stop at the beacon. Each forward step crosses one tile.', [1,3,1], [5,3], [[2,3],[4,3]], [[3,2],[5,4]], 4, 'F'],
  ['Change of course', 'A turn rotates the ship in place. Left and right follow the nose of your ship.', [1,5,1], [4,2], [[3,5],[4,3]], [[3,4],[5,5],[2,2]], 7, 'FLR'],
  ['The switchback', 'Face north, then thread the gap between two asteroid belts.', [1,5,0], [5,1], [[1,3],[5,3]], [[1,2],[2,2],[3,2],[4,2],[2,4],[3,4],[4,4],[5,4]], 10, 'FLR'],
  ['Twin engines', 'Forward ×2 acts like a loop. It takes two steps but costs one program slot.', [0,4,1], [6,2], [[2,4],[4,4],[4,2]], [[3,3],[5,3],[5,4],[3,2]], 6, 'FLRD'],
  ['Return signal', 'Reach the far crystal, turn around and return to the beacon.', [1,3,1], [0,3], [[3,3],[5,3]], [[3,2],[3,4],[6,3]], 7, 'FLRD'],
  ['Slingshot', 'Use three-step loops for long stretches. A loop checks every tile along the way.', [0,6,0], [6,0], [[0,3],[3,3],[6,3]], [[0,2],[1,4],[3,2],[4,4],[5,2]], 6, 'FLRDT'],
  ['Spiral station', 'Collect crystals along the perimeter before docking in the center.', [0,0,1], [3,3], [[6,0],[6,6],[0,6],[0,3]], [[1,1],[3,1],[5,1],[5,4],[2,5],[1,4],[2,2]], 12, 'FLRDT'],
  ['Last transmission', 'Combine turns and loops to weave through the last field. Finish on the gold beacon.', [0,6,0], [6,0], [[0,4],[3,4],[3,2],[6,2]], [[0,3],[1,5],[2,3],[4,4],[3,1],[5,3],[5,1],[6,4]], 9, 'FLRDT']
].map(([name,brief,start,goal,stars,rocks,par,keys])=>({name,brief,start,goal,stars,rocks,par,keys}))
const same = (a,b) => a[0] === b[0] && a[1] === b[1]
function trace(level, code) {
  let [x,y,d] = level.start, remaining = level.stars
  const frames = [{x,y,d,remaining,pc:-1}]
  for (let pc=0; pc<code.length; pc++) {
    const op = code[pc]
    if (!level.keys.includes(op)) throw Error('Unknown instruction')
    const count = op==='D' ? 2 : op==='T' ? 3 : 1
    for (let step=0; step<count; step++) {
      if (op==='R' || op==='L') d += op==='R' ? 1 : -1
      else {
        const [dx,dy] = vectors[(d%4+4)%4]
        const next = [x+dx,y+dy]
        const failure = next.some(n=>n<0||n>6) ? 'Left the grid' :
          level.rocks.some(p=>same(p,next)) ? 'Asteroid in the way' : ''
        if (failure) return {frames,pc,reason:failure+' at instruction '+(pc+1)+'. Try a turn before this step.'}
        ;[x,y] = next
      }
      const before = remaining.length
      remaining = remaining.filter(p=>!same(p,[x,y]))
      frames.push({x,y,d,remaining,pc,pickup:remaining.length<before})
    }
  }
  const reason = remaining.length ? 'Collect every crystal before docking.' :
    !same(level.goal,[x,y]) ? 'Crystals collected! Finish on the gold beacon.' : ''
  return {frames,reason,won:!reason}
}
function starsFor(level,size) {
  return size<=level.par ? 3 : size<=level.par+3 ? 2 : 1
}
function readProgress(raw) {
  let list
  try { list=JSON.parse(raw) } catch { list=[] }
  return missions.map((_,i)=>[1,2,3].includes(list?.[i])?list[i]:0)
}


// Search the flight graph by instruction count. Repeated moves cost one slot,
// but must collect crystals and avoid obstacles on every intermediate tile.
function route(level, frame) {
  const {x,y,d,remaining} = frame
  const tile = ([a,b]) => a+7*b
  const goal = tile(level.goal)
  const blocked = new Set(level.rocks.map(tile))
  const bits = new Map(remaining.map((p,i)=>[tile(p),1<<i]))
  const queue = [[x,y,(d%4+4)%4,(1<<remaining.length)-1,'']]
  const visited = new Set()
  for(let i=0;i<queue.length;i++){
    const [a,b,f,mask,path]=queue[i]
    const here=a+b*7
    if(!mask && here===goal)return path
    const key=(mask*49+here)*4+f
    if(visited.has(key))continue
    visited.add(key)
    const [dx,dy]=vectors[f]
    let left=mask
    for(let n=1;n<=3;n++){
      const op='FDT'[n-1]
      if(!level.keys.includes(op))break
      const col=a+n*dx, row=b+n*dy, next=col+row*7
      if(col<0||col>6||row<0||row>6||blocked.has(next))break
      left &= ~(bits.get(next)||0)
      queue.push([col,row,f,left,path+op])
    }
    if(level.keys.includes('L'))queue.push([a,b,(f+3)%4,mask,path+'L'])
    if(level.keys.includes('R'))queue.push([a,b,(f+1)%4,mask,path+'R'])
  }
  return null
}

// Use a UTC day number so the puzzle is identical across devices.
function dailyMission(day) {
  let seed=day
  function random(n){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return Math.floor(seed/4294967296*n)
  }
  const cells=Array.from({length:49},(_,i)=>[i%7,Math.floor(i/7)])
  const take=()=>cells.splice(random(cells.length),1)[0]
  const level={
    name:'Daily orbit',brief:'Collect three crystals and dock in as few instructions as possible.',
    keys:'FLRDT',start:[...take(),random(4)],goal:take(),stars:[take(),take(),take()],
    rocks:Array.from({length:9},take),day
  }
  // Remove obstacles until a solution fits the program limit.
  while(true){
    const path=route(level,trace(level,'').frames[0])
    if(path && path.length<=32){level.par=path.length;return level}
    if(!level.rocks.length)throw Error('Invalid daily mission')
    level.rocks.pop()
  }
}

function updateDaily(previous,day,stars) {
  if(previous?.day===day)return {...previous,stars:Math.max(stars,previous.stars)}
  if(previous?.day>day)return previous
  return {day,stars,streak:previous?.day===day-1?previous.streak+1:1}
}


// Each repair has three possible expressions. Only these functions run.
// Player selections never enter a JS evaluator.
const sectors = [
  {
    name:'Solar Relay', planet:'javascript', badge:'Signal keeper',
    brief:'Restore the relay. Return the number of days that reached the target, including exact matches.',
    signature:'function countDays(days, target)',
    lines:['  let count = ', '  for (const day of days) {\n    if (', ') count += ', '\n  }\n  return count'],
    slots:[['1','0','days.length'],['day > target','day < target','day >= target'],['1','day','target']],
    checks:[[[[],10],0],[[[10,9,11],10],2],[[[3,3,3],3],3],[[[0,2,0],1],1]],
    simulate([a,b,c],days,target){
      let count=[1,0,days.length][a]
      for(const day of days)if([day>target,day<target,day>=target][b])count+=[1,day,target][c]
      return count
    },
    tip:'Trace the counter before the first iteration. How much should a qualifying day add?',
    link:'challenges/study-days'
  },
  {
    name:'Cargo Sentinel', planet:'nodejs', badge:'Cargo master',
    brief:'Repair the manifest. Each pair contains a unit price and quantity. Return the total cost of all items.',
    signature:'function cargo(items)',
    lines:['  let cost = ', '  for (const [price, qty] of items) {\n    cost ', ' price ', ' qty\n  }\n  return cost'],
    slots:[['items.length','10','0'],['+=','=', '-='],['+','*','-']],
    checks:[[[[]],0],[[[[3,2]]],6],[[[[4,2],[5,3]]],23],[[[[12,0],[1,1]]],1]],
    simulate([a,b,c],items){
      let cost=[items.length,10,0][a]
      for(const [price,qty] of items){
        const n=[price+qty,price*qty,price-qty][c]
        cost=[cost+n,n,cost-n][b]
      }
      return cost
    },
    tip:'Calculate one line at a time. Does the second line preserve the value of the first?',
    link:'challenges/cart-total'
  },
  {
    name:'Frost Array', planet:'react', badge:'Polar scout',
    brief:'Recover the strongest signal from a nonempty list. Some readings are negative.',
    signature:'function peak(values)',
    lines:['  let best = ', '  for (const value of values) {\n    if (value ', ' best) best = ', '\n  }\n  return best'],
    slots:[['values[0]','0','values.length'],['<','>','==='],['-value','best','value']],
    checks:[[[[-8,-2,-5]],-2],[[[9,3,2]],9],[[[2,8,6]],8],[[[-4]],-4]],
    simulate([a,b,c],values){
      let best=[values[0],0,values.length][a]
      for(const value of values)if([value<best,value>best,value===best][b])best=[-value,best,value][c]
      return best
    },
    tip:'The maximum must be an actual reading. Try a list containing just one negative value.',
    link:'challenges/best-score'
  },
  {
    name:'Eclipse Core', planet:'sql', badge:'Eclipse pilot',
    brief:'Restart the core. Return the longest uninterrupted run of positive readings. A zero or negative reading breaks the run.',
    signature:'function streak(readings)',
    lines:['  let run = 0, longest = 0\n  for (const n of readings) {\n    run = n ', ' 0 ? run + 1 : ', '\n    longest = Math.', '(longest, run)\n  }\n  return longest'],
    slots:[['>=','>','<'],['run','1','0'],['max','min','round']],
    checks:[[[[1,2,0,1]],2],[[[0,-1,0]],0],[[[1,0,1,1,1]],3],[[[]],0],[[[2,2,-1,2,2]],2]],
    simulate([a,b,c],readings){
      let run=0,longest=0
      for(const n of readings){
        run=[n>=0,n>0,n<0][a]?run+1:[run,1,0][b]
        longest=[Math.max,Math.min,Math.round][c](longest,run)
      }
      return longest
    },
    tip:'Keep the length of the current run separate from the longest run seen so far.',
    link:'learn/javascript-fundamentals/m1-l0'
  }
]
function checkRepair(sector,choices){
  return sector.checks.map(([args,expected])=>{
    const actual=sector.simulate(choices,...args)
    return {args,expected,actual,pass:actual===expected}
  })
}
function pilotRank(scores,cleared,cargo=[]){
  const stars=scores.reduce((sum,n)=>sum+n,0)
  const xp=stars*10+cleared.filter(Boolean).length*40+cargo.filter(Boolean).length*25
  const rank=Math.min(7,Math.floor(xp/100)+1)
  return {xp,rank,progress:rank===7?100:xp%100,title:['Cadet','Scout','Navigator','Captain','Commander','Admiral','Fleet master'][rank-1]}
}

if (typeof module !== 'undefined') module.exports = { moves, readProgress, dailyMission, updateDaily, missions, trace, starsFor, sectors, checkRepair, pilotRank }
