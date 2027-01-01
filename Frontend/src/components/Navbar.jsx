import { useEffect, useRef, useState } from 'react'
import {
  House, BookOpen, CodeXml, Users, UserRound, Layers, Search, Sun, Moon, X, LogOut,
  ArrowUpRight, LayoutGrid, Telescope, BriefcaseBusiness, GraduationCap, Trophy,
  FolderGit2, Terminal, MessagesSquare, Bell, Orbit, Shield, Files, Award, IdCard,
  Newspaper, Radio, ListChecks, Compass, ClipboardList, Star, Sparkles, ChevronDown,
} from 'lucide-react'
import { useHashLocation, navigate } from '../router'
import { useAuth } from '../auth/AuthContext'
import { useTheme } from '../app/providers/ThemeProvider'
import { api } from '../api'
import { STAFF_ROLES } from './UI'

const main = [['', 'Home', House], ['courses', 'Learn', BookOpen], ['challenges', 'Practice', CodeXml]]
const groups = [
  ['Study', [['campus','3D Campus',Layers], ['developer','Developer Lab',Terminal], ['orbit','Orbit Run',Orbit], ['cargo','Cargo Lab · Python',Layers], ['courses','Courses', BookOpen], ['challenges','Challenges', CodeXml], ['code','Code Lab', Terminal], ['projects','Projects', FolderGit2]]],
  ['Connect', [['community','Community', Users], ['messages','Messages',MessagesSquare], ['news','News', Newspaper], ['leaderboard','Leaderboard',Trophy]]],
  ['Career', [['portfolio','Portfolio', Layers], ['jobs','Jobs', BriefcaseBusiness], ['internships','Internships',Compass], ['applications','Applications',Files]]],
  ['Assessments', [['exams','Exams', GraduationCap], ['enrollments','Enrollments', ClipboardList], ['hall-tickets','Hall tickets', IdCard], ['results','Results', ListChecks]]],
  ['Personal', [['profile','Profile', UserRound], ['skills','Skills',Sparkles], ['achievements','Achievements',Award], ['notifications','Notifications',Bell]]],
]
const desktop = [...main, ['campus', 'Campus', Layers]]
const phone = [...main, groups[1][1][0], groups[4][1][0]]
const aliases = { home:'', learn:'courses', review:'projects', share:'projects' }

