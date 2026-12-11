import { useEffect, useMemo, useState } from 'react'

import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore'

import AdminPager from '../../components/AdminPager'
import { isAdminEmail } from '../../config'
import { useAuth } from '../../context/authcontext'
import { db } from '../../firebase'
import {
  formatDate,
  formatDateTime,
  initialOf,
  isOnlineNow,
  pageSlice,
} from '../../lib/admin'

const PAGE_SIZE = 20
const DAY_MS = 24 * 60 * 60 * 1000

const Users = () => {
  const { user } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [now, setNow] = useState(Date.now())
  const [busyId, setBusyId] = useState('')
  const [actionNote, setActionNote] = useState('')

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        setUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setError('')
        setLoading(false)
      },
      (snapshotError) => {
        console.error('Failed to load users:', snapshotError)
        setError(
          snapshotError?.code === 'permission-denied'
            ? 'Permission denied. Publish firestore.rules in Firebase Console → Firestore → Rules.'
            : snapshotError?.message || 'Could not load customers.'
        )
        setLoading(false)
      }
    )
    return () => unsub()
  }, [])

  useEffect(() => {
    setPage(1)
  }, [search])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    const stamp = (entry) =>
      entry.lastActive?.toMillis?.() ??
      entry.lastLogin?.toMillis?.() ??
      entry.joinedAt?.toMillis?.() ??
      entry.createdAt?.toMillis?.() ??
      0
    const sorted = [...users].sort((a, b) => stamp(b) - stamp(a))
    if (!term) return sorted
    return sorted.filter((entry) =>
      [entry.email, entry.displayName]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(term)
    )
  }, [users, search])

  const paged = useMemo(
    () => pageSlice(filtered, page, PAGE_SIZE),
    [filtered, page]
  )

  const stats = useMemo(() => {
    const online = users.filter((entry) => isOnlineNow(entry, now)).length
    const activeToday = users.filter((entry) => {
      const last = entry.lastActive?.toMillis?.()
      return !!last && now - last < DAY_MS
    }).length
    const blocked = users.filter((entry) => entry.isBlocked).length
    return { online, activeToday, blocked }
  }, [users, now])

  const toggleBlock = async (entry) => {
    if (isAdminEmail(entry.email)) {
      setActionNote('Admin accounts cannot be suspended.')
      return
    }

    const next = !entry.isBlocked
    if (
      next &&
      !window.confirm(
        `Suspend ${entry.email || 'this customer'}? They will be signed out and blocked from using the store.`
      )
    ) {
      return
    }

    setBusyId(entry.id)
    setActionNote('')
    try {
      await updateDoc(
        doc(db, 'users', entry.id),
        next
          ? {
              isBlocked: true,
              blockedAt: serverTimestamp(),
              blockedReason: 'Suspended by admin.',
              blockedBy: user?.email || 'admin',
            }
          : {
              isBlocked: false,
              blockedAt: null,
              blockedReason: null,
              blockedBy: null,
              paymentCancellations: 0,
            }
      )
      setActionNote(
        next
          ? `${entry.email || 'Customer'} suspended.`
          : `${entry.email || 'Customer'} restored. Cancellation count reset.`
      )
    } catch (error) {
      setActionNote('Could not update account: ' + error.message)
    } finally {
      setBusyId('')
    }
  }

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Customers</h1>
          <p>Everyone who signed in, when they logged in and who is online.</p>
        </div>
      </div>

      <div className="adm-stat-grid">
        <article className="adm-stat-card">
          <span className="adm-stat-label">Total customers</span>
          <strong className="adm-stat-value">{users.length}</strong>
          <span className="adm-stat-hint">Accounts that signed in</span>
        </article>

        <article className="adm-stat-card featured">
          <span className="adm-stat-label">Online now</span>
          <strong className="adm-stat-value">{stats.online}</strong>
          <span className="adm-stat-hint">Active in the last 3 minutes</span>
        </article>

        <article className="adm-stat-card">
          <span className="adm-stat-label">Active today</span>
          <strong className="adm-stat-value">{stats.activeToday}</strong>
          <span className="adm-stat-hint">Seen in the last 24 hours</span>
        </article>

        <article className="adm-stat-card">
          <span className="adm-stat-label">Suspended</span>
          <strong className="adm-stat-value">{stats.blocked}</strong>
          <span className="adm-stat-hint">Blocked from the store</span>
        </article>
      </div>

      {actionNote && <div className="adm-note">{actionNote}</div>}

      <section className="adm-card">
        <div className="adm-card-head">
          <h2>All customers</h2>
          <span className="adm-muted">{filtered.length} accounts</span>
        </div>

        <div className="adm-toolbar">
          <label className="adm-search">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name or email"
            />
          </label>
        </div>

        {error && paged.total > 0 && (
          <p className="adm-empty">{error}</p>
        )}

        {loading ? (
          <p className="adm-empty">Loading customers…</p>
        ) : paged.total === 0 ? (
          <p className="adm-empty">
            {error || 'No customers match this search yet.'}
          </p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Email</th>
                  <th>Joined</th>
                  <th>Last login</th>
                  <th>Cancels</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paged.items.map((entry) => {
                  const online = isOnlineNow(entry, now)
                  return (
                    <tr key={entry.id}>
                      <td>
                        <div className="adm-user-cell">
                          <span className="adm-avatar">
                            {entry.photoURL ? (
                              <img src={entry.photoURL} alt="" />
                            ) : (
                              initialOf(entry.displayName || entry.email)
                            )}
                          </span>
                          <span className="adm-strong">
                            {entry.displayName || 'iLearn member'}
                          </span>
                        </div>
                      </td>
                      <td className="adm-muted">{entry.email || '—'}</td>
                      <td className="adm-muted">
                        {formatDate(entry.joinedAt)}
                      </td>
                      <td className="adm-muted">
                        {formatDateTime(entry.lastLogin)}
                      </td>
                      <td className="adm-muted">
                        {entry.paymentCancellations || 0}
                      </td>
                      <td>
                        <span
                          className={`adm-badge ${
                            entry.isBlocked
                              ? 'blocked'
                              : online
                                ? 'online'
                                : 'offline'
                          }`}
                        >
                          {entry.isBlocked
                            ? 'Suspended'
                            : online
                              ? 'Online'
                              : 'Offline'}
                        </span>
                      </td>
                      <td>
                        {isAdminEmail(entry.email) ? (
                          <span className="adm-muted">Admin</span>
                        ) : (
                          <button
                            type="button"
                            className={`mini-btn ${
                              entry.isBlocked ? '' : 'danger'
                            }`}
                            onClick={() => toggleBlock(entry)}
                            disabled={busyId === entry.id}
                          >
                            {busyId === entry.id
                              ? 'Saving…'
                              : entry.isBlocked
                                ? 'Unblock'
                                : 'Block'}
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <AdminPager
          total={paged.total}
          start={paged.start}
          end={paged.end}
          page={paged.page}
          totalPages={paged.totalPages}
          onPage={setPage}
        />
      </section>
    </>
  )
}

export default Users
