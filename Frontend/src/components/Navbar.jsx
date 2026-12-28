import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Search, Sun, Moon, Menu, X, LogOut, ArrowUpRight } from 'lucide-react'
import { useHashLocation, navigate } from '../router'
import { useAuth } from '../auth/AuthContext'
import { useTheme } from '../app/providers/ThemeProvider'
import { api } from '../api'
import { STAFF_ROLES } from './UI'

const primary = { '': 'Home', courses: 'Courses', code: 'Code Lab', projects: 'Projects' }
const extra = {
  challenges: 'Challenges', exams: 'Exams', results: 'Results', enrollments: 'Enrollments',
  'hall-tickets': 'Hall tickets', skills: 'Skills', jobs: 'Jobs', internships: 'Internships',
  applications: 'Applications', portfolio: 'Portfolio', community: 'Community',
  leaderboard: 'Leaderboard', achievements: 'Achievements', news: 'News', messages: 'Messages',
  notifications: 'Notifications', profile: 'Profile',
}

export default function Navbar() {
  const path = useHashLocation().split('/')[0]
  const current = path === 'learn' ? 'courses' : path === 'home' ? '' : path
  const { user, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const [menu, setMenu] = useState('')
  const [query, setQuery] = useState('')
  const [courses, setCourses] = useState({})
  const header = useRef(null)
  const search = useRef(null)
  const more = STAFF_ROLES.includes(user?.role) ? { ...extra, admin: 'Admin workspace' } : extra
  const pages = { ...primary, ...more, ...courses }

  function openSearch() {
    setMenu('')
    setQuery('')
    search.current.showModal()
    api.get('/courses').then(({ data }) => {
      setCourses(Object.fromEntries(data.courses.map(c => ['learn/' + c.slug, c.title])))
    }).catch(() => setCourses({}))
  }
  useEffect(() => {
    function key(event) {
      if (event.key === 'Escape') setMenu('')
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        openSearch()
      }
    }
    function outside(event) {
      if (!header.current?.contains(event.target)) setMenu('')
    }
    window.addEventListener('keydown', key)
    document.addEventListener('pointerdown', outside)
    return () => {
      window.removeEventListener('keydown', key)
      document.removeEventListener('pointerdown', outside)
    }
  }, [])

  function links(items) {
    return Object.entries(items).map(([route, title]) =>
      <a key={route} href={'#/' + route} aria-current={route === current ? 'page' : undefined}
        onClick={() => { setMenu(''); search.current.close() }}>{title}</a>)
  }
  const matches = Object.entries(pages).filter(([, title]) => title.toLowerCase().includes(query.toLowerCase().trim()))
  return <header className="uni-header" ref={header}>
    <div className="uni-width uni-bar">
      <a href="#/" className="uni-logo" onClick={() => setMenu('')}><img src="/favicon.svg" alt="" />UniSphere</a>
      <nav aria-label="Main">{links(primary)}
        <button aria-expanded={menu === 'more'} onClick={() => setMenu(menu === 'more' ? '' : 'more')}>More <ChevronDown size={15}/></button>
      </nav>
      <div className="uni-tools">
        <button aria-label="Search pages and courses" className="uni-icon" onClick={openSearch}><Search/></button>
        <button aria-label="Toggle color theme" className="uni-icon" onClick={toggleTheme}>{theme === 'dark' ? <Sun/> : <Moon/>}</button>
        {user ? <button className="uni-account" aria-expanded={menu === 'account'} onClick={() => setMenu(menu === 'account' ? '' : 'account')}>
          {user.fullname?.firstname || 'Account'} <ChevronDown size={15}/></button> :
          <><a href="#/login" className="uni-login">Sign in</a><a className="uni-btn" href="#/register">Get started <ArrowUpRight size={16}/></a></>}
        <button className="uni-icon uni-hamburger" aria-label="Navigation menu" aria-expanded={menu === 'mobile'} onClick={() => setMenu(menu === 'mobile' ? '' : 'mobile')}>{menu === 'mobile' ? <X/> : <Menu/>}</button>
      </div>
      {menu && <div className={'uni-dropdown ' + (menu === 'account' ? 'uni-small' : '')}>
        {menu === 'mobile' && links(primary)}
        {links(menu === 'account' ? { profile: 'Profile', notifications: 'Notifications', messages: 'Messages' } : more)}
        {user && menu !== 'more' && <button onClick={async () => { setMenu(''); await logout(); navigate('/') }}><LogOut size={16}/> Sign out</button>}
        {!user && menu === 'mobile' && links({ login: 'Sign in', register: 'Get started' })}
      </div>}
    </div>
    <dialog ref={search} className="uni-search" aria-label="Find a page or course">
      <div className="uni-row"><Search size={20}/><input autoFocus aria-label="Search" placeholder="Find a course or page" value={query}
        onChange={e => setQuery(e.target.value)} onKeyDown={e => {
          if (e.key === 'Enter' && matches.length) { search.current.close(); navigate(matches[0][0]) }
        }}/><button className="uni-icon" aria-label="Close search" onClick={() => search.current.close()}><X/></button></div>
      {matches.length ? links(Object.fromEntries(matches)) : <p>No matches found.</p>}
    </dialog>
  </header>
}
