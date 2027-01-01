import { labs } from './models.mjs'

export const sites=labs.map(([,name,,color],i)=>({
  x:i%2?5:-5,z:-Math.floor(i/2)*7,name,color
}))
export const skins=['#71ecff','#ffab66','#c997ff','#ffdf75']
export const unlock=[0,3,6,10]
export function move(p,dx,dz,dt){
  const factor=5*Math.min(dt,.06)/Math.max(1,Math.hypot(dx,dz))
  return {x:Math.max(-2.9,Math.min(2.9,p.x+dx*factor)),
    z:Math.max(-31,Math.min(3,p.z+dz*factor))}
}
export function nearby(p){
  return sites.findIndex(b=>Math.hypot(p.x-b.x,p.z-b.z)<3.6)
}
export function calendar(day){
  const monday=day-((day+3)%7)
  return {monday,daily:day%sites.length,weekly:[0,3,6].map(k=>(Math.floor(monday/7)+k)%sites.length)}
}
export function rewards(done,log,day){
  const {monday,daily,weekly}=calendar(day)
  const count=done.filter(Boolean).length
  const dailyDone=log[daily]===day
  const progress=weekly.filter(i=>Number.isInteger(log[i])&&log[i]>=monday&&log[i]<=day).length
  return {count,daily,dailyDone,weekly,progress,rank:['Visitor','Builder','Architect','Pioneer'][unlock.filter(n=>n<=count).length-1]}
}
export function record(log,i,day){
  return {...log,[i]:day}
}
