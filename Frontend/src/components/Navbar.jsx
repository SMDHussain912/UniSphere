import { useMemo, useState } from 'react'
import { useHashLocation, navigate } from '../router'
import { useAuth } from '../auth/AuthContext'
import { STAFF_ROLES } from './UI'
import ThemeToggle from './ui/ThemeToggle'

function getNavigationGroups(user) {
  const isStaff = Boolean(user && STAFF_ROLES.includes(user.role))

  const groups = [
    { label: 'Overview', items: [{ label: 'Dashboard', to: '/' }] },
    { label: 'Learn', items: [{ label: 'Courses', to: '/courses' }, { label: 'Learning Paths', to: '/learn' }, { label: 'My Learning', to: '/courses' }] },
    { label: 'Practice', items: [{ label: 'Code Lab', to: '/code' }, { label: 'Challenges', to: '/challenges' }, { label: 'Projects', to: '/projects' }] },
    { label: 'Assessments', items: [{ label: 'Exams', to: '/exams' }, { label: 'Results', to: '/results' }, { label: 'Certificates', to: '/results', disabled: true }] },
    { label: 'Career', items: [{ label: 'Jobs', to: '/jobs' }, { label: 'Internships', to: '/internships' }, { label: 'Applications', to: '/applications' }, { label: 'Portfolio', to: '/portfolio' }] },
    { label: 'Community', items: [{ label: 'Feed', to: '/community' }, { label: 'Groups', to: '/community', disabled: true }] },
    { label: 'Communication', items: [{ label: 'Messages', to: '/messages' }] },
    { label: 'AI', items: [{ label: 'AI Assistant', to: '/ai', disabled: true }] },
    { label: 'Account', items: [{ label: 'Profile', to: '/profile' }, { label: 'Settings', to: '/profile', disabled: true }] },
  ]

  if (isStaff) {
    groups.push({ label: 'Administration', items: [{ label: 'Admin Workspace', to: '/admin' }] })
  }

  return groups
}

