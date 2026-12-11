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
  formatDateTime,
  formatMoney,
  initialOf,
  pageSlice,
  paymentStatusLabel,
  sortByCreatedDesc,
} from '../../lib/admin'

const PAGE_SIZE = 20

const FailedPayments = () => {
  const { user } = useAuth()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [note, setNote] = useState('')
  const [busyId, setBusyId] = useState('')

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'orders'),
      (snap) => {
        setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setLoading(false)
      },
      (error) => {
        console.error('Failed to load payment issues:', error)
        setLoading(false)
      }
    )
    return () => unsub()
  }, [])

  useEffect(() => {
    setPage(1)
  }, [search])

  const issues = useMemo(
    () =>
      orders.filter(
        (order) =>
          order.status === 'cancelled' || order.status === 'failed'
      ),
    [orders]
  )

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    const sorted = sortByCreatedDesc(issues)
    if (!term) return sorted
    return sorted.filter((order) => {
      const haystack = [
        order.userEmail,
        order.userName,
        order.courseTitle,
        order.reference,
        order.reason,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(term)
    })
  }, [issues, search])

  const paged = useMemo(
    () => pageSlice(filtered, page, PAGE_SIZE),
    [filtered, page]
  )

  const stats = useMemo(() => {
    const cancelled = issues.filter(
      (order) => order.status === 'cancelled'
    ).length
    const failed = issues.filter((order) => order.status === 'failed').length
    return { cancelled, failed, total: issues.length }
  }, [issues])

  const blockCustomer = async (order) => {
    if (!order.uid) {
      setNote('This payment has no linked customer account.')
      return
    }
    if (isAdminEmail(order.userEmail)) {
      setNote('Admin accounts cannot be suspended.')
      return
    }
    if (
      !window.confirm(
        `Suspend ${order.userEmail || 'this customer'}? They will be signed out and blocked from using the store.`
      )
    ) {
      return
    }

    setBusyId(order.id)
    setNote('')
    try {
      await updateDoc(doc(db, 'users', order.uid), {
        isBlocked: true,
        blockedAt: serverTimestamp(),
        blockedReason: 'Suspended from failed payments dashboard.',
        blockedBy: user?.email || 'admin',
      })
      setNote(`${order.userEmail || 'Customer'} suspended.`)
    } catch (error) {
      setNote('Could not suspend customer: ' + error.message)
    } finally {
      setBusyId('')
    }
  }

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Failed payments</h1>
          <p>
            Checkouts that were cancelled or failed before payment completed.
          </p>
        </div>
      </div>

      {note && <div className="adm-note">{note}</div>}

      <div className="adm-stat-grid">
        <article className="adm-stat-card featured">
          <span className="adm-stat-label">Payment issues</span>
          <strong className="adm-stat-value">{stats.total}</strong>
          <span className="adm-stat-hint">Cancelled or failed checkouts</span>
        </article>

        <article className="adm-stat-card">
          <span className="adm-stat-label">Cancelled</span>
          <strong className="adm-stat-value">{stats.cancelled}</strong>
          <span className="adm-stat-hint">Closed the Paystack window</span>
        </article>

        <article className="adm-stat-card">
          <span className="adm-stat-label">Failed</span>
          <strong className="adm-stat-value">{stats.failed}</strong>
          <span className="adm-stat-hint">Could not start checkout</span>
        </article>
      </div>

      <section className="adm-card">
        <div className="adm-card-head">
          <h2>Payment attempts</h2>
          <span className="adm-muted">{filtered.length} records</span>
        </div>

        <div className="adm-toolbar">
          <label className="adm-search">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by customer, course or reason"
            />
          </label>
        </div>

        {loading ? (
          <p className="adm-empty">Loading payment issues…</p>
        ) : paged.total === 0 ? (
          <p className="adm-empty">No cancelled or failed payments yet.</p>
        ) : (
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Course</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Reason</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {paged.items.map((order) => (
                  <tr key={order.id}>
                    <td className="adm-muted">
                      {formatDateTime(order.createdAt)}
                    </td>
                    <td>
                      <div className="adm-user-cell">
                        <span className="adm-avatar">
                          {initialOf(order.userName || order.userEmail)}
                        </span>
                        <div>
                          <div className="adm-strong">
                            {order.userName || 'iLearn member'}
                          </div>
                          <div className="adm-muted">{order.userEmail}</div>
                        </div>
                      </div>
                    </td>
                    <td className="adm-ellipsis">{order.courseTitle}</td>
                    <td className="adm-strong">
                      {formatMoney(order.amount)}
                    </td>
                    <td>
                      <span
                        className={`adm-badge ${
                          order.status || 'pending'
                        }`}
                      >
                        {paymentStatusLabel(order.status)}
                      </span>
                    </td>
                    <td className="adm-muted adm-ellipsis">
                      {order.reason || 'Payment not completed'}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="mini-btn danger"
                        onClick={() => blockCustomer(order)}
                        disabled={
                          busyId === order.id ||
                          !order.uid ||
                          isAdminEmail(order.userEmail)
                        }
                      >
                        {busyId === order.id ? 'Suspending…' : 'Block'}
                      </button>
                    </td>
                  </tr>
                ))}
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

export default FailedPayments
