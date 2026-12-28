import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

import { doc, onSnapshot } from 'firebase/firestore'
import { useLocation, useNavigate, useParams } from 'react-router-dom'

import BrandLoader from '../components/BrandLoader'
import CopyLinkButton from '../components/CopyLinkButton'
import CourseVideo from '../components/CourseVideo'
import PageTransition from '../components/PageTransition'
import PaymentSuccess from '../components/PaymentSuccess'
import { CURRENCY_SYMBOL, PLATFORM_NAME } from '../config'
import { useAuth } from '../context/authcontext'
import { db } from '../firebase'
import {
  getGoogleAuthErrorMessage,
  shouldUseRedirectFallback,
} from '../lib/authErrors'
import { isInAppBrowser } from '../lib/browser'
import { payForCourse, preloadPaystack } from '../lib/paystack'
import { getCourseInquiryUrl } from '../lib/whatsapp'

const GOOGLE_ICON_URL =
  'https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg'
const PENDING_CHECKOUT_KEY = 'ilearn_pending_checkout'

const formatPrice = (value) => {
  const n = Number(value) || 0
  return `${CURRENCY_SYMBOL}${n.toLocaleString()}`
}

const formatCourseDescription = (value) =>
  String(value || '')
    .replace(/[^\n]*whatsapp[^\n]*(?:\+?\d[\d\s()-]{7,})[^\n]*/gi, '')
    .replace(/[^\n]*\+234[\d\s()-]{8,}[^\n]*/gi, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

const Course = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const {
    user,
    loading: authLoading,
    signInWithGoogle,
    signInWithGoogleRedirect,
  } = useAuth()

  const [course, setCourse] = useState(null)
  const [loading, setLoading] = useState(true)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [payLoading, setPayLoading] = useState(false)
  const [email, setEmail] = useState(user?.email || '')
  const [payError, setPayError] = useState('')
  const [paid, setPaid] = useState(false)
  const [paymentRef, setPaymentRef] = useState('')
  const [activeImage, setActiveImage] = useState(0)
  const [inAppBrowser] = useState(() => isInAppBrowser())
  const [signupOpen, setSignupOpen] = useState(false)
  const [signingIn, setSigningIn] = useState(false)
  const [signUpError, setSignUpError] = useState('')
  const [pendingCheckout, setPendingCheckout] = useState(false)

  useEffect(() => {
    if (user?.email) setEmail((prev) => prev || user.email)
  }, [user])

  useEffect(() => {
    setActiveImage(0)
  }, [course?.id])

  useEffect(() => {
    if (!user || !pendingCheckout) return
    setPendingCheckout(false)
    setSignupOpen(false)
    setSignUpError('')
    setPayError('')
    setCheckoutOpen(true)
    preloadPaystack()
  }, [user, pendingCheckout])

  useEffect(() => {
    if (!id || authLoading) return

    if (!user) {
      window.sessionStorage.removeItem(PENDING_CHECKOUT_KEY)
      return
    }

    if (window.sessionStorage.getItem(PENDING_CHECKOUT_KEY) === id) {
      window.sessionStorage.removeItem(PENDING_CHECKOUT_KEY)
      setPayError('')
      setCheckoutOpen(true)
      preloadPaystack()
    }
  }, [id, authLoading, user])

  useEffect(() => {
    if (!signupOpen) return undefined

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKey = (event) => {
      if (event.key === 'Escape' && !signingIn) {
        setSignupOpen(false)
        setSignUpError('')
      }
    }

    window.addEventListener('keydown', handleKey)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKey)
    }
  }, [signupOpen, signingIn])

  useEffect(() => {
    if (!checkoutOpen) return undefined

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKey = (event) => {
      if (event.key === 'Escape' && !payLoading) {
        setCheckoutOpen(false)
        setPayError('')
      }
    }

    window.addEventListener('keydown', handleKey)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKey)
    }
  }, [checkoutOpen, payLoading])

  useEffect(() => {
    if (!id) return undefined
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
  }, [id])

  const openCheckout = () => {
    if (authLoading) return

    if (!user) {
      setSignUpError('')
      setSignupOpen(true)
      return
    }

    setPayError('')
    setCheckoutOpen(true)
    preloadPaystack()
  }

  const closeSignup = () => {
    if (signingIn) return
    setSignupOpen(false)
    setSignUpError('')
  }

  const handleSignup = async () => {
    if (authLoading || signingIn) return

    setSignUpError('')
    setSigningIn(true)

    try {
      const result = await signInWithGoogle()
      if (result) {
        setPendingCheckout(true)
        setSignupOpen(false)
      }
    } catch (error) {
      const code = error?.code || 'unknown'
      console.error('Google sign-up failed:', code)

      if (shouldUseRedirectFallback(error, inAppBrowser)) {
        try {
          window.sessionStorage.setItem(PENDING_CHECKOUT_KEY, id)
          await signInWithGoogleRedirect()
          return
        } catch (redirectError) {
          window.sessionStorage.removeItem(PENDING_CHECKOUT_KEY)
          console.error(
            'Google redirect sign-up failed:',
            redirectError?.code || 'unknown'
          )
          setSignUpError(getGoogleAuthErrorMessage(redirectError))
          return
        }
      }

      setSignUpError(getGoogleAuthErrorMessage(error))
    } finally {
      setSigningIn(false)
    }
  }

  const closeCheckout = () => {
    if (payLoading) return
    setCheckoutOpen(false)
    setPayError('')
  }

  const handlePay = async (e) => {
    e.preventDefault()
    if (payLoading) return

    setPayError('')
    setPayLoading(true)

    try {
      await payForCourse({
        course,
        user,
        email,
        onSuccess: (response) => {
          setPayLoading(false)
          setPaid(true)
          setPaymentRef(response?.reference || '')
          setCheckoutOpen(false)
        },
        onClose: () => {
          setPayLoading(false)
        },
        onError: (msg) => {
          setPayLoading(false)
          setPayError(msg)
        },
      })
    } catch (error) {
      setPayLoading(false)
      setPayError(error.message || 'Could not start checkout.')
    }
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
    <>
      <PageTransition>
      <div className="course-page">
        <header className="market-header">
        <div
          className="brand"
          onClick={() => navigate('/')}
          role="button"
          tabIndex={0}
        >
          <span className="brand-word">{PLATFORM_NAME}</span>
        </div>
        <div className="course-header-actions">
          <CopyLinkButton
            courseId={course.id}
            className="ghost-btn course-copy"
            showLabel
          />
          <button
            className="ghost-btn"
            onClick={() => {
              if (user) {
                navigate('/')
                return
              }

              const returnTo = `${location.pathname}${location.search}${location.hash}`
              navigate(`/login?returnTo=${encodeURIComponent(returnTo)}`)
            }}
          >
            {user ? 'All products' : 'Sign in'}
          </button>
        </div>
      </header>

      <main className="course-detail">
        <div className="course-gallery">
          <div
            className="course-gallery-main"
            onContextMenu={(event) => event.preventDefault()}
            onDragStart={(event) => event.preventDefault()}
          >
            {activeUrl ? (
              <img
                src={activeUrl}
                alt={course.title}
                className="course-gallery-image"
                draggable={false}
                onContextMenu={(event) => event.preventDefault()}
                onDragStart={(event) => event.preventDefault()}
              />
            ) : (
              <span className="cover-letter">
                {(course.title || 'E').charAt(0).toUpperCase()}
              </span>
            )}
          </div>

          {gallery.length > 1 && (
            <div
              className="course-gallery-thumbs"
              onContextMenu={(event) => event.preventDefault()}
            >
              {gallery.map((url, index) => (
                <button
                  key={`${url}-${index}`}
                  type="button"
                  className={`course-gallery-thumb${
                    index === safeImage ? ' active' : ''
                  }`}
                  onClick={() => setActiveImage(index)}
                  onContextMenu={(event) => event.preventDefault()}
                  onDragStart={(event) => event.preventDefault()}
                  aria-label={`View image ${index + 1}`}
                >
                  <img src={url} alt="" draggable={false} />
                </button>
              ))}
            </div>
          )}

          {course.videoUrl && (
            <div className="course-video-block">
              <p className="hero-eyebrow">Course preview</p>
              <CourseVideo url={course.videoUrl} poster={activeUrl} />
            </div>
          )}
        </div>

        <div className="course-detail-info">
          <p className="hero-eyebrow">
            {course.isTrending ? 'Trending course' : 'Course'}
          </p>
          <h1>{course.title}</h1>
          <p className="course-detail-price">{formatPrice(course.price)}</p>
          <p className="course-detail-desc">
            {formatCourseDescription(course.description)}
          </p>

          {inAppBrowser && (
            <div className="inapp-notice compact" role="note">
              <strong>Opened inside Facebook or Instagram?</strong>
              <span>
                Google sign-up can be blocked in this browser.{' '}
                <a
                  href={getCourseInquiryUrl(course)}
                  target="_blank"
                  rel="noreferrer"
                >
                  Join WhatsApp group
                </a>{' '}
                or open this page in your browser.
              </span>
            </div>
          )}
        </div>
      </main>
      </div>
      </PageTransition>

      {!paid && (
        <div className="course-buy-bar">
          <div className="course-buy-bar-info">
            <span className="course-buy-bar-price">
              {formatPrice(course.price)}
            </span>
            <span className="course-buy-bar-note">One-time payment</span>
          </div>
          <div className="course-buy-actions">
            <a
              className="buy-whatsapp-btn"
              href={getCourseInquiryUrl(course)}
              target="_blank"
              rel="noreferrer"
            >
              Join WhatsApp group
            </a>
            <button
              type="button"
              className="buy-btn"
              onClick={openCheckout}
              disabled={authLoading}
            >
              {user ? 'Buy this course' : 'Sign up to buy'}
            </button>
          </div>
        </div>
      )}

      {signupOpen &&
        !user &&
        createPortal(
          <div
            className="modal-backdrop quick-signup-backdrop"
            onClick={closeSignup}
          >
            <div
              className="modal quick-signup-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="course-signup-title"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                className="checkout-close quick-signup-close"
                onClick={closeSignup}
                aria-label="Close sign up prompt"
              >
                ×
              </button>
              <h3 id="course-signup-title">Sign up to buy this course</h3>
              <p className="modal-sub">
                Continue with Google to buy “{course.title}”. After sign-up,
                your checkout opens right here.
              </p>

              {inAppBrowser && (
                <div className="inapp-notice compact" role="note">
                  Google sign-up can be blocked inside Facebook or Instagram.
                  Open this page in your browser, or{' '}
                  <a
                    href={getCourseInquiryUrl(course)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    join our WhatsApp group
                  </a>
                  .
                </div>
              )}

              {signUpError && (
                <p className="error-msg" role="alert">
                  {signUpError}
                </p>
              )}

              <button
                type="button"
                className={`google-btn${
                  inAppBrowser ? ' buy-whatsapp-btn' : ''
                }`}
                onClick={
                  inAppBrowser
                    ? () => {
                        window.location.href = getCourseInquiryUrl(course)
                      }
                    : handleSignup
                }
                disabled={!inAppBrowser && (authLoading || signingIn)}
              >
                {!inAppBrowser && <img src={GOOGLE_ICON_URL} alt="" />}
                {inAppBrowser
                  ? 'Join WhatsApp group'
                  : signingIn
                    ? 'Opening Google…'
                    : 'Continue with Google'}
              </button>
              <a
                className="quick-signup-alt"
                href={getCourseInquiryUrl(course)}
                target="_blank"
                rel="noreferrer"
              >
                Prefer WhatsApp? Join our WhatsApp group to buy
              </a>
              <button
                type="button"
                className="quick-signup-dismiss"
                onClick={closeSignup}
              >
                Maybe later
              </button>
            </div>
          </div>,
          document.body
        )}

      {checkoutOpen &&
        createPortal(
          <div
            className="modal-backdrop checkout-backdrop"
            onClick={closeCheckout}
          >
            <div
              className="modal checkout-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="checkout-title"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="checkout-head">
                <span className="checkout-eyebrow">Secure checkout</span>
                <button
                  type="button"
                  className="checkout-close"
                  onClick={closeCheckout}
                  aria-label="Close checkout"
                >
                  ×
                </button>
              </div>

              <h3 id="checkout-title">Complete your purchase</h3>
              <p className="modal-sub">
                Instant access after payment. Your receipt is sent by email.
              </p>

              <div className="checkout-course">
                {activeUrl ? (
                  <img
                    src={activeUrl}
                    alt=""
                    className="checkout-course-image"
                    draggable={false}
                  />
                ) : (
                  <span className="checkout-course-image empty">
                    {(course.title || 'i').charAt(0)}
                  </span>
                )}
                <div className="checkout-course-copy">
                  <p className="checkout-course-title">{course.title}</p>
                  <p className="checkout-course-note">
                    One-time payment · Lifetime access
                  </p>
                </div>
              </div>

              <div className="checkout-total">
                <span>Total</span>
                <strong>{formatPrice(course.price)}</strong>
              </div>

              <form onSubmit={handlePay} className="checkout-form">
                <label htmlFor="checkout-email">
                  Email for your receipt
                </label>
                <input
                  id="checkout-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  disabled={payLoading}
                />
                {payError && <p className="error-msg">{payError}</p>}
                <button
                  type="submit"
                  className="checkout-pay-btn"
                  disabled={payLoading}
                >
                  {payLoading && (
                    <span
                      className="checkout-spinner"
                      aria-hidden="true"
                    />
                  )}
                  {payLoading
                    ? 'Opening secure checkout…'
                    : `Pay ${formatPrice(course.price)}`}
                </button>
                <p className="checkout-secure">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="4" y="10" width="16" height="10" rx="2" />
                    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                  </svg>
                  Secured by Paystack · Card, transfer or USSD
                </p>
              </form>
            </div>
          </div>,
          document.body
        )}

      {paid && (
        <PaymentSuccess
          course={course}
          reference={paymentRef}
          onBackHome={() => navigate('/')}
        />
      )}
    </>
  )
}

export default Course
