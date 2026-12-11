import { useEffect, useMemo, useState } from 'react'

import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore'

import AdminPager from '../../components/AdminPager'
import { useAuth } from '../../context/authcontext'
import { db } from '../../firebase'
import {
  formatDateTime,
  pageSlice,
  sortByCreatedDesc,
  timeAgo,
} from '../../lib/admin'

const PAGE_SIZE = 10

const filters = [
  { key: 'pending', label: 'Open' },
  { key: 'resolved', label: 'Resolved' },
  { key: 'all', label: 'All' },
]

const AdminHelp = () => {
  const { user } = useAuth()
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('pending')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [now, setNow] = useState(Date.now())
  const [note, setNote] = useState('')

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'help_requests'),
      (snap) => {
        setRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setLoading(false)
      },
      (error) => {
        console.error('Failed to load help requests:', error)
        setLoading(false)
      }
    )
    return () => unsub()
  }, [])

  useEffect(() => {
    setPage(1)
  }, [filter, search])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return sortByCreatedDesc(requests).filter((request) => {
      const status = request.status || 'pending'
      if (filter !== 'all' && status !== filter) return false
      if (!term) return true
      return [request.email, request.name, request.message]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(term)
    })
  }, [requests, filter, search])

  const paged = useMemo(
    () => pageSlice(filtered, page, PAGE_SIZE),
    [filtered, page]
  )

  const stats = useMemo(() => {
    const resolved = requests.filter(
      (r) => (r.status || 'pending') === 'resolved'
    ).length
    return { total: requests.length, resolved, pending: requests.length - resolved }
  }, [requests])

  const flash = (message) => {
    setNote(message)
    window.setTimeout(() => setNote(''), 3200)
  }

  const setStatus = async (request, status) => {
    try {
      await updateDoc(doc(db, 'help_requests', request.id), {
        status,
        resolvedAt: status === 'resolved' ? serverTimestamp() : null,
        resolvedBy: status === 'resolved' ? user?.email || '' : null,
      })
      flash(status === 'resolved' ? 'Marked as resolved.' : 'Reopened request.')
    } catch (error) {
      flash('Could not update request: ' + error.message)
    }
  }

  const removeRequest = async (request) => {
    if (!window.confirm('Delete this help request?')) return
    try {
      await deleteDoc(doc(db, 'help_requests', request.id))
      flash('Request deleted.')
    } catch (error) {
      flash('Could not delete request: ' + error.message)
    }
  }

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Help requests</h1>
          <p>Messages sent from the Help button inside the store.</p>
        </div>
      </div>

      {note && <div className="adm-note">{note}</div>}

      <div className="adm-stat-grid">
        <article className="adm-stat-card featured">
          <span className="adm-stat-label">Open requests</span>
          <strong className="adm-stat-value">{stats.pending}</strong>
          <span className="adm-stat-hint">Waiting for your reply</span>
        </article>

        <article className="adm-stat-card">
          <span className="adm-stat-label">Resolved</span>
          <strong className="adm-stat-value">{stats.resolved}</strong>
          <span className="adm-stat-hint">Closed by you</span>
        </article>

        <article className="adm-stat-card">
          <span className="adm-stat-label">All requests</span>
          <strong className="adm-stat-value">{stats.total}</strong>
          <span className="adm-stat-hint">Since launch</span>
        </article>
      </div>

      <section className="adm-card">
        <div className="adm-card-head">
          <h2>Inbox</h2>
          <span className="adm-muted">{filtered.length} shown</span>
        </div>

        <div className="adm-toolbar">
          <label className="adm-search">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by email or message"
            />
          </label>
        </div>

        <div className="adm-chip-row">
          {filters.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`adm-chip${filter === item.key ? ' active' : ''}`}
              onClick={() => setFilter(item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div style={{ marginTop: 14 }}>
          {loading ? (
            <p className="adm-empty">Loading requests…</p>
          ) : paged.total === 0 ? (
            <p className="adm-empty">No help requests in this view.</p>
          ) : (
            paged.items.map((request) => {
              const resolved =
                (request.status || 'pending') === 'resolved'
              return (
                <article key={request.id} className="adm-help-card">
                  <div className="adm-help-head">
                    <div className="adm-help-who">
                      <strong>{request.name || request.email || 'iLearn member'}</strong>
                      <span>{request.email}</span>
                    </div>
                    <div className="adm-row-meta">
                      <span
                        className={`adm-badge ${
                          resolved ? 'resolved' : 'pending'
                        }`}
                      >
                        {resolved ? 'Resolved' : 'Open'}
                      </span>
                      <span
                        className="adm-muted"
                        title={formatDateTime(request.createdAt)}
                      >
                        {timeAgo(request.createdAt, now)}
                      </span>
                    </div>
                  </div>

                  <p className="adm-help-msg">{request.message}</p>

                  <div className="adm-help-actions">
                    <button
                      className="mini-btn"
                      onClick={() =>
                        setStatus(request, resolved ? 'pending' : 'resolved')
                      }
                    >
                      {resolved ? 'Reopen' : 'Mark resolved'}
                    </button>
                    <button
                      className="mini-btn danger"
                      onClick={() => removeRequest(request)}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              )
            })
          )}
        </div>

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

export default AdminHelp
