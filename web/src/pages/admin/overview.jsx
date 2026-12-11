import { useEffect, useMemo, useState } from 'react'

import { collection, onSnapshot } from 'firebase/firestore'
import { useNavigate } from 'react-router-dom'

import { db } from '../../firebase'
import {
  formatDateTime,
  formatMoney,
  isOnlineNow,
  paymentStatusLabel,
  sortByCreatedDesc,
  timeAgo,
} from '../../lib/admin'

const Overview = () => {
  const navigate = useNavigate()
  const [courses, setCourses] = useState([])
  const [orders, setOrders] = useState([])
  const [users, setUsers] = useState([])
  const [requests, setRequests] = useState([])
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const unsubs = [
      onSnapshot(collection(db, 'courses'), (snap) => {
        setCourses(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
      }),
      onSnapshot(collection(db, 'orders'), (snap) => {
        setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
      }),
      onSnapshot(collection(db, 'users'), (snap) => {
        setUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
      }),
      onSnapshot(collection(db, 'help_requests'), (snap) => {
        setRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
      }),
    ]
    return () => unsubs.forEach((unsub) => unsub())
  }, [])

  const stats = useMemo(() => {
    const revenue = orders.reduce(
      (sum, o) =>
        sum + (o.status === 'successful' ? Number(o.amount || 0) : 0),
      0
    )
    const online = users.filter((u) => isOnlineNow(u, now)).length
    const pending = requests.filter(
      (r) => (r.status || 'pending') !== 'resolved'
    ).length
    const liveProducts = courses.filter((c) => c.published !== false).length
    const issues = orders.filter(
      (o) => o.status === 'cancelled' || o.status === 'failed'
    ).length
    return { revenue, online, pending, liveProducts, issues }
  }, [orders, users, requests, courses, now])

  const recentOrders = useMemo(
    () => sortByCreatedDesc(orders).slice(0, 5),
    [orders]
  )
  const recentRequests = useMemo(
    () => sortByCreatedDesc(requests).slice(0, 4),
    [requests]
  )

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Dashboard</h1>
          <p>Here is what is happening in your store right now.</p>
        </div>
        <div className="adm-page-actions">
          <button
            className="adm-btn ghost"
            onClick={() => navigate('/admin/orders')}
          >
            View orders
          </button>
          <button
            className="adm-btn"
            onClick={() => navigate('/admin/products')}
          >
            Add product
          </button>
        </div>
      </div>

      <div className="adm-stat-grid">
        <article className="adm-stat-card featured">
          <span className="adm-stat-label">Revenue</span>
          <strong className="adm-stat-value">
            {formatMoney(stats.revenue)}
          </strong>
          <span className="adm-stat-hint">
            {orders.length} {orders.length === 1 ? 'order' : 'orders'} total
          </span>
        </article>

        <article className="adm-stat-card">
          <span className="adm-stat-label">Payment issues</span>
          <strong className="adm-stat-value">{stats.issues}</strong>
          <span className="adm-stat-hint">Cancelled or failed attempts</span>
        </article>

        <article className="adm-stat-card">
          <span className="adm-stat-label">Products</span>
          <strong className="adm-stat-value">{courses.length}</strong>
          <span className="adm-stat-hint">
            {stats.liveProducts} live right now
          </span>
        </article>

        <article className="adm-stat-card">
          <span className="adm-stat-label">Customers</span>
          <strong className="adm-stat-value">{users.length}</strong>
          <span className="adm-stat-hint">
            {stats.online} online right now
          </span>
        </article>

        <article className="adm-stat-card">
          <span className="adm-stat-label">Online now</span>
          <strong className="adm-stat-value">{stats.online}</strong>
          <span className="adm-stat-hint">Active in the last 3 minutes</span>
        </article>

        <article className="adm-stat-card">
          <span className="adm-stat-label">Help requests</span>
          <strong className="adm-stat-value">{stats.pending}</strong>
          <span className="adm-stat-hint">Waiting for a reply</span>
        </article>
      </div>

      <div className="adm-grid-2">
        <section className="adm-card">
          <div className="adm-card-head">
            <h2>Recent orders</h2>
            <button
              className="adm-link"
              onClick={() => navigate('/admin/orders')}
            >
              View all
            </button>
          </div>

          {recentOrders.length === 0 ? (
            <p className="adm-empty">No orders yet.</p>
          ) : (
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Course</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="adm-muted">{order.userEmail}</td>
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
                      <td className="adm-muted">
                        {formatDateTime(order.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="adm-card">
          <div className="adm-card-head">
            <h2>Help requests</h2>
            <button
              className="adm-link"
              onClick={() => navigate('/admin/help')}
            >
              View all
            </button>
          </div>

          {recentRequests.length === 0 ? (
            <p className="adm-empty">No help requests yet.</p>
          ) : (
            <ul className="adm-mini-list">
              {recentRequests.map((request) => (
                <li key={request.id}>
                  <div>
                    <strong>{request.email}</strong>
                    <span>{request.message}</span>
                  </div>
                  <small>{timeAgo(request.createdAt, now)}</small>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}

export default Overview
