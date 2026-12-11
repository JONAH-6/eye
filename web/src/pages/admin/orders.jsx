import { useEffect, useMemo, useState } from 'react'

import { collection, onSnapshot } from 'firebase/firestore'

import AdminPager from '../../components/AdminPager'
import { db } from '../../firebase'
import {
  formatDateTime,
  formatMoney,
  pageSlice,
  paymentStatusLabel,
  sortByCreatedDesc,
} from '../../lib/admin'

const PAGE_SIZE = 20

const Orders = () => {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'orders'),
      (snap) => {
        setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
        setLoading(false)
      },
      (error) => {
        console.error('Failed to load orders:', error)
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
    const sorted = sortByCreatedDesc(orders)
    if (!term) return sorted
    return sorted.filter((order) => {
      const haystack = [
        order.userEmail,
        order.userName,
        order.courseTitle,
        order.reference,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(term)
    })
  }, [orders, search])

  const paged = useMemo(
    () => pageSlice(filtered, page, PAGE_SIZE),
    [filtered, page]
  )

  const stats = useMemo(() => {
    const paid = orders.filter((o) => o.status === 'successful')
    const revenue = paid.reduce((sum, o) => sum + Number(o.amount || 0), 0)
    const average = paid.length ? revenue / paid.length : 0
    const issues = orders.filter(
      (o) => o.status === 'cancelled' || o.status === 'failed'
    ).length
    return { revenue, paid: paid.length, average, issues }
  }, [orders])

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Orders</h1>
          <p>Every purchase and payment in one place.</p>
        </div>
      </div>

      <div className="adm-stat-grid">
        <article className="adm-stat-card featured">
          <span className="adm-stat-label">Total revenue</span>
          <strong className="adm-stat-value">
            {formatMoney(stats.revenue)}
          </strong>
          <span className="adm-stat-hint">{stats.paid} paid orders</span>
        </article>

        <article className="adm-stat-card">
          <span className="adm-stat-label">Paid orders</span>
          <strong className="adm-stat-value">{stats.paid}</strong>
          <span className="adm-stat-hint">Successful checkouts</span>
        </article>

        <article className="adm-stat-card">
          <span className="adm-stat-label">Average order</span>
          <strong className="adm-stat-value">
            {formatMoney(stats.average)}
          </strong>
          <span className="adm-stat-hint">Per successful payment</span>
        </article>

        <article className="adm-stat-card">
          <span className="adm-stat-label">Cancelled / failed</span>
          <strong className="adm-stat-value">{stats.issues}</strong>
          <span className="adm-stat-hint">Checkouts not completed</span>
        </article>
      </div>

      <section className="adm-card">
        <div className="adm-card-head">
          <h2>Payments</h2>
          <span className="adm-muted">{filtered.length} orders</span>
        </div>

        <div className="adm-toolbar">
          <label className="adm-search">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by customer, course or reference"
            />
          </label>
        </div>

        {loading ? (
          <p className="adm-empty">Loading orders…</p>
        ) : paged.total === 0 ? (
          <p className="adm-empty">No orders match this search yet.</p>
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
                  <th>Reference</th>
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
                          {(order.userName || order.userEmail || 'E')
                            .charAt(0)
                            .toUpperCase()}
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
                    <td className="adm-strong">{formatMoney(order.amount)}</td>
                    <td>
                      <span
                        className={`adm-badge ${
                          order.status || 'pending'
                        }`}
                      >
                        {paymentStatusLabel(order.status)}
                      </span>
                    </td>
                    <td className="adm-muted">
                      {order.reference || '—'}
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

export default Orders
