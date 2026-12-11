import { useEffect, useState } from 'react'

import { collection, onSnapshot } from 'firebase/firestore'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'

import PageTransition from './PageTransition'
import { PLATFORM_NAME } from '../config'
import { useAuth } from '../context/authcontext'
import { db } from '../firebase'

const navItems = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/products', label: 'Products' },
  { to: '/admin/orders', label: 'Orders' },
  { to: '/admin/failed-payments', label: 'Failed payments' },
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/help', label: 'Help' },
  { to: '/admin/settings', label: 'Settings' },
]

const AdminLayout = () => {
  const { user, loading, isAdmin, signInWithGoogle, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [pendingHelp, setPendingHelp] = useState(0)

  useEffect(() => {
    if (!isAdmin) return undefined
    const unsub = onSnapshot(
      collection(db, 'help_requests'),
      (snap) => {
        let count = 0
        snap.forEach((d) => {
          if ((d.data().status || 'pending') !== 'resolved') count += 1
        })
        setPendingHelp(count)
      },
      (error) => console.error('Failed to load help count:', error)
    )
    return () => unsub()
  }, [isAdmin])

  if (loading) {
    return <div className="page-state">Checking authorization…</div>
  }

  if (!user) {
    return (
      <div className="admin-gate">
        <div className="admin-gate-card">
          <h2>{PLATFORM_NAME} Admin</h2>
          <p>Sign in to manage your marketplace.</p>
          <button className="google-btn" onClick={signInWithGoogle}>
            <img
              src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
              alt=""
            />
            Sign in with Google
          </button>
          <button className="back-btn" onClick={() => navigate('/')}>
            Back to store
          </button>
        </div>
      </div>
    )
  }

  if (!isAdmin) {
    return (
      <div className="admin-gate">
        <div className="admin-gate-card">
          <h2>Access denied</h2>
          <p>
            You are signed in as <strong>{user.email}</strong>. This account is
            not allowed to manage {PLATFORM_NAME}.
          </p>
          <button className="back-btn" onClick={logout}>
            Sign out
          </button>
          <button className="back-btn" onClick={() => navigate('/')}>
            Back to store
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <button
          type="button"
          className="admin-side-brand"
          onClick={() => navigate('/admin')}
        >
          <span className="admin-side-name">{PLATFORM_NAME}</span>
          <span className="admin-side-tag">Admin</span>
        </button>

        <nav className="admin-side-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `admin-side-link${isActive ? ' active' : ''}`
              }
            >
              <span>{item.label}</span>
              {item.label === 'Help' && pendingHelp > 0 && (
                <span className="admin-side-count">{pendingHelp}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="admin-side-foot">
          <span className="admin-side-email" title={user.email}>
            {user.email}
          </span>
          <button className="admin-side-logout" onClick={logout}>
            Log out
          </button>
        </div>
      </aside>

      <div className="admin-workspace">
        <header className="admin-topbar">
          <div className="admin-topbar-title">
            <span className="admin-topbar-kicker">iLearn workspace</span>
            <span className="admin-topbar-sub">Signed in as {user.email}</span>
          </div>
          <div className="admin-topbar-actions">
            <button className="adm-btn ghost" onClick={() => navigate('/')}>
              View store
            </button>
            <button className="adm-btn ghost" onClick={logout}>
              Log out
            </button>
          </div>
        </header>

        <main className="admin-content">
          <PageTransition key={location.pathname}>
            <Outlet />
          </PageTransition>
        </main>
      </div>
    </div>
  )
}

export default AdminLayout
