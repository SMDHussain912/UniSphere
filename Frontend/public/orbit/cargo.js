/* global module */
// A bounded interpreter for the Python list operations shown in the lab.
// A bay's last element is the crate at the top. No user code is evaluated.
const cargoLevels = [
  ['First dispatch', ['AB','',''], ['A','','B'], 2,
    'Move the top crate from a to c. pop() removes and returns the last item. append() puts it on top.',
    'c.append(a.pop())', 'Change the destination from b to c.', 'b.append(a.pop())'],
  ['Flip the manifest', ['ABC','',''], ['CBA','',''], 1,
    'Reverse bay a in place. The first item becomes the last.', 'a.reverse()', 'Call reverse() on the loaded bay.', ''],
  ['Bulk transfer', ['ABCD','',''], ['','DCBA',''], 2,
    'Move all four crates to b using a loop. Each pop takes the next crate from the top.',
    'for i in range(4):', 'The number inside range is the number of repetitions.', 'for i in range(2):\n    b.append(a.pop())'],
  ['Priority cargo', ['ABC','D',''], ['BC','D','A'], 1,
    'Send the bottom crate to c. Index 0 refers to the first item in a list.',
    'c.append(a.pop(0))', 'Pass 0 to pop inside the transfer.', 'c.append(a.pop())'],
  ['Mirror route', ['ABC','','D'], ['','ABC','D'], 2,
    'Deliver a to b in the same order. Use a loop and remove the first item each time.',
    'b.append(a.pop(0))', 'Repeat the same bottom pickup three times.', 'for i in range(3):\n    '],
  ['Split shift', ['ABCD','',''], ['','DB','CA'], 3,
    'Alternate deliveries to b and c. Indent two transfers inside the same loop.',
    'for i in range(2):', 'Move a to b, then a to c. Repeat that pair twice.', 'for i in range(2):\n    b.append(a.pop())\n    '],
  ['Cross docking', ['AB','CD',''], ['CD','AB',''], 4,
    'Swap two loads without changing their order. Use c as a temporary bay.',
    'for i in range(2):', 'In each round move the bottom of a to c, b to a, then c to b.', ''],
  ['Night express', ['ABCD','ABCD',''], ['','','AABBCCDD'], 3,
    'Interleave both loads in c, starting with their bottom crates.',
    'c.append(b.pop(0))', 'Repeat two bottom pickups four times. Both go to c.', '']
].map(([name,start,target,limit,brief,sample,hint,starter])=>({name,start,target,limit,brief,sample,hint,starter}))

function runCargo(level, source){
  const bays=level.start.map(s=>[...s])
  const snapshot=()=>bays.map(b=>b.join(''))
  const frames=[{bays:snapshot(),line:0}]
  const fail=(error,line=0)=>({frames,error,line,won:false})
  if(typeof source!=='string'||source.length>800)return fail('Use up to 800 characters.')
  const lines=source.split('\n').map((raw,i)=>{
    const text=raw.split('#')[0].trimEnd()
    return {line:i+1,indent:text.length-text.trimStart().length,text:text.trimStart()}
  }).filter(row=>row.text)
  if(!lines.length)return fail('Add a command to begin.')
  if(lines.length>level.limit)return fail('Use at most '+level.limit+' lines. Try the example above.',lines[level.limit].line)
  const bay=id=>'abc'.indexOf(id)
  function execute({text,line},iteration){
    const move=/^([abc])\.append\(\s*([abc])\.pop\(\s*(0?)\s*\)\s*\)$/.exec(text)
    const flip=/^([abc])\.reverse\(\s*\)$/.exec(text)
    const frame={line,iteration}
    if(move){
      const to=bay(move[1]), from=bay(move[2]), bottom=!!move[3]
      if(!bays[from].length)return fail('Bay '+move[2]+' is empty. Check your source or loop count.',line)
      const crate=bottom?bays[from].shift():bays[from].pop()
      bays[to].push(crate)
      Object.assign(frame,{to,from,bottom,crate})
    }else if(flip){
      frame.flip=bay(flip[1])
      bays[frame.flip].reverse()
    }else return fail('Use a transfer like b.append(a.pop()) or a.reverse().',line)
    frames.push({...frame,bays:snapshot()})
  }
  for(let i=0;i<lines.length;i++){
    const row=lines[i]
    if(row.indent)return fail('Only indent commands inside a loop.',row.line)
    const loop=/^for +i +in +range\(([1-8])\):$/.exec(row.text)
    if(loop){
      const first=i+1
      while(lines[i+1]?.indent){
        if(lines[++i].indent!==4)return fail('Indent loop commands with four spaces.',lines[i].line)
      }
      if(first>i)return fail('Add an indented command below the loop.',row.line)
      for(let n=1;n<=Number(loop[1]);n++){
        for(let j=first;j<=i;j++){
          const error=execute(lines[j],n)
          if(error)return error
        }
      }
    }else{
      if(row.text.startsWith('for '))return fail('Use for i in range(3): with a count from 1 to 8.',row.line)
      const error=execute(row)
      if(error)return error
    }
  }
  const mismatch=snapshot().findIndex((s,i)=>s!==level.target[i])
  return mismatch<0?{frames,won:true}:fail('Bay '+'abc'[mismatch]+' still needs to match the target. Check the order from bottom to top.')
}

if(typeof module!=='undefined')module.exports={cargoLevels,runCargo}
