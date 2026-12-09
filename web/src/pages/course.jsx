import { useEffect, useState } from 'react'

import { doc, onSnapshot } from 'firebase/firestore'
import { useNavigate, useParams } from 'react-router-dom'

import AppBackground from '../components/AppBackground'
import BrandLoader from '../components/BrandLoader'
import PageTransition from '../components/PageTransition'
import { CURRENCY_SYMBOL, PLATFORM_NAME } from '../config'
import { useAuth } from '../context/authcontext'
import { db } from '../firebase'
import { payForCourse } from '../lib/paystack'
import useWallpaper from '../lib/useWallpaper'

const formatPrice = (value) => {
  const n = Number(value) || 0
  return `${CURRENCY_SYMBOL}${n.toLocaleString()}`
}

const Course = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, loading: authLoading } = useAuth()
  const wallpaper = useWallpaper()

  const [course, setCourse] = useState(null)
  const [loading, setLoading] = useState(true)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [email, setEmail] = useState(user?.email || '')
  const [payError, setPayError] = useState('')
  const [paid, setPaid] = useState(false)
  const [activeImage, setActiveImage] = useState(0)

  useEffect(() => {
    if (!authLoading && !user) navigate('/login', { replace: true })
  }, [user, authLoading, navigate])

  useEffect(() => {
    if (user?.email) setEmail((prev) => prev || user.email)
  }, [user])

  useEffect(() => {
    setActiveImage(0)
  }, [course?.id])

  useEffect(() => {
    if (!id || !user) return
    const unsub = onSnapshot(
      doc(db, 'courses', id),
      (snap) => {
        setCourse(snap.exists() ? { id: snap.id, ...snap.data() } : null)
        setLoading(false)
      },
      (error) => {
        console.error('Failed to load course:', error)
        setLoading(false)
      }
    )
    return () => unsub()
  }, [id, user])

  const handlePay = async (e) => {
    e.preventDefault()
    setPayError('')
    await payForCourse({
      course,
      user,
      email,
      onSuccess: () => {
        setPaid(true)
        setCheckoutOpen(false)
      },
      onClose: () => setPayError('Payment window closed before completing.'),
      onError: (msg) => setPayError(msg),
    })
  }

  if (authLoading || !user) {
    return <BrandLoader label="Loading your course" />
  }

  if (loading) {
    return <BrandLoader label="Loading course" />
  }

  if (!course || course.published === false) {
    return (
      <div className="page-state">
        <h2>Course not found</h2>
        <button className="ghost-btn" onClick={() => navigate('/')}>
          Back to {PLATFORM_NAME}
        </button>
      </div>
    )
  }

  const gallery =
    Array.isArray(course.images) && course.images.length
      ? course.images.filter((url) => typeof url === 'string' && url.trim())
      : []
  if (!gallery.length && course.imageUrl) gallery.push(course.imageUrl)
  const safeImage = Math.min(activeImage, Math.max(0, gallery.length - 1))
  const activeUrl = gallery[safeImage] || ''

  return (
    <PageTransition>
      <div className="course-page">
        <AppBackground url={wallpaper} />
        <header className="market-header">
        <div
          className="brand"
          onClick={() => navigate('/')}
          role="button"
          tabIndex={0}
        >
          <span className="brand-word">{PLATFORM_NAME}</span>
        </div>
        <button className="ghost-btn" onClick={() => navigate('/')}>
          All products
        </button>
      </header>

      <main className="course-detail">
        <div className="course-gallery">
          <div className="course-gallery-main">
            {activeUrl ? (
              <img
                src={activeUrl}
                alt={course.title}
                className="course-gallery-image"
              />
            ) : (
              <span className="cover-letter">
                {(course.title || 'E').charAt(0).toUpperCase()}
              </span>
            )}
          </div>

          {gallery.length > 1 && (
            <div className="course-gallery-thumbs">
              {gallery.map((url, index) => (
                <button
                  key={`${url}-${index}`}
                  type="button"
                  className={`course-gallery-thumb${
                    index === safeImage ? ' active' : ''
                  }`}
                  onClick={() => setActiveImage(index)}
                  aria-label={`View image ${index + 1}`}
                >
                  <img src={url} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="course-detail-info">
          <p className="hero-eyebrow">
            {course.isTrending ? 'Trending course' : 'Course'}
          </p>
          <h1>{course.title}</h1>
          <p className="course-detail-price">{formatPrice(course.price)}</p>
          <p className="course-detail-desc">{course.description}</p>

          {paid ? (
            <div className="paid-box">
              <h3>Payment received</h3>
              <p>
                Thank you. This course is now in your <strong>History</strong>.
              </p>
            </div>
          ) : (
            <button
              className="buy-btn"
              onClick={() => setCheckoutOpen(true)}
            >
              Buy this course
            </button>
          )}
        </div>
      </main>

      {checkoutOpen && (
        <div className="modal-backdrop" onClick={() => setCheckoutOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Checkout</h3>
            <p className="modal-sub">
              {course.title} — {formatPrice(course.price)}
            </p>
            <form onSubmit={handlePay} className="checkout-form">
              <label>Email for your receipt</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
              {payError && <p className="error-msg">{payError}</p>}
              <button type="submit" className="buy-btn">
                Pay {formatPrice(course.price)}
              </button>
              <button
                type="button"
                className="ghost-btn"
                onClick={() => setCheckoutOpen(false)}
              >
                Cancel
              </button>
            </form>
          </div>
        </div>
      )}
      </div>
    </PageTransition>
  )
}

export default Course
