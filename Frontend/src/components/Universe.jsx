import { useEffect, useRef, useState } from 'react'
import { MoveHorizontal, Pause, Play, RotateCcw } from 'lucide-react'
import { sphereRenderer } from './planet'

const worlds = {
  javascript: ['JavaScript', 216],
  react: ['React', 336],
  nodejs: ['Node.js', 139],
  sql: ['SQL', 54],
}

function Rings({ front }) {
  const id = front ? 'near' : 'far'
  return <svg className={'rings ' + id} viewBox="-320 -90 640 180" aria-hidden="true">
    <defs>
      <linearGradient id={id}>
        <stop stopColor="#659bff"/><stop offset=".24" stopColor="#d6dbff"/>
        <stop offset=".45" stopColor="#988aff"/><stop offset=".76" stopColor="#ffcef6"/>
        <stop offset="1" stopColor="#9874ff"/>
      </linearGradient>
    </defs>
    <g fill="none" stroke={`url(#${id})`}>
      {Array.from({ length: 46 }, (_, i) => {
        const r = 207 + i * 1.7
        const opacity = i > 29 && i < 36 ? .05 : .23 + .48 * Math.sin(i * 36) ** 2
        return <ellipse key={i} rx={r} ry={r * .211} strokeWidth={i === 27 ? 3 : 1.2} opacity={opacity}/>
      })}
      <ellipse rx="292" ry="62" strokeWidth=".8" opacity=".6"/>
      <ellipse rx="300" ry="64" strokeWidth=".5" opacity=".55"/>
    </g>
  </svg>
}

export default function Universe({ courses }) {
  const canvas = useRef(null)
  const stage = useRef(null)
  const rotation = useRef(0)
  const grab = useRef(null)
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const draw = useRef(null)
  const update = useRef(null)
  useEffect(() => {
    const el = stage.current
    const image = new Image()
    image.onload = () => {
      const size = Math.min(620, Math.max(340, Math.round(el.clientWidth * .95)))
      canvas.current.width = size
      canvas.current.height = size
      draw.current = sphereRenderer(canvas.current, image)
      draw.current(rotation.current)
    }
    image.src = '/atmosphere.webp'
    update.current = angle => {
      rotation.current = angle
      canvas.current.setAttribute('aria-valuenow', Math.round(((angle % 360) + 360) % 360))
      draw.current?.(angle)
      const tilt = Math.sin(angle * Math.PI / 180) * 7
      el.style.setProperty('--tilt', (tilt - 20) + 'deg')
      el.querySelectorAll('[data-phase]').forEach(node => {
        const a = (Number(node.dataset.phase) + angle * .6) * Math.PI / 180
        const x = Math.cos(a), y = Math.sin(a)
        node.style.left = 50 + 44 * x + 4.5 * y + '%'
        node.style.top = 50 + 39 * y - 7 * x + '%'
        node.style.setProperty('--depth', 1 + y * .15)
      })
    }
    update.current(rotation.current)
    return () => { image.onload = null; draw.current = null }
  }, [courses])
  useEffect(() => {
    if (paused) return
    const el = stage.current
    let visible = false
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting })
    observer.observe(el)
    let last = 0, timer
    function animate(time) {
      if (visible && time - last > 45 && !document.hidden && !el.matches(':hover,:focus-within') && !grab.current) {
        update.current(rotation.current + .13)
        last = time
      }
      timer = requestAnimationFrame(animate)
    }
    timer = requestAnimationFrame(animate)
    return () => { cancelAnimationFrame(timer); observer.disconnect() }
  }, [paused])
  return <div className="orrery">
    <div className="galaxy" ref={stage}
      onPointerDown={event => {
        if (event.target.closest('a') || event.button !== 0) return
        grab.current = { x: event.clientX, rotation: rotation.current }
        stage.current.setPointerCapture(event.pointerId)
      }}
      onLostPointerCapture={() => { grab.current = null }}
      onPointerMove={event => {
        if (grab.current) update.current(grab.current.rotation + (event.clientX - grab.current.x) * .65)
      }}>
      <div className="orbit-line"/>
      <Rings/>
      <canvas className="giant" width="600" height="600" ref={canvas}
        tabIndex="0" role="slider" aria-label="Rotate course planets" aria-valuemin="0" aria-valuemax="360" aria-valuenow="0"
        onKeyDown={e => {
          if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return
          e.preventDefault()
          update.current(e.key === 'Home' ? 0 : e.key === 'End' ? 360 : rotation.current + (e.key === 'ArrowRight' ? 20 : -20))
        }}/>
      <Rings front/>
      {courses.map(course => {
        const key = course.slug.split('-')[0]
        const world = worlds[key]
        return world && <a key={course.slug} className={'satellite ' + key} data-phase={world[1]} href={'#/learn/' + course.slug}
          aria-label={'Open ' + course.title}>
          <img draggable="false" src={'/' + key + '.webp'} alt=""/><span>{world[0]}</span>
        </a>
      })}
    </div>
    <div className="orbit-controls">
      <button onClick={() => setPaused(!paused)} aria-label={paused ? 'Animate planets' : 'Pause planets'}>{paused ? <Play/> : <Pause/>}</button>
      <MoveHorizontal/> Drag to rotate
      <button aria-label="Reset rotation" onClick={() => update.current(0)}><RotateCcw/></button>
    </div>
  </div>
}
