import { useEffect, useMemo, useRef, useState } from 'react'

import {
  addDoc,
  collection,
  onSnapshot,
  query,
  serverTimestamp,
  where,
} from 'firebase/firestore'
import { useLocation, useNavigate } from 'react-router-dom'

import AppBackground from '../components/AppBackground'
import BrandLoader from '../components/BrandLoader'
import CopyLinkButton from '../components/CopyLinkButton'
import PageTransition from '../components/PageTransition'
import PaymentSuccess from '../components/PaymentSuccess'
import { CURRENCY_SYMBOL, PLATFORM_NAME } from '../config'
import { useAuth } from '../context/authcontext'
import { db } from '../firebase'
import { payForCourse } from '../lib/paystack'
import useWallpaper from '../lib/useWallpaper'

const NEW_WINDOW = 1000 * 60 * 60 * 24 * 14

const TICKER_EMAILS = [
  'maziemeka6@gmail.com',
  'chinedu.obi@gmail.com',
  'adaeze.nwosu@yahoo.com',
  'tunde.bakare@gmail.com',
  'chioma.eze@outlook.com',
  'emeka.udo@gmail.com',
  'fatima.bello@gmail.com',
  'kelechi.ike@yahoo.com',
  'zainab.yusuf@gmail.com',
  'segun.ade@icloud.com',
  'amara.okoro@gmail.com',
  'david.eyo@gmail.com',
]

const maskEmail = (email) => {
  const [name, domain] = email.split('@')
  if (!domain) return email
  const head = name.slice(0, 4)
  const tail = name.length > 5 ? name.slice(-1) : ''
  return `${head}${'*'.repeat(6)}${tail}@${domain}`
}

const CHIPS = [
  { id: 'all', label: 'All' },
  { id: 'trending', label: 'Trending' },
  { id: 'new', label: 'New' },
]

const formatPrice = (value) => {
  const n = Number(value) || 0
  return `${CURRENCY_SYMBOL}${n.toLocaleString()}`
}

const formatDate = (ts) => {
  const d = ts?.toDate?.()
  if (!d) return ''
  return d.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const isNewCourse = (course) => {
  const ms = course.createdAt?.toMillis?.()
  return !!ms && Date.now() - ms < NEW_WINDOW
}

const BagIcon = ({ size = 44 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
    <path d="M3 6h18" />
    <path d="M16 10a4 4 0 0 1-8 0" />
  </svg>
)

const SearchIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="11" cy="11" r="7" />
    <path d="m21 21-4.3-4.3" />
  </svg>
)

const FilterIcon = () => (
  <svg
    width="19"
    height="19"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3" />
    <path d="M1 14h6M9 8h6M17 16h6" />
  </svg>
)

const ShopIcon = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M4 9 6 3h12l2 6" />
    <path d="M4 9v11a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9" />
    <path d="M9 21v-6h6v6" />
    <path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
  </svg>
)

const HistoryIcon = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
)

const UserIcon = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </svg>
)

const VerifiedIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M20 6 9 17l-5-5" />
  </svg>
)

const HelpIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9a2.5 2.5 0 0 1 4.5 1.5c0 1.7-2.5 2-2.5 3.5" />
    <path d="M12 17h.01" />
  </svg>
)

const LogoutIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
    <path d="m16 17 5-5-5-5" />
    <path d="M21 12H9" />
  </svg>
)

const ChevronRight = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m9 18 6-6-6-6" />
  </svg>
)

const ProductCard = ({
  course,
  trending,
  fresh,
  index = 0,
  onOpen,
  onBuy,
  onCopyLink,
}) => {
  const cover = course.images?.[0] || course.imageUrl

  return (
    <article
      className={`product-card ${trending ? 'trending' : ''}`}
      style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}
      onClick={() => onOpen(course)}
      onContextMenu={(event) => event.preventDefault()}
      onDragStart={(event) => event.preventDefault()}
    >
      <div className={`product-image${cover ? '' : ' empty'}`}>
        {cover ? (
          <img
            src={cover}
            alt={course.title}
            className="product-cover"
            draggable={false}
            onContextMenu={(event) => event.preventDefault()}
            onDragStart={(event) => event.preventDefault()}
          />
        ) : (
          <BagIcon />
        )}
        {trending && <span className="trend-badge">Trending</span>}
        {fresh && !trending && <span className="new-badge">New</span>}
        <CopyLinkButton
          courseId={course.id}
          className="product-copy"
          onCopied={onCopyLink}
        />
      </div>

      <div className="product-body">
        <h3 className="product-title">{course.title}</h3>
        <p className="product-desc">{course.description || 'Premium course'}</p>

        <div className="product-row">
          <span className="product-price">{formatPrice(course.price)}</span>
          <button
            className="buy-btn small"
            onClick={(e) => {
              e.stopPropagation()
              onBuy(course)
            }}
          >
            Buy
          </button>
        </div>
      </div>
    </article>
  )
}

