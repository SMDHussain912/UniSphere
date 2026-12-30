/* exported flightScene */
// Orthographic projection in tile units. The DOM grid remains available as a top view.
function flightScene(){
  const get=id=>document.getElementById(id)
  const canvas=get('flight'), ctx=canvas.getContext('2d')
  if(!ctx)return null
  const range=get('yaw'), flat=get('flat'), board=get('board')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let level, frames, cursor, from, start, duration, timer, drag
  const {cos,sin,PI}=Math

  function draw(time){
    if(canvas.hidden||!level)return
    const angle=Number(range.value)*PI/180, c=cos(angle), s=sin(angle)
    const width=canvas.clientWidth, pixels=Math.round(width*Math.min(devicePixelRatio,2))
    if(!width)return
    if(canvas.width!==pixels)canvas.width=canvas.height=pixels
    const scale=pixels/(7.7*(c+Math.abs(s)))
    ctx.setTransform(scale,0,0,scale,pixels/2,pixels*.52)
    ctx.clearRect(-10,-10,20,20)
    const depth=(x,y)=>(x-3)*s+(y-3)*c
    const project=([x,y,z=0])=>[(x-3)*c-(y-3)*s,depth(x,y)*.78-z*.626]
    function shape(points,fill,stroke,line=.015){
      ctx.beginPath()
      for(const point of points)ctx.lineTo(...project(point))
      if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=line;ctx.stroke()}
    }
    function ring(x,y,z,r,color,line){
      shape(Array.from({length:49},(_,i)=>[x+r*cos(i*PI/24),y+r*sin(i*PI/24),z]),null,color,line)
    }
    function glow(x,y,z,r,color){
      const [u,v]=project([x,y,z])
      const gradient=ctx.createRadialGradient(u,v,0,u,v,r)
      gradient.addColorStop(0,color)
      gradient.addColorStop(1,'transparent')
      ctx.fillStyle=gradient
      ctx.fillRect(u-r,v-r,2*r,2*r)
    }
    const f=frames[cursor], t=reduced.matches?1:Math.min(1,Math.max(0,(time-start)/duration))
    const mix=k=>from[k]+(f[k]-from[k])*t*t*(3-2*t)
    const x=mix('x'),y=mix('y'),heading=mix('d')*PI/2
    const phase=reduced.matches?0:time/700
    const corners=[[-.5,-.5],[6.5,-.5],[6.5,6.5],[-.5,6.5]]
    for(let i=0;i<4;i++){
      const a=corners[i],b=corners[(i+1)%4]
      shape([a,b,[...b,-.18],[...a,-.18]],'#292657','#837afb')
    }
    shape(corners,'#0f1233ee','#adaaff',.035)
    for(let j=0;j<7;j++)for(let i=0;i<7;i++){
      const active=i===f.x&&j===f.y
      shape(corners.map(([u,v])=>[i+(u-3)*.136,j+(v-3)*.136]),
        active?'#295367':(i+j)%2?'#22214b':'#1d2044',active?'#71ffe2':'#565a9990')
    }
    shape([[2.8,-.65],[3,-.94],[3.2,-.65]],'#aca5fb')
    ctx.fillStyle='#dedaff'
    ctx.font='bold .25px monospace'
    ctx.textAlign='center'
    ctx.fillText('N',...project([3,-1.06]))
    shape([...frames.slice(0,cursor).map(p=>[p.x,p.y]),[x,y]],null,'#6fffe0',.052)
    const [gx,gy]=level.goal
    glow(gx,gy,.12,.86,'#ffac21aa')
    for(let i=0;i<3;i++)ring(gx,gy,.04+i*.12,.4-i*.05,'#ffdb79',i?.025:.055)
    ring(gx,gy,.3+.08*sin(phase),.17,'#fff9bf',.04)

    // Two rings of vertices form each faceted asteroid or crystal.
    function mineral(u,v,gem){
      const h=gem?.48+.07*sin(phase*2):.32
      const palette=gem?['#0f939a','#3cfde3','#caffff','#19d8d2','#1196ad','#4efad1']:
        ['#524775','#897fab','#c2b6d6','#a298c9','#796991','#443968']
      glow(u,v,h,gem?.75:.6,gem?'#1dffe6aa':'#05051dcc')
      const vertices=palette.map((_,i)=>{
        const a=i*PI/3+(gem?phase*.45:u)
        const r=gem?.28:.38+.06*sin(i+v)
        return [u+r*cos(a),v+r*sin(a),h]
      })
      const faces=[]
      vertices.forEach((a,i)=>{
        const b=vertices[(i+1)%6]
        for(const side of [-1,1]){
          const tip=[u+(gem?0:-.09),v,h+side*(gem?.43:.32)]
          faces.push({points:[a,b,tip],key:depth(...a)+depth(...b)+side*.45,
            color:palette[(i+(side===1?1:4))%6]})
        }
      })
      faces.sort((a,b)=>a.key-b.key).forEach(face=>shape(face.points,face.color,face.color,.008))
    }
    const objects=[...level.rocks.map(p=>[...p,false]),...f.remaining.map(p=>[...p,true])]
    objects.sort((a,b)=>depth(...a)-depth(...b)).forEach(p=>mineral(...p))

    // Ship coordinates are relative to the nose, independently of the camera.
    const ship=([u,v,z=0])=>[x+u*cos(heading)-v*sin(heading),y+v*cos(heading)+u*sin(heading),z+.35]
    const hull=(points,color)=>shape(points.map(ship),color,'#201c55',.013)
    glow(x,y,0,.54,'#040423')
    glow(...ship([0,.36]),.48,'#53ffef')
    hull([[-.12,.25],[0,.57+(1-t)*.35],[.12,.25]],'#66fffb')
    for(const side of [-1,1]){
      hull([[0,-.54],[side*.46,.39],[0,.24,.2]],side===1?'#8572ff':'#b6b3ff')
      hull([[0,-.54],[side*.2,.35],[0,.24,.2]],side===1?'#cde3ff':'#fff')
    }
    hull([[-.1,.08,.16],[0,-.22,.11],[.1,.08,.16],[0,.17,.22]],'#233671')
    if(f.pickup&&t<1)ring(f.x,f.y,.3,.2+t*.66,'rgba(89,255,219,'+(1-t)+')',.05)
  }
  let last=0
  function animate(now){
    if(now-last>32){draw(now);last=now}
    if(!reduced.matches&&!canvas.hidden)timer=requestAnimationFrame(animate)
  }
  function refresh(){
    cancelAnimationFrame(timer)
    draw(performance.now())
    if(!reduced.matches&&!canvas.hidden)timer=requestAnimationFrame(animate)
  }
  function setFlat(value){
    canvas.hidden=value
    board.classList.toggle('spatial',!value)
    flat.setAttribute('aria-pressed',String(value))
    range.disabled=value
    refresh()
  }
  flat.onclick=()=>setFlat(!canvas.hidden)
  get('center').onclick=()=>{range.value=0;setFlat(false)}
  range.oninput=refresh
  canvas.onpointerdown=e=>{
    drag={x:e.clientX,angle:Number(range.value)}
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove=e=>{
    if(!drag)return
    range.value=drag.angle+(e.clientX-drag.x)*120/canvas.clientWidth
    refresh()
  }
  canvas.onlostpointercapture=()=>{drag=null}
  reduced.onchange=refresh
  new ResizeObserver(refresh).observe(board)
  get('camera').hidden=false
  setFlat(false)
  return {paint(next,path,index,speed){
    from=level===next&&frames&&Math.abs(index-cursor)===1?frames[cursor]:path[index]
    level=next
    frames=path
    cursor=index
    duration=Math.min(380,speed*.78)
    start=performance.now()
    refresh()
  }}
}
