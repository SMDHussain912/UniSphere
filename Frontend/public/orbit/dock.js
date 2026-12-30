/* exported createDock */
// Orthographic dock. Rotate the horizontal plane about the vertical axis.
// Crates travel up, across and down, clearing the tallest possible stack.
function createDock(canvas,range,center,pick){
  const ctx=canvas.getContext('2d')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let frame, previous, timer, started, drag, selected=-1, hits=[]
  const colors={A:['#ffb052','#c55326','#ffda91'],B:['#80f8e7','#158590','#c2fff4'],
    C:['#b6a2ff','#6953ba','#e1d6ff'],D:['#ff8bb2','#b93770','#ffc7df']}
  const neutral=['#454766','#24233d','#777da3']
  const dark=['#23283f','#14162b','#444864']
  const gold=['#ffb857','#a45832','#ffe99a']
  const xOf=i=>(i-1)*2.55
  const height=.56
  function draw(now){
    if(!frame||!ctx)return
    const dpr=Math.min(devicePixelRatio,2)
    const w=Math.round(canvas.clientWidth*dpr),h=Math.round(canvas.clientHeight*dpr)
    if(!w||!h)return
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const angle=Number(range.value)*Math.PI/180, c=Math.cos(angle),s=Math.sin(angle)
    const capacity=frame.bays.join('').length
    const rail=Math.max(3.25,capacity*height+.95)
    const roof=rail+.24+Math.abs(s)*2
    const floor=1.46+Math.abs(s)*1.55
    const scale=Math.min(w/8.95,h/(roof+floor))
    ctx.setTransform(scale,0,0,scale,w/2,h*.5+(roof-floor)*scale/2)
    ctx.clearRect(-w/scale,-h/scale-3,2*w/scale,2*h/scale+6)
    hits=[]
    function hitBox(i,x,y,z,width,depth,tall){
      // Cache the convex silhouette of each selectable block in screen space.
      const path=new Path2D()
      const side=s<0?-1:1
      for(const [dx,dy,dz] of [[-side,-1,1],[side,-1,1],[side,-1,0],[side,1,0],[-side,1,0],[-side,1,1]]){
        const [u,v]=project([x+dx*width/2,y+dy*depth/2,z+dz*tall])
        path.lineTo(u*scale+w/2,v*scale+h*.5+(roof-floor)*scale/2)
      }
      path.closePath()
      hits.unshift({path,i})
    }
    const project=([x,y,z])=>[x*c-y*s,(x*s+y*c)*.46-z*.888]
    function poly(points,fill,stroke){
      ctx.beginPath()
      points.forEach(p=>ctx.lineTo(...project(p)))
      ctx.closePath()
      ctx.fillStyle=fill
      ctx.fill()
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.012;ctx.stroke()}
    }
    function block(x,y,z,width,depth,tall,palette,letter){
      const a=x-width/2,b=x+width/2,l=y-depth/2,r=y+depth/2,t=z+tall
      const side=s<0?a:b
      poly([[side,l,z],[side,r,z],[side,r,t],[side,l,t]],palette[1],'#111328')
      poly([[a,r,z],[b,r,z],[b,r,t],[a,r,t]],palette[0],'#111328')
      poly([[a,l,t],[b,l,t],[b,r,t],[a,r,t]],palette[2],'#111328')
      if(!letter)return
      // Print stencils and corner straps in the local coordinates of the front face.
      const [u,v]=project([x,r,z+tall/2])
      ctx.save()
      ctx.transform(c,s*.46,0,.888,u,v)
      ctx.fillStyle='#10152c'
      ctx.font='900 .36px monospace'
      ctx.textAlign='center'
      ctx.textBaseline='middle'
      ctx.fillText(letter,0,.025)
      for(const sign of [-1,1]){
        ctx.fillStyle=palette[1]
        ctx.fillRect(sign*.53-.054,-.24,.108,.48)
        ctx.fillStyle='#fff8'
        ctx.fillRect(sign*.53-.031,-.2,.062,.062)
      }
      ctx.restore()
    }
    const t=previous&&!reduced.matches?Math.min(1,Math.max(0,(now-started)/660)):1
    const smooth=n=>(1-Math.cos(Math.PI*Math.min(1,Math.max(0,n))))/2
    const order=s>0?[0,1,2]:[2,1,0]
    const moving=frame.crate&&t<1
    const craneX=frame.crate?xOf(frame.from)+(xOf(frame.to)-xOf(frame.from))*smooth(3*t-1):0
    const lift=smooth(3*t), drop=smooth(3*t-2)
    const travel=rail-.88
    const sourceHeight=frame.bottom?0:moving?(previous.bays[frame.from].length-1)*height:0
    const crateZ=moving?sourceHeight*(1-lift)+
      travel*(lift-drop)+(frame.bays[frame.to].length-1)*height*drop:travel-.16
    const hook=rail-crateZ-.8
    block(0,0,-.61,7.82,2.92,.38,dark)
    block(0,0,-.23,7.94,3,.14,neutral)
    for(let i=-10;i<=10;i++){
      const x=i*.36
      poly([[x,1.28,-.08],[x+.14,1.28,-.08],[x+.28,1.47,-.08],[x+.14,1.47,-.08]],'#ffbe59')
    }
    for(const sign of [-1,1]){
      block(sign*3.72,-1.28,-.1,.23,.23,rail+.18,neutral)
      block(sign*3.72,-.64,rail-.03,.24,1.52,.19,neutral)
      for(let k=0;k<rail-.45;k++)block(sign*3.72,-1.28,.38+k,.26,.26,.09,gold)
    }
    for(const i of order){
      const x=xOf(i)
      block(x,0,-.09,2.12,2,.09,selected===i?gold:dark)
      hitBox(i,x,0,-.09,2.12,2,.09)
      for(let line=-2;line<=2;line++){
        block(x,line*.33,0,1.67,.065,.012,neutral)
      }
      for(const side of [-1,1])block(x+side*.94,0,0,.042,1.84,.035,['#50ffeb','#2fafbe','#aaffed'])
      const [u,v]=project([x,1.59,-.43])
      ctx.fillStyle='#f4f6ff'
      ctx.font='bold .34px monospace'
      ctx.textAlign='center'
      ctx.fillText('abc'[i],u,v)
      let stack=frame.bays[i]
      if(moving&&i===frame.to)stack=stack.slice(0,-1)
      if(frame.flip===i&&t<.5)stack=previous.bays[i]
      ;[...stack].forEach((id,j)=>{
        const z=frame.flip===i&&t<1?j+(stack.length-1-2*j)*smooth(t<.5?t:1-t):j
        const offset=frame.flip===i&&t<1?.55*Math.sin(t*Math.PI)*Math.sign(j-(stack.length-1)/2)*(t<.5?1:-1):0
        const gap=moving&&frame.bottom&&i===frame.from?height*(1-lift):0
        block(x+offset,0,z*height+gap,1.51,1.38,.53,colors[id],id)
        hitBox(i,x+offset,0,z*height+gap,1.51,1.38,.53)
      })
    }
    block(0,0,rail,7.92,.26,.18,neutral)
    block(craneX,0,rail-.15,.94,.64,.29,gold)
    for(const side of [-1,1]){
      block(craneX+side*.23,0,rail-.15-hook,.038,.038,hook,neutral)
      block(craneX+side*.43,0,crateZ+.54,.085,.5,.14,gold)
    }
    block(craneX,0,crateZ+.53,.79,.49,.13,dark)
    if(moving)block(craneX,frame.bottom?1.35*Math.sin(lift*Math.PI):0,crateZ,1.51,1.38,.53,colors[frame.crate],frame.crate)
    if(t<1)timer=requestAnimationFrame(draw)
  }
  function refresh(){
    cancelAnimationFrame(timer)
    draw(performance.now())
  }
  range.oninput=refresh
  center.onclick=()=>{range.value=-23;refresh()}
  canvas.onpointerdown=e=>{
    drag={x:e.clientX,y:e.clientY,angle:Number(range.value)}
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove=e=>{
    if(!drag)return
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5&&!drag.moved)return
    drag.moved=true
    range.value=drag.angle+(e.clientX-drag.x)*130/canvas.clientWidth
    refresh()
  }
  canvas.onpointerup=e=>{
    if(!drag||drag.moved||!ctx)return
    const rect=canvas.getBoundingClientRect()
    ctx.save()
    ctx.resetTransform()
    const hit=hits.find(({path})=>ctx.isPointInPath(path,
      (e.clientX-rect.left)*canvas.width/rect.width,(e.clientY-rect.top)*canvas.height/rect.height))
    ctx.restore()
    if(hit)pick(hit.i)
  }
  canvas.onlostpointercapture=()=>{drag=null}
  reduced.onchange=refresh
  new ResizeObserver(refresh).observe(canvas)
  return (next,prior,selection=-1)=>{
    selected=selection
    frame=next
    previous=prior
    started=performance.now()
    refresh()
  }
}