export default function Navbar() {
  const path = useHashLocation().split('/')[0]
  const current = Object.hasOwn(aliases, path) ? aliases[path] : path
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const [account, setAccount] = useState(false)
  const [query, setQuery] = useState('')
  const [courses, setCourses] = useState([])
  const header = useRef(null)
  const dialog = useRef(null)
  const trigger = useRef(null)
  const input = useRef(null)
  const staff = STAFF_ROLES.includes(user?.role)
  const sections = [...groups, ['Workspace', [
    ['', 'Home', House], ['map', 'Planet map', Orbit],
    ...(staff ? [['admin','Staff tools',Shield]] : []),
    ...(!user ? [['login','Sign in',Radio], ['register','Get started',Star]] : []),
  ]]]
  const term = query.toLowerCase().trim()
  const results = [...sections.flatMap(([,items]) => items), ...courses].filter(([route,title]) =>
    [route, title, desktop.find(([key]) => key === route)?.[1]].join(' ').toLowerCase().includes(term))

  function open() {
    setAccount(false)
    setQuery('')
    dialog.current.showModal()
    input.current.focus()
    api.get('/courses').then(({ data }) => {
      setCourses(data.courses.map(c => ['learn/' + c.slug, c.title, Telescope]))
    }).catch(() => setCourses([]))
  }
  function close() {
    setAccount(false)
    dialog.current?.close()
  }
  useEffect(() => {
    function key(event) {
      if (event.key === 'Escape' && header.current?.querySelector('.uni-small')) {
        close()
        trigger.current?.focus()
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (dialog.current.open) close()
        else open()
      }
    }
    function outside(event) {
      if (!header.current?.contains(event.target)) setAccount(false)
    }
    window.addEventListener('hashchange', close)
    window.addEventListener('keydown', key)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      window.removeEventListener('hashchange', close)
      window.removeEventListener('keydown', key)
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [])

  function links(items, primary = false) {
    return items.map(([route, title, Icon]) =>
      <a key={route} href={['orbit','cargo','developer'].includes(route) ? '/' + route + '.html' : '#/' + (route === 'profile' && !user ? 'login/profile' : route)}
        aria-current={route === (primary ? current : path) ? 'page' : undefined} onClick={close}>
        <Icon size={18} aria-hidden="true"/>{title}</a>)
  }
  return <header className="uni-header wb-header" ref={header}>
    <aside className="wb-side">
      <a className="wb-brand" href="#/"><img width="35" src="/stamp.svg" alt=""/>UniSphere</a>
      <nav aria-label="Workspace">
        <small>Workspace</small>
        {links(desktop,true)}
        {links([['code','Code Lab',Terminal],['projects','Projects',FolderGit2]],true)}
        <small>Network</small>
        {links([groups[1][1][0],groups[1][1][1],groups[2][1][0],groups[2][1][1]],true)}
        {staff&&links([['admin','Staff tools',Shield]])}
      </nav>
      <button className="wb-all" aria-label="Explore all pages" aria-haspopup="dialog" onClick={open}><LayoutGrid size={18}/>All tools <kbd>⌘ K</kbd></button>
    </aside>
    <div className="uni-width uni-bar command-bar">
      <a href="#/" className="uni-logo" onClick={close}><img src="/stamp.svg" alt="" />UniSphere</a>
      <button className="wb-search" onClick={open}><Search size={18}/>Search courses and tools<kbd>Ctrl K</kbd></button>
      <div className="uni-tools">
        <button aria-label="Search pages and courses" title="Search (Ctrl / ⌘ K)" className="uni-icon launch-search" onClick={open}><Search/></button>
        <button aria-label="Toggle color theme" className="uni-icon" onClick={toggleTheme}>{theme === 'dark' ? <Sun/> : <Moon/>}</button>
        <button aria-label="Explore all pages" className="uni-icon launch-phone" aria-haspopup="dialog" onClick={open}><LayoutGrid/></button>
        {user ? <button ref={trigger} className="uni-account" aria-label="Account menu" aria-expanded={account}
          onClick={() => setAccount(!account)}><span>{user.fullname?.firstname?.[0] || 'U'}</span><ChevronDown size={15}/></button> :
          <><a href="#/login" className="uni-login">Sign in</a><a className="uni-btn" href="#/register">Get started <ArrowUpRight size={16}/></a></>}
      </div>
      {account && user && <div className="uni-dropdown uni-small">
        {links([groups[4][1][0],groups[4][1][3],groups[1][1][1],...(staff ? [['admin','Staff tools', Shield]] : [])])}
        <button onClick={async () => { close(); await logout(); navigate('/') }}><LogOut size={16}/> Sign out</button>
      </div>}
    </div>
    <nav aria-label="Mobile" className="phone-dock">{links(phone, true)}</nav>
    <dialog ref={dialog} className="launcher" aria-label="Explore UniSphere" onClick={e => { if (e.target === dialog.current) close() }}>
      <div>
        <div className="launch-head uni-row"><Search size={22}/><input ref={input} aria-label="Search" placeholder="Find a page or course" value={query}
          onChange={e => setQuery(e.target.value)} onKeyDown={e => {
            if (e.key === 'Enter' && term && results.length) { close(); if (['orbit','cargo','developer'].includes(results[0][0])) { window.location.assign('/' + results[0][0] + '.html'); return } navigate(results[0][0] === 'profile' && !user ? 'login/profile' : results[0][0]) }
          }}/><kbd>Ctrl / ⌘ K</kbd><button className="uni-icon" aria-label="Close search" onClick={close}><X/></button></div>
        {term ? <div className="launch-results">{results.length ? links(results) : <p role="status">No matches found.</p>}</div> :
          <div className="launch-grid">{sections.map(([name, items]) => <section key={name}>
            <h2>{name}</h2>{links(items)}</section>)}</div>}
      </div>
    </dialog>
  </header>
}
