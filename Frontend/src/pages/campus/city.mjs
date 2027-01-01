import {labs} from './models.mjs'

// Orthographic projection of a tiled island. Draw the farthest blocks first.
export function city(yaw,selected){
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const depth=(x,y)=>x*s+y*c
  const project=(x,y,z=0)=>[+(400+75*(x*c-y*s)).toFixed(1),+(305+37*depth(x,y)-z).toFixed(1)]
  const poly=(pts,color,opacity=1)=>'<polygon points="'+pts.join(' ')+'" fill="'+color+'" opacity="'+opacity+'"/>'
  const line=(points,color,width=1)=>'<polyline fill="none" points="'+points.join(' ')+'" stroke="'+color+'" stroke-width="'+width+'"/>'
  function block(x,y,r,h,z,tint,windows=false){
    const sq=[[-r,-r],[r,-r],[r,r],[-r,r]]
    const plane=a=>sq.map(([u,v])=>project(x+u,y+v,a))
    const top=plane(h+z),base=plane(z)
    let svg=''
    for(let k=0;k<4;k++){
      const j=(k+1)%4
      const [a,b]=sq[k],[u,v]=sq[j]
      if(depth(a+u,b+v)<0)continue
      const side=[base[k],base[j],top[j],top[k]]
      svg+=poly(side,'#101634')+poly(side,tint,k%2 ? .31 : .13)
      if(windows)for(let f=10;f<h-5;f+=10){
        const point=p=>project(x+a+(u-a)*p,y+b+(v-b)*p,z+f)
        svg+=line([point(.12),point(.88)],'#121633',5)
        svg+=line([point(.12),point(.4+((f+k*3)%5)/10)],tint,2)
      }
      svg+=line([base[k],top[k]],tint,.7)
    }
    return svg+poly(top,tint)+poly(top,'#eefaff',.2)+line([...top,top[0]],'#def7ff',1)
  }
  let out=block(0,0,3.28,34,-38,'#6753ca')+block(0,0,3.22,12,-12,'#293968')
  for(let i=-3;i<=3;i++){
    out+=line([project(i,-3.2),project(i,3.2)],'#526699',1)
    out+=line([project(-3.2,i),project(3.2,i)],'#526699',1)
  }
  for(const x of [-1.5,0,1.5]){
    for(const axis of [0,1]){
      const road=[-3.2,3.2].map(y=>axis?project(x,y,1):project(y,x,1))
      out+=line(road,'#0c1535',11)+line(road,'#6282c6',1)
    }
  }
  const lots=[[-2.3,-2.25,86],[-.74,-2.25,122],[.75,-2.25,66],[2.3,-2.25,94],[-2.3,-.65,60],[2.3,.65,78],[-2.3,2.25,95],[-.75,2.25,62],[.75,2.25,104],[2.3,2.25,56],[0,0,148]]
  const labels=[]
  for(const [x,y,h,i] of lots.map((a,i)=>[...a,i]).sort((a,b)=>depth(a[0],a[1])-depth(b[0],b[1]))){
    const accent=labs[i]?.[3]||'#a3aaff'
    const on=selected===i
    const [cx,cy]=project(x,y,h+44)
    let shape=block(x,y,.64,9,1,accent)
    shape+=block(x,y,.51,13,10,'#5566aa',true)
    shape+=block(x,y,.38,h,23,accent,true)
    shape+=block(x,y,.28,7,h+23,'#313573')
    shape+=block(x,y,.2,7,h+30,accent)
    if(i===10){
      out+=shape+line([[cx,cy],[cx,cy-42]],accent,3)+'<ellipse cx="'+cx+'" cy="'+cy+'" rx="70" ry="20" stroke="#d8ccff" fill="none" stroke-width="3"/><circle cx="'+cx+'" cy="'+(cy-42)+'" r="6" fill="white"/>'
      continue
    }
    out+='<g data-lot="'+i+'">'+shape+'</g>'
    labels.push('<g data-lot="'+i+'" transform="translate('+cx+' '+(cy-20)+')"><circle r="'+(on?23:18)+'" fill="'+(on?accent:'#0b122a')+'" stroke="'+accent+'" stroke-width="2"/><text text-anchor="middle" y="6" font-size="17" font-weight="800" fill="'+(on?'#10132b':'white')+'">'+(i+1)+'</text></g>')
  }
  return out+labels.join('')
}
