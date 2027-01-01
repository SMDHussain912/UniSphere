import {tracks,inspect} from './developer-models.mjs'
const $=id=>document.getElementById(id)
const fmt=n=>Number(n.toFixed(2))
const key='uni.developer.v1'
const records={}
let saved={},persistent=true
try{saved=JSON.parse(localStorage.getItem(key))||{}}catch{persistent=false}
let track,i,input,id,cleared
const done=(t,j)=>{try{return inspect(t,j,saved[t.id+j]).pass}catch{return false}}
const progress=t=>t.goals.filter((_,j)=>done(t,j)).length

function board(){
  const total=tracks.reduce((sum,t)=>sum+progress(t),0)
  $('score').textContent=total+'/24 built'
  $('tracks').innerHTML=tracks.map(t=>{
    const n=progress(t)
    return '<button style="--accent:'+t.color+'" data-track="'+t.id+'" aria-pressed="'+(track===t)+'"><b>'+t.icon+'</b>'+t.name+'<small>'+(n===3?'★':n+'/3')+'</small></button>'
  }).join('')
  $('tabs').innerHTML=track.goals.map((_,n)=>'<button data-index="'+n+'" aria-pressed="'+(i===n)+'">'+(done(track,n)?'✓ ':'')+'Build '+(n+1)+'</button>').join('')
}
function historyList(){
  $('history').innerHTML=records[id].map((row,n)=>'<button data-restore="'+n+'">'+row.score+'/3 · '+row.values.join(' / ')+' · Restore</button>').join('')||'<p>Test a build to compare settings in this session.</p>'
}
function choose(){
  const [name,num]=location.hash.slice(1).split('/')
  track=tracks.find(t=>t.id===name)||tracks[0]
  i=['1','2','3'].includes(num)?Number(num)-1:0
  id=track.id+i
  records[id] ||= []
  document.documentElement.style.setProperty('--accent',track.color)
  $('title').textContent=track.title
  $('discipline').textContent=track.name.toUpperCase()
  $('goal').textContent=track.goals[i][0]
  for(const field of ['story','model','hint'])$(field).textContent=track[field]
  $('guide').open=false
  board()
  historyList()
  sliders(done(track,i)?saved[id]:track.knobs.map(k=>k[4]))
}
function sliders(values){
  input=values.slice()
  $('sliders').innerHTML=track.knobs.map(([label,min,max,step],n)=>
    '<label><span class="line">'+label+'<output id="v'+n+'"></output></span><input aria-label="'+label+'" type="range" data-knob="'+n+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+input[n]+'"></label>').join('')
  refresh()
}
const rect=(x,y,w,h,fill='currentColor')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="4" fill="'+fill+'"/>'
const text=(x,y,label)=>'<text x="'+x+'" y="'+y+'">'+label+'</text>'
const many=(count,draw)=>Array.from({length:count},(_,n)=>draw(n)).join('')
function scene([a,b,c],[u,v,w]){
  switch(track.id){
    case 'games':
      return many(a/20,n=>'<circle cx="'+(12+n*73%396)+'" cy="'+(12+n*n*17%120)+'" r="'+b/35+'" fill="currentColor"/>')+
        rect(0,138,420,52,'#0d1230')+text(210,169,'Limit · '+(v>w?'GPU':'CPU')+' / '+fmt(u)+' FPS')
    case 'mobile':
      return rect((420-a*.88)/2,12,a*.88,166,'#303456')+
        many(v,n=>rect(210-a*.44+.88*(b+n*(u+c)),66,u*.88,u*.88))+
        text(210,44,a+' px viewport')+text(210,164,v+' actions')
    case 'graphics':{
      const side=7+b/160
      return many(a,n=>rect(24+(n%10)*38,8+Math.floor(n/10)*37,side,side))+text(210,177,a+' textures · '+b+'²')
    }
    case 'web':{
      let x=15
      return [c*140,v*2.5,w].map((t,n)=>{
        const start=x, width=390*t/u
        x+=width
        return rect(start,68,width,46,['#a28ffa','currentColor','#ffd391'][n])
      }).join('')+text(210,43,'Network → Transfer → Parse')+text(210,153,fmt(u)+' ms')
    }
    case 'audio':
      return '<polyline fill="none" stroke="currentColor" stroke-width="3" points="'+many(390,n=>(15+n)+','+(80+Math.sin(n*a/4000)*42*Math.cos(n/75))+' ')+'"/>'+
        rect(15,142,390,6,'#484b68')+rect(15,142,Math.min(390,390*c/w),6,v<0?'#ff9e98':'currentColor')+text(210,174,fmt(v)+' ms slack')
    default:{
      const count=track.id==='data'?b:a
      return many(count,n=>rect(22+n*376/count,52,Math.min(42,376/count-5),70,track.id==='cloud'&&!n?'#fb999c':'currentColor'))+
        '<g class="travel">'+rect(0,28,18,6)+'</g>'+text(210,159,count+' '+({cloud:'replicas · 1 offline',data:'lanes',systems:'workers'})[track.id])
    }
  }
}
function refresh(){
  cleared=false
  $('deploy').textContent='Test build →'
  $('feedback').textContent='Adjust the controls to meet all three targets.'
  $('feedback').className=''
  const {checks,metrics,pass}=inspect(track,i,input)
  $('signal').textContent=pass?'READY':'PREVIEW'
  input.forEach((n,k)=>$('v'+k).textContent=n)
  $('metrics').innerHTML=metrics.map((n,k)=>'<div><b>'+fmt(n)+'</b>'+track.metrics[k]+'</div>').join('')
  $('scene').innerHTML=scene(input,metrics)
  $('passed').textContent=checks.filter(c=>c.pass).length+'/3 checks'
  $('checks').innerHTML=checks.map(c=>{
    const ratio=c.pass?1:Math.max(0,c.cap?c.target/c.value:c.value/c.target)
    return '<div class="check '+(c.pass?'good':'')+'"><div class="line">'+c.label+' '+(c.cap?'≤':'≥')+' '+c.target+'<span>'+(c.pass?'✓ ':'× ')+fmt(c.value)+'</span></div><div class="meter"><i style="width:'+ratio*100+'%"></i></div></div>'
  }).join('')
}
$('tracks').onclick=e=>{
  const btn=e.target.closest('[data-track]')
  if(btn)location.hash=btn.dataset.track+'/1'
}
$('tabs').onclick=e=>{
  const btn=e.target.closest('[data-index]')
  if(btn)location.hash=track.id+'/'+(Number(btn.dataset.index)+1)
}
$('history').onclick=e=>{
  const btn=e.target.closest('[data-restore]')
  if(btn)sliders(records[id][btn.dataset.restore].values)
}
$('sliders').oninput=e=>{
  input[Number(e.target.dataset.knob)]=Number(e.target.value)
  refresh()
}
$('reset').onclick=()=>sliders(track.knobs.map(k=>k[4]))
$('deploy').onclick=()=>{
  if(cleared){
    const next=tracks[(tracks.indexOf(track)+1)%tracks.length]
    location.hash=i===2?next.id+'/1':track.id+'/'+(i+2)
    $('mission').scrollIntoView()
    return
  }
  const {checks,pass}=inspect(track,i,input)
  records[id].unshift({values:input.slice(),score:checks.filter(c=>c.pass).length})
  records[id].length=Math.min(records[id].length,5)
  historyList()
  if(!pass){
    const failed=checks.find(c=>!c.pass)
    $('feedback').textContent=failed.label+' must '+(failed.cap?'drop':'rise')+' by at least '+fmt(Math.abs(failed.target-failed.value))+'. '+track.hint
    return
  }
  saved[id]=input.slice()
  try{localStorage.setItem(key,JSON.stringify(saved))}catch{persistent=false}
  cleared=true
  board()
  $('deploy').textContent=i===2?'Next discipline →':'Next build →'
  $('feedback').className='win'
  $('feedback').textContent=(progress(track)===3?'★ '+track.name+' badge earned.':'Build passed! All constraints met.')+(persistent?'':' Session only.')
}
window.addEventListener('hashchange',choose)
choose()
