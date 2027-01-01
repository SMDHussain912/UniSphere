// Teaching models, not hardware benchmarks. Every mission reuses the live
// simulation and checks the same unrounded quantities shown on the console.
export const tracks = [
  {
    id:'games',name:'Game development',title:'Frame budget',icon:'◈',color:'#bb9aff',
    story:'A particle storm is dropping frames. Tune the renderer without losing the effect.',
    model:'CPU and GPU overlap in this model. The slower stage determines frame time. Resolution scales both pixel dimensions.',
    knobs:[['Particles',100,2000,100,1800],['Resolution %',50,100,5,100],['Draw calls',20,200,10,180]],
    metrics:['Frames/s','GPU ms','CPU ms'],
    run:([p,r,d])=>{const gpu=3+(r/100)**2*(5+p/100),cpu=2+d*.075+p*.002;return [1000/Math.max(cpu,gpu),gpu,cpu]},
    goals:[['Smooth motion',60,800,80],['High refresh',90,600,70],['Festival finale',60,1600,75]],
    rules:([fps,p,r])=>[['Frames/s',3,fps],['Particles',0,p],['Resolution %',1,r]],
    hint:'Lower draw calls to reduce CPU time. If GPU time is higher, lower resolution first.'
  },
  {
    id:'web',name:'Web development',title:'First paint',icon:'▤',color:'#6edbff',
    story:'Ship a portfolio on a slow network. Keep the hero image sharp while cutting the critical path.',
    model:'A simplified initial load adds network round trips, transfer at 400 KB/s, and script processing at 2 ms/KB.',
    knobs:[['Hero image KB',50,800,50,700],['Blocking JS KB',20,300,20,260],['Round trips',1,6,1,5]],
    metrics:['Paint ms','Transfer KB','Parse ms'],
    run:([image,js,trips])=>[trips*140+(image+js)*2.5+js*2,image+js,js*2],
    goals:[['Portfolio',2100,400,100],['Slow connection',1400,300,60],['Gallery launch',1800,500,80]],
    rules:([ms,img,js])=>[['Paint ms',3,ms,true],['Hero image KB',0,img],['Blocking JS KB',1,js]],
    hint:'Each extra network round trip costs 140 ms. A KB of JavaScript costs both transfer and parsing time.'
  },
  {
    id:'mobile',name:'App development',title:'Touch targets',icon:'▣',color:'#ffb574',
    story:'Fit a row of quick actions on a phone. Every button needs a comfortable touch area.',
    model:'Available width subtracts both margins and all gaps. Divide the rest evenly between buttons. Units are logical pixels.',
    knobs:[['Screen width',320,440,10,440],['Outer margin',8,32,4,28],['Gap',4,20,2,18]],
    metrics:['Button width','Buttons','Gaps total'],
    run:([w,m,g],i)=>{const n=[5,6,7][i];return [(w-2*m-g*(n-1))/n,n,g*(n-1)]},
    goals:[['Compact phone',320,48,8],['Action palette',360,48,8],['Tablet controls',400,48,8]],
    rules:([w,size,g])=>[['Screen width',0,w,true],['Button width',3,size],['Gap',2,g]],
    hint:'Simulate the largest permitted viewport, then shrink the margins. There is one fewer gap than buttons.'
  },
  {
    id:'systems',name:'Software engineering',title:'Worker pool',icon:'⬡',color:'#72f0cf',
    story:'Keep a job queue stable during peak traffic without exhausting memory.',
    model:'Incoming traffic is 75, 125 and 190 jobs/s for the three missions respectively. Each worker handles one job at a time. Capacity = workers × 1000 / job time in ms. The memory budget includes a 128 MB base.',
    knobs:[['Workers',1,16,1,3],['Job time ms',20,120,10,100],['Memory per job MB',32,128,16,96]],
    metrics:['Jobs/s','Memory MB','Spare jobs/s'],
    run:([n,t,m],i)=>[1000*n/t,128+n*m,1000*n/t-[75,125,190][i]],
    goals:[['Morning queue',10,512,40],['Product launch',25,640,50],['Regional peak',30,768,60]],
    rules:([extra,mem,t])=>[['Spare jobs/s',5,extra],['Memory MB',4,mem,true],['Job time ms',1,t]],
    hint:'Job time has a minimum because each task must finish useful work. Add workers and check memory per worker.'
  },
  {
    id:'data',name:'Data engineering',title:'Batch pipeline',icon:'≋',color:'#ffe184',
    story:'Move events into a warehouse. Large batches spread out setup time but consume memory and increase latency.',
    model:'A batch needs 15 ms of setup plus 0.1 ms per record. Each lane processes one batch at a time. Memory is the active payload only.',
    knobs:[['Batch size',50,500,50,500],['Lanes',1,8,1,1],['Record KB',2,16,2,12]],
    metrics:['Records/s','Batch ms','Memory KB'],
    run:([b,n,k])=>[1000*b*n/(15+.1*b),15+.1*b,b*n*k],
    goals:[['Live feed',9000,40,2000],['Night shift',22000,60,3600],['Fast dashboard',26000,30,2000]],
    rules:([rate,time,mem])=>[['Records/s',3,rate],['Batch ms',4,time,true],['Memory KB',5,mem,true]],
    hint:'Cap the batch size to meet the time limit. Then add parallel lanes and reduce payload size.'
  },
  {
    id:'cloud',name:'Cloud & DevOps',title:'Failover drill',icon:'☁',color:'#87acff',
    story:'Provision a service that can lose one replica and still handle peak demand.',
    model:'Each replica has equal capacity. A single outage removes one. Hourly cost in cents = replicas × (8 + capacity / 10).',
    knobs:[['Replicas',2,12,1,2],['Requests/s each',20,200,20,80],['Target load %',50,95,5,95]],
    metrics:['Safe requests/s','Cost ¢/h','Reserve %'],
    run:([n,c,u])=>[(n-1)*c*u/100,n*(8+c/10),100-u],
    goals:[['One zone down',200,110,20],['Flash sale',520,145,25],['Global launch',840,220,30]],
    rules:([rate,cost,reserve])=>[['Safe requests/s',3,rate],['Cost ¢/h',4,cost,true],['Reserve %',5,reserve]],
    hint:'A larger replica reduces overhead per request. Keep enough unused capacity for traffic spikes.'
  },
  {
    id:'audio',name:'Audio programming',title:'Buffer lab',icon:'∿',color:'#ff96c0',
    story:'Tune an audio engine for live input. Avoid both audible delay and missed processing deadlines.',
    model:'Two buffers contribute to latency. DSP must finish within one buffer duration. Sample rate is in thousands of samples per second.',
    knobs:[['Frames per buffer',64,512,32,512],['Sample rate kHz',32,96,16,48],['DSP time ms',1,8,1,7]],
    metrics:['Latency ms','Slack ms','Buffer ms'],
    run:([n,r,t])=>[2*n/r,n/r-t,n/r],
    goals:[['Monitoring',16,1,4],['Live synth',10,1,3],['Rhythm game',6,.5,2]],
    rules:([lag,slack,t])=>[['Latency ms',3,lag,true],['Slack ms',4,slack],['DSP time ms',2,t]],
    hint:'Small buffers lower latency but leave less time to process effects. Aim for positive slack.'
  },
  {
    id:'graphics',name:'3D graphics',title:'Texture memory',icon:'◫',color:'#bfe97b',
    story:'Fit a scene into GPU memory without sacrificing texture detail.',
    model:'Square textures use width² × bytes per pixel. The model adds one third for mipmaps. One MiB is 1,048,576 bytes.',
    knobs:[['Texture count',4,40,2,36],['Width px',512,4096,512,4096],['Bytes per pixel',1,4,1,4]],
    metrics:['VRAM MiB','Pixels (M)','Base MiB'],
    run:([n,w,b])=>[n*w*w*b*4/3/1048576,n*w*w/1e6,n*w*w*b/1048576],
    goals:[['Mobile scene',64,10,1024],['Open world',128,18,2048],['Cinematic',200,14,3072]],
    rules:([mem,n,w])=>[['VRAM MiB',3,mem,true],['Texture count',0,n],['Width px',1,w]],
    hint:'Halving width cuts pixel count by four. Change the texture format to reduce bytes per pixel.'
  }
]

export function inspect(track,i,input){
  if(!track.goals[i]||!Array.isArray(input)||input.length!==3||
    track.knobs.some(([,min,max,step],k)=>!Number.isInteger(input[k])||input[k]<min||input[k]>max||(input[k]-min)%step))throw Error('Invalid configuration')
  const metrics=track.run(input,i)
  const values=[...input,...metrics]
  const checks=track.rules(track.goals[i].slice(1)).map(([label,k,target,cap=false])=>{
    const value=values[k]
    return {label,value,target,cap,pass:cap?value<=target:value>=target}
  })
  return {checks,metrics,pass:checks.every(c=>c.pass)}
}
