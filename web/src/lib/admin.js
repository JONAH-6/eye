import { CURRENCY_SYMBOL } from '../config'

// A user counts as "online" if we heard from them in the last few minutes.
// The auth heartbeat pings every 60s, so 3 minutes is a safe window.
export const ONLINE_WINDOW_MS = 3 * 60 * 1000

export const formatMoney = (value) =>
  `${CURRENCY_SYMBOL}${Number(value || 0).toLocaleString()}`

export const paymentStatusLabel = (status) => {
  if (status === 'successful') return 'Paid'
  if (status === 'cancelled') return 'Cancelled'
  if (status === 'failed') return 'Failed'
  return 'Pending'
}

export const formatDate = (ts) => {
  const d = ts?.toDate?.()
  if (!d) return '—'
  return d.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export const formatDateTime = (ts) => {
  const d = ts?.toDate?.()
  if (!d) return '—'
  return d.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export const isOnlineNow = (userDoc, now = Date.now()) => {
  if (!userDoc?.isOnline) return false
  const last = userDoc.lastActive?.toMillis?.()
  return !!last && now - last < ONLINE_WINDOW_MS
}

export const timeAgo = (ts, now = Date.now()) => {
  const d = ts?.toDate?.()
  if (!d) return '—'
  const diff = Math.max(0, now - d.getTime())
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  return formatDate(ts)
}

export const sortByCreatedDesc = (items) =>
  [...items].sort(
    (a, b) =>
      (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
  )

export const pageSlice = (items, page, pageSize) => {
  const total = items.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const start = (safePage - 1) * pageSize
  const end = Math.min(start + pageSize, total)
  return {
    total,
    totalPages,
    page: safePage,
    start,
    end,
    items: items.slice(start, end),
  }
}

export const initialOf = (name, fallback = 'E') =>
  (name || fallback || 'E').trim().charAt(0).toUpperCase()