export function AppSidebar({ collapsed = false }) {
  const { user } = useAuth()
  const path = useHashLocation()
  const groups = useMemo(() => getNavigationGroups(user), [user])

  return (
    <aside className={`app-sidebar ${collapsed ? 'is-collapsed' : ''}`} aria-label="Primary navigation">
      <nav className="sidebar-nav" aria-label="Sidebar navigation">
        <div className="sidebar-brand">
          <span className="brand-mark">U</span>
          {!collapsed && (
            <div>
              <span className="brand-name">UniSphere</span>
              <small>{user ? user.role || 'Student' : 'Guest'}</small>
            </div>
          )}
        </div>

        {groups.map((group) => (
          <div key={group.label} className="sidebar-group">
            {!collapsed && <div className="sidebar-group__label">{group.label}</div>}
            <div className="sidebar-group__items">
              {group.items.map((item) => {
                const active = Boolean(item.to) && (path === item.to.replace(/\/$/, '') || path.startsWith(`${item.to.replace(/\/$/, '')}/`))
                const itemClassName = `sidebar-link ${active ? 'is-active' : ''} ${item.disabled ? 'is-placeholder' : ''}`

                if (item.disabled) {
                  return (
                    <button key={item.label} type="button" className={itemClassName} disabled aria-disabled="true">
                      {!collapsed && <span>{item.label}</span>}
                      {!collapsed && <span className="sidebar-link__meta">Soon</span>}
                    </button>
                  )
                }

                return (
                  <a key={item.label} href={`#${item.to}`} className={itemClassName} aria-current={active ? 'page' : undefined}>
                    {!collapsed && <span>{item.label}</span>}
                  </a>
                )
              })}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  )
}

export default function Navbar() {
  const { user, logout } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [search, setSearch] = useState('')

  const path = useHashLocation()
  const name = user ? user.fullname?.firstname || user.email : ''
  const isStaff = user && STAFF_ROLES.includes(user.role)

  const closeMobileMenu = () => setMobileOpen(false)

  const handleLogout = async () => {
    try {
      await logout()
    } catch {
      console.error('Unable to complete server logout request')
    } finally {
      closeMobileMenu()
      setProfileOpen(false)
      navigate('/')
    }
  }

  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <div className="topbar-left">
            <button type="button" className="topbar-toggle" aria-label="Toggle sidebar" onClick={() => setSidebarCollapsed((value) => !value)}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M3 6h18M3 12h18M3 18h18" />
              </svg>
            </button>
            <a href="#/" className="brand" aria-label="UniSphere home">
              <span className="mark">U</span>
              <span className="brand-text">UniSphere</span>
            </a>
          </div>

          <div className="topbar-search" role="search">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search" aria-label="Search UniSphere" />
          </div>

          <div className="topbar-actions">
            <a href="#/notifications" className={`topbar-icon ${path === 'notifications' ? 'is-active' : ''}`} aria-label="Notifications">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2a2 2 0 01-.6 1.4L4 17h5" />
                <path d="M10 21a2 2 0 004 0" />
              </svg>
              <span className="notification-dot" aria-hidden="true" />
            </a>

            <ThemeToggle />

            {user ? (
              <div className="profile-menu">
                <button type="button" className="profile-button" aria-label="User menu" aria-expanded={profileOpen} onClick={() => setProfileOpen((value) => !value)}>
                  <span className="avatar avatar--sm">{(name || 'U').slice(0, 1).toUpperCase()}</span>
                  <span>{name}</span>
                </button>
                {profileOpen && (
                  <div className="profile-menu__panel">
                    <a href="#/profile" onClick={() => setProfileOpen(false)}>Profile</a>
                    <a href="#/portfolio" onClick={() => setProfileOpen(false)}>Portfolio</a>
                    <a href="#/notifications" onClick={() => setProfileOpen(false)}>Notifications</a>
                    <button type="button" className="profile-menu__logout" onClick={handleLogout}>Logout</button>
                  </div>
                )}
              </div>
            ) : (
              <div className="auth-actions">
                <a href="#/login" className="btn btn-ghost btn-sm">Login</a>
                <a href="#/register" className="btn btn-primary btn-sm">Register</a>
              </div>
            )}
          </div>

          <button type="button" className="nav-mobile-toggle" aria-label="Toggle mobile menu" aria-expanded={mobileOpen} onClick={() => setMobileOpen((value) => !value)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              {mobileOpen ? <><path d="M18 6L6 18" /><path d="M6 6l12 12" /></> : <><path d="M3 12h18" /><path d="M3 6h18" /><path d="M3 18h18" /></>}
            </svg>
          </button>
        </div>
      </header>

      <div className="workspace-shell">
        <AppSidebar collapsed={sidebarCollapsed} />
      </div>

      <div className={`sidebar-backdrop ${mobileOpen ? 'is-visible' : ''}`} aria-hidden="true" onClick={closeMobileMenu} />

      <div className={`mobile-nav-panel ${mobileOpen ? 'is-open' : ''}`} aria-label="Mobile navigation panel">
        <div className="mobile-nav-panel__header">
          <span>Navigation</span>
          <button type="button" className="topbar-toggle" aria-label="Close navigation" onClick={closeMobileMenu}>×</button>
        </div>

        <nav className="mobile-nav-panel__content">
          {getNavigationGroups(user).map((group) => (
            <div key={group.label} className="mobile-nav-panel__group">
              <div className="sidebar-group__label">{group.label}</div>
              {group.items.map((item) => {
                if (item.disabled) {
                  return <button key={item.label} type="button" className="sidebar-link is-placeholder" disabled aria-disabled="true">{item.label}</button>
                }
                return (
                  <a key={item.label} href={`#${item.to}`} className="sidebar-link" onClick={closeMobileMenu}>
                    {item.label}
                  </a>
                )
              })}
            </div>
          ))}

          {isStaff && (
            <div className="mobile-nav-panel__group">
              <div className="sidebar-group__label">Admin</div>
              <a href="#/admin" className="sidebar-link" onClick={closeMobileMenu}>Admin Workspace</a>
            </div>
          )}
        </nav>
      </div>
    </>
  )
}
