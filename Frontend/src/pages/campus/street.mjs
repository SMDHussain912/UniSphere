import { sites, move, nearby } from './journey.mjs'

// The camera follows the pilot at a fixed pitch, looking down the boulevard.
// Interleaved vertices carry position, material color and face illumination.
export function mesh(boxes){
  const vertices=[]
  for(const [x,y,z,w,h,d,hex] of boxes){
    const color=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
    for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
      const light=axis===1?(sign>0?1:.42):axis===0?.65:.84
      for(const corner of [0,1,2,2,1,3]){
        const v=[0,0,0]
        v[axis]=sign
        v[(axis+1)%3]=corner&1?1:-1
        v[(axis+2)%3]=corner&2?1:-1
        vertices.push(x+v[0]*w/2,y+v[1]*h/2,z+v[2]*d/2,...color,light)
      }
    }
  }
  return new Float32Array(vertices)
}
export function boulevard(){
  const parts=[[0,-.2,-14,21,.35,48,'#252c50'],[0,-.04,-14,5,.08,48,'#384367']]
  for(let i=-36;i<8;i+=2)parts.push([0,.01,i,.07,.018,.78,'#8094b9'])
  for(const sign of [-1,1]){
    parts.push([sign*2.55,.035,-14,.09,.07,48,'#7ef9e7'])
    for(let j=0;j<22;j++){
      const h=5+(j*13)%11
      parts.push([sign*(11+j%3),h/2,6-j*2.6,3,h,2.3,'#414879'])
    }
  }
  sites.forEach(({x,z,color},i)=>{
    const sign=Math.sign(x),h=3+(i*7%5)*.75
    parts.push([x,.11,z,3.8,.22,4.7,color],[x,h/2,z,3.3,h,4.35,'#464b84'],
      [x,h,z,3.6,.22,4.55,color],[x,h+.4,z,2.6,.63,3.7,'#737cbb'],
      [sign*3.3,.92,z,.16,1.84,1.6,color],[sign*3.2,.83,z,.1,1.66,1.32,'#111832'],
      [sign*2.85,.06,z,.7,.12,1.55,color])
    for(let y=2.15;y<h;y+=.55){
      parts.push([x,y,z+2.19,2.9,.2,.03,color],[sign*3.32,y,z,.08,.2,3.9,color])
    }
    for(const dz of [-2.8,2.8]){
      parts.push([sign*3.8,1,z+dz,.12,2,.12,'#636d98'],[sign*3.8,2,z+dz,.28,.45,.28,'#ffe6aa'])
    }
  })
  return parts
}
const vertex=`
attribute vec3 pos;
attribute vec3 rgb;
attribute float side;
uniform vec2 pilot;
uniform float aspect;
uniform float daylight;
uniform vec3 sky;
varying vec3 tint;
void main(){
  vec3 p=pos-vec3(pilot.x*.54,4.8,pilot.y+5.6);
  float depth=-.46178*p.y-.887*p.z;
  float up=.887*p.y-.46178*p.z;
  gl_Position=vec4(p.x*1.56/aspect,up*1.56,1.004*depth-.401,depth);
  vec3 base=rgb*side;
  float neon=smoothstep(.70,.95,max(rgb.r,max(rgb.g,rgb.b)));
  tint=mix(base*(.6+.4*neon),base*1.18,daylight);
  tint=mix(tint,sky,smoothstep(12.,43.,depth));
}`
const fragment=`
precision mediump float;
varying vec3 tint;
void main(){gl_FragColor=vec4(tint,1.);}`
export function start(canvas,controls,onNear,lost){
  const gl=canvas.getContext('webgl',{antialias:true,alpha:false})
  if(!gl)throw Error('WebGL unavailable')
  const program=gl.createProgram()
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,src)
    gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Shader link failed')
  gl.useProgram(program)
  gl.enable(gl.DEPTH_TEST)
  const uniforms=Object.fromEntries(['pilot','sky','aspect','daylight'].map(n=>[n,gl.getUniformLocation(program,n)]))
  const attrs=['pos','rgb','side'].map(n=>gl.getAttribLocation(program,n))
  function draw(buffer,count){
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
    attrs.forEach((loc,i)=>{
      gl.enableVertexAttribArray(loc)
      gl.vertexAttribPointer(loc,i===2?1:3,gl.FLOAT,false,28,i*12)
    })
    gl.drawArrays(gl.TRIANGLES,0,count)
  }
  const street=gl.createBuffer(),bot=gl.createBuffer(),buildings=mesh(boulevard())
  gl.bindBuffer(gl.ARRAY_BUFFER,street)
  gl.bufferData(gl.ARRAY_BUFFER,buildings,gl.STATIC_DRAW)
  let frame,last=0,p={x:0,z:2},near=-2,prev='',distance=0,stopped=false
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  function paint(time){
    if(stopped)return
    const cfg=controls.current
    const dt=Math.min(.06,(time-last)/1000)
    last=time
    const {keys}=cfg
    const dx=Number(keys.has('right'))-Number(keys.has('left'))
    const dz=Number(keys.has('down'))-Number(keys.has('up'))
    if(cfg.warp){p=cfg.warp;cfg.warp=null}
    p=move(p,dx,dz,dt)
    const n=nearby(p)
    if(n!==near){near=n;onNear(n)}
    const scale=Math.min(2,devicePixelRatio||1)
    const width=Math.max(1,Math.round(canvas.clientWidth*scale)),height=Math.max(1,Math.round(canvas.clientHeight*scale))
    const signature=[p.x,p.z,cfg.day,cfg.skin,width,height,dx,dz].join('/')
    if(signature!==prev){
      prev=signature
      if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
      gl.viewport(0,0,width,height)
      const sky=cfg.day?[.59,.81,.99]:[.095,.094,.22]
      gl.clearColor(...sky,1)
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.uniform3fv(uniforms.sky,sky)
      gl.uniform1f(uniforms.daylight,Number(cfg.day))
      gl.uniform1f(uniforms.aspect,width/height)
      gl.uniform2f(uniforms.pilot,p.x,p.z)
      draw(street,buildings.length/7)
      distance+=dt*12
      const stride=(dx||dz)&&!reduced.matches?Math.sin(distance)*.16:0
      const {x,z}=p,skin=cfg.skin
      const body=mesh([[x,.68,z,.59,.66,.43,skin],[x,1.2,z,.78,.55,.64,'#edfaff'],
        [x,1.23,z+.325,.65,.28,.04,'#131c40'],[x,1.23,z+.36,.4,.07,.04,skin],
        [x,1.59,z,.06,.26,.06,'#f1ecff'],[x,1.74,z,.13,.13,.13,skin],
        ...[-1,1].flatMap(s=>[[x+s*.17,.19,z+s*stride,.25,.36,.31,'#c9ddff'],
        [x+s*.39,.69,z-s*stride,.16,.44,.23,skin]])])
      gl.bindBuffer(gl.ARRAY_BUFFER,bot)
      gl.bufferData(gl.ARRAY_BUFFER,body,gl.DYNAMIC_DRAW)
      draw(bot,body.length/7)
    }
    frame=requestAnimationFrame(paint)
  }
  canvas.addEventListener('webglcontextlost',lost)
  frame=requestAnimationFrame(paint)
  return ()=>{
    stopped=true
    cancelAnimationFrame(frame)
    canvas.removeEventListener('webglcontextlost',lost)
    gl.deleteBuffer(bot);gl.deleteBuffer(street);gl.deleteProgram(program)
  }
}