const SkeletonGrid = () => (
  <div className="product-grid">
    {Array.from({ length: 6 }).map((_, i) => (
      <div key={i} className="skeleton-card">
        <div className="skeleton-img" />
        <div className="skeleton-line" />
        <div className="skeleton-line short" />
        <div className="skeleton-line tiny" />
      </div>
    ))}
  </div>
)

const Marketplace = () => {
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const wallpaper = useWallpaper()

  const [courses, setCourses] = useState([])
  const [fetching, setFetching] = useState(true)
  const [orders, setOrders] = useState([])
  const [ordersLoading, setOrdersLoading] = useState(true)
  const [tab, setTab] = useState('shop')
  const [historyFilter, setHistoryFilter] = useState('all')
  const [chip, setChip] = useState('all')
  const [queryText, setQueryText] = useState('')
  const [sort, setSort] = useState('newest')
  const [sortOpen, setSortOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [paymentSuccess, setPaymentSuccess] = useState(null)
  const [helpOpen, setHelpOpen] = useState(false)
  const [helpText, setHelpText] = useState('')
  const [helpSending, setHelpSending] = useState(false)

  const toastTimer = useRef(null)

  const flash = (msg) => {
    setToast(msg)
    clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(''), 4500)
  }

  useEffect(() => () => clearTimeout(toastTimer.current), [])

  useEffect(() => {
    if (loading || user) return

    const returnTo = `${location.pathname}${location.search}${location.hash}`
    navigate(`/login?returnTo=${encodeURIComponent(returnTo)}`, {
      replace: true,
    })
  }, [
    user,
    loading,
    navigate,
    location.pathname,
    location.search,
    location.hash,
  ])

  useEffect(() => {
    if (!user) return
    const unsub = onSnapshot(
      collection(db, 'courses'),
      (snap) => {
        setCourses(
          snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .filter((c) => c.published !== false)
        )
        setFetching(false)
      },
      (error) => {
        console.error('Failed to load courses:', error)
        setFetching(false)
      }
    )
    return () => unsub()
  }, [user])

  useEffect(() => {
    if (!user) return
    const q = query(collection(db, 'orders'), where('uid', '==', user.uid))
    const unsub = onSnapshot(
      q,
      (snap) => {
        setOrders(
          snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort(
              (a, b) =>
                (b.createdAt?.toMillis?.() ?? 0) -
                (a.createdAt?.toMillis?.() ?? 0)
            )
        )
        setOrdersLoading(false)
      },
      (error) => {
        console.error('Failed to load orders:', error)
        setOrdersLoading(false)
      }
    )
    return () => unsub()
  }, [user])

  const visibleCourses = useMemo(() => {
    const q = queryText.trim().toLowerCase()
    let list = courses.filter(
      (c) =>
        !q ||
        `${c.title || ''} ${c.description || ''}`.toLowerCase().includes(q)
    )

    if (chip === 'trending') list = list.filter((c) => c.isTrending === true)
    if (chip === 'new') list = list.filter(isNewCourse)

    return [...list].sort((a, b) => {
      if (sort === 'price-asc')
        return Number(a.price || 0) - Number(b.price || 0)
      if (sort === 'price-desc')
        return Number(b.price || 0) - Number(a.price || 0)
      const at = a.createdAt?.toMillis?.() ?? 0
      const bt = b.createdAt?.toMillis?.() ?? 0
      return bt - at
    })
  }, [courses, queryText, sort, chip])

  const trendingCourses = visibleCourses.filter((c) => c.isTrending === true)
  const regularCourses = visibleCourses

  const activity = useMemo(() => {
    if (!courses.length) return []
    const count = Math.max(courses.length, 6)
    return Array.from({ length: count }).map((_, i) => {
      const course = courses[i % courses.length]
      const email =
        TICKER_EMAILS[(i + (course.title || '').length) % TICKER_EMAILS.length]
      return {
        key: `${course.id}-${i}`,
        email: maskEmail(email),
        title: course.title || 'a course',
      }
    })
  }, [courses])

  const historyItems = useMemo(() => {
    if (historyFilter === 'paid') {
      return orders.filter((order) => order.status === 'successful')
    }
    if (historyFilter === 'cancelled') {
      return orders.filter((order) => order.status === 'cancelled')
    }
    if (historyFilter === 'failed') {
      return orders.filter(
        (order) =>
          order.status === 'cancelled' || order.status === 'failed'
      )
    }
    return orders
  }, [orders, historyFilter])

  const handleBuy = (course) => {
    payForCourse({
      course,
      user,
      onSuccess: (response) => {
        setPaymentSuccess({
          course,
          reference: response?.reference || '',
        })
      },
      onClose: () => flash('Payment cancelled.'),
      onError: (msg) => flash(msg),
    })
  }

  const handleCopyLink = (ok) => {
    flash(ok ? 'Product link copied.' : 'Could not copy link. Please try again.')
  }

  if (loading || !user) {
    return <BrandLoader label="Getting your store ready" />
  }

  const openCourse = (course) => navigate(`/course/${course.id}`)

  const submitHelp = async (event) => {
    event.preventDefault()
    if (!helpText.trim() || helpSending) return
    setHelpSending(true)
    try {
      await addDoc(collection(db, 'help_requests'), {
        uid: user.uid,
        email: user.email,
        name: user.displayName || '',
        message: helpText.trim(),
        status: 'pending',
        createdAt: serverTimestamp(),
      })
      setHelpOpen(false)
      setHelpText('')
      flash("Help request sent. I'll get back to you soon.")
    } catch (error) {
      console.error('Could not send help request:', error)
      flash('Could not send your request. Please try again.')
    } finally {
      setHelpSending(false)
    }
  }

  return (
    <div className="app-shell">
      <AppBackground url={wallpaper} />
      {toast && <div className="app-toast">{toast}</div>}

      <header className="app-header">
        <div
          className="app-brand"
          onClick={() => setTab('shop')}
          role="button"
          tabIndex={0}
        >
          <span className="brand-word">{PLATFORM_NAME}</span>
        </div>

        {tab === 'shop' ? (
          <div className="app-search">
            <SearchIcon />
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Search for anything"
              aria-label="Search products"
            />
          </div>
        ) : (
          <h2 className="app-title">
            {tab === 'history' ? 'History' : 'Profile'}
          </h2>
        )}

        {tab === 'shop' && (
          <div className="filter-wrap">
            <button
              className="filter-btn"
              onClick={() => setSortOpen((o) => !o)}
              aria-label="Filter and sort products"
            >
              <FilterIcon />
            </button>

            {sortOpen && (
              <>
                <div
                  className="filter-overlay"
                  onClick={() => setSortOpen(false)}
                />
                <div className="filter-menu">
                  <p className="filter-label">Show</p>
                  {CHIPS.map((c) => (
                    <button
                      key={c.id}
                      className={chip === c.id ? 'active' : ''}
                      onClick={() => {
                        setChip(c.id)
                        setSortOpen(false)
                      }}
                    >
                      {c.id === 'trending' ? '🔥 Trending' : c.label}
                    </button>
                  ))}

                  <div className="filter-divider" />
                  <p className="filter-label">Sort</p>

                  <button
                    className={sort === 'newest' ? 'active' : ''}
                    onClick={() => {
                      setSort('newest')
                      setSortOpen(false)
                    }}
                  >
                    Newest first
                  </button>
                  <button
                    className={sort === 'price-asc' ? 'active' : ''}
                    onClick={() => {
                      setSort('price-asc')
                      setSortOpen(false)
                    }}
                  >
                    Price: Low to High
                  </button>
                  <button
                    className={sort === 'price-desc' ? 'active' : ''}
                    onClick={() => {
                      setSort('price-desc')
                      setSortOpen(false)
                    }}
                  >
                    Price: High to Low
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </header>

      <PageTransition key={tab}>
        <main className="app-main">
          {tab === 'shop' && (
          <>
            <section className="shop-hero">
              <div className="shop-hero-copy">
                <p className="shop-hero-eyebrow">iLearn Premium</p>
                <h1>Skills that pay you back.</h1>
                <p className="shop-hero-sub">
                  Instant access · Secure checkout · Learn anytime
                </p>
              </div>
              <span className="shop-hero-glow" aria-hidden="true" />

              {activity.length > 0 && (
                <div
                  className="activity-ticker"
                  aria-label="Live purchase activity"
                >
                  <div className="activity-ticker-label">
                    <span className="pulse-dot" aria-hidden="true" />
                    Live
                  </div>
                  <div className="activity-ticker-viewport">
                    <div
                      className="activity-ticker-track"
                      style={{ animationDuration: `${activity.length * 3.4}s` }}
                    >
                      {[...activity, ...activity].map((item, i) => (
                        <div
                          className="activity-ticker-item"
                          key={`${item.key}-${i}`}
                        >
                          <span className="activity-ticker-email">
                            {item.email}
                          </span>
                          <span className="activity-ticker-text">
                            {' '}
                            just bought{' '}
                          </span>
                          <span className="activity-ticker-course">
                            {item.title}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>

            {fetching ? (
              <SkeletonGrid />
            ) : visibleCourses.length === 0 ? (
              <div className="empty-state">
                <BagIcon />
                <h3>Nothing here yet</h3>
                <p>
                  {queryText
                    ? 'No products match your search.'
                    : chip !== 'all'
                      ? 'Nothing in this section yet. Try another filter.'
                      : 'No products yet. Check back soon.'}
                </p>
              </div>
            ) : (
              <>
                {trendingCourses.length > 0 && (
                  <section className="trending-section">
                    <div className="section-title-row">
                      <h3>
                        <span className="flame" aria-hidden="true">
                          🔥
                        </span>{' '}
                        Trending now
                      </h3>
                    </div>
                    <div className="trending-row">
                      {trendingCourses.map((course, i) => (
                        <ProductCard
                          key={course.id}
                          course={course}
                          trending
                          fresh={isNewCourse(course)}
                          index={i}
                          onOpen={openCourse}
                          onBuy={handleBuy}
                          onCopyLink={handleCopyLink}
                        />
                      ))}
                    </div>
                  </section>
                )}

                {regularCourses.length > 0 && (
                  <section>
                    <div className="section-title-row">
                      <h3>All courses</h3>
                    </div>
                    <div className="product-grid">
                      {regularCourses.map((course, i) => (
                        <ProductCard
                          key={course.id}
                          course={course}
                          fresh={isNewCourse(course)}
                          index={i}
                          onOpen={openCourse}
                          onBuy={handleBuy}
                          onCopyLink={handleCopyLink}
                        />
                      ))}
                    </div>
                  </section>
                )}
              </>
            )}
          </>
        )}

        {tab === 'history' && (
          <div className="tab-panel">
            <div
              className="history-filter-row"
              role="tablist"
              aria-label="Payment history filters"
            >
              {[
                { id: 'all', label: 'All' },
                { id: 'paid', label: 'Paid' },
                { id: 'cancelled', label: 'Cancelled' },
                { id: 'failed', label: 'Payment failed' },
              ].map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  role="tab"
                  aria-selected={historyFilter === filter.id}
                  className={`history-filter${
                    historyFilter === filter.id ? ' active' : ''
                  }`}
                  onClick={() => setHistoryFilter(filter.id)}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            {ordersLoading ? (
              <div className="order-list">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="skeleton-order" />
                ))}
              </div>
            ) : orders.length === 0 ? (
              <div className="empty-state">
                <HistoryIcon />
                <h3>No payment history yet</h3>
                <p>Purchases and payment attempts will show up here.</p>
                <button className="ghost-btn" onClick={() => setTab('shop')}>
                  Browse products
                </button>
              </div>
            ) : historyItems.length === 0 ? (
              <div className="empty-state">
                <HistoryIcon />
                <h3>Nothing in this filter</h3>
                <p>Try another payment history filter.</p>
              </div>
            ) : (
              <>
                <div className="section-title-row">
                  <h3>Payment history</h3>
                  <span>{historyItems.length}</span>
                </div>
                <ul className="order-list">
                  {historyItems.map((order) => {
                    const status = order.status || 'successful'
                    const statusLabel =
                      status === 'successful'
                        ? 'Paid'
                        : status === 'cancelled'
                          ? 'Cancelled'
                          : 'Failed'
                    return (
                      <li key={order.id} className="order-card">
                        <div className="order-icon">
                          <BagIcon size={20} />
                        </div>
                        <div className="order-info">
                          <div className="order-title-row">
                            <strong>{order.courseTitle}</strong>
                            <span className={`order-badge ${status}`}>
                              {statusLabel}
                            </span>
                          </div>
                          <span className="order-meta">
                            {formatPrice(order.amount)}
                            {formatDate(order.createdAt)
                              ? ` · ${formatDate(order.createdAt)}`
                              : ''}
                          </span>
                          <span className="order-ref">
                            {order.reference
                              ? `Ref: ${order.reference}`
                              : order.reason || 'Payment not completed'}
                          </span>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </>
            )}
          </div>
        )}

        {tab === 'profile' && (
          <div className="tab-panel">
            <div className="profile-head-card">
              <div className="profile-head-avatar">
                {user.photoURL ? (
                  <img src={user.photoURL} alt="" />
                ) : (
                  (user.displayName || user.email || 'E')
                    .charAt(0)
                    .toUpperCase()
                )}
              </div>
              <div className="profile-head-info">
                <div className="profile-head-name">
                  <h3>{user.displayName || 'iLearn member'}</h3>
                  <span className="verified-badge">
                    <VerifiedIcon /> Verified
                  </span>
                </div>
                <p className="profile-head-email">{user.email}</p>
              </div>
            </div>

            <div className="profile-menu">
              <p className="profile-menu-title">Profile</p>

              <button
                className="profile-menu-row"
                onClick={() => setHelpOpen(true)}
              >
                <span className="profile-menu-left">
                  <span className="profile-menu-icon">
                    <HelpIcon />
                  </span>
                  Help
                </span>
                <ChevronRight />
              </button>

              <button
                className="profile-menu-row logout"
                onClick={logout}
              >
                <span className="profile-menu-left">
                  <span className="profile-menu-icon">
                    <LogoutIcon />
                  </span>
                  Log Out
                </span>
                <ChevronRight />
              </button>
            </div>

            <p className="profile-secret">
              ©{' '}
              <span
                className="secret-admin-link"
                onClick={() => navigate('/admin')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && navigate('/admin')}
              >
                2026
              </span>{' '}
              {PLATFORM_NAME}
            </p>
          </div>
        )}

        {helpOpen && (
          <div
            className="modal-backdrop"
            onClick={() => setHelpOpen(false)}
          >
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <h3>Need help?</h3>
              <p className="modal-sub">
                Send me a message and I’ll reply as soon as I can.
              </p>
              <form className="checkout-form" onSubmit={submitHelp}>
                <label>Your message</label>
                <textarea
                  value={helpText}
                  onChange={(e) => setHelpText(e.target.value)}
                  placeholder="Tell me what you need help with…"
                  rows="5"
                  required
                />
                <div className="help-actions">
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() => setHelpOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="add-btn"
                    disabled={helpSending || !helpText.trim()}
                  >
                    {helpSending ? 'Sending…' : 'Send request'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        </main>
      </PageTransition>

      <nav className="bottom-nav">
        <button
          className={`nav-item ${tab === 'shop' ? 'active' : ''}`}
          onClick={() => setTab('shop')}
        >
          <ShopIcon />
          <span>Shop</span>
        </button>
        <button
          className={`nav-item ${tab === 'history' ? 'active' : ''}`}
          onClick={() => setTab('history')}
        >
          <HistoryIcon />
          <span>History</span>
        </button>
        <button
          className={`nav-item ${tab === 'profile' ? 'active' : ''}`}
          onClick={() => setTab('profile')}
        >
          <UserIcon />
          <span>Profile</span>
        </button>
      </nav>

      {paymentSuccess && (
        <PaymentSuccess
          course={paymentSuccess.course}
          reference={paymentSuccess.reference}
          onBackHome={() => {
            setPaymentSuccess(null)
            setTab('shop')
            navigate('/')
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
        />
      )}
    </div>
  )
}

export default Marketplace
