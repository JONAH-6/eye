import { useEffect, useReducer, useRef, useState } from 'react'

import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'

import PageTransition from '../components/PageTransition'
import { PLATFORM_NAME } from '../config'
import { useAuth } from '../context/authcontext'
import { isInAppBrowser } from '../lib/browser'
import { getGeneralInquiryUrl } from '../lib/whatsapp'

const clips = (folder, count = 5) =>
  Array.from(
    { length: count },
    (_, index) => `/videos/${folder}/${index + 1}.mp4`
  )

const GOOGLE_ICON_URL =
  'https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg'
const QUICK_SIGNUP_DELAY_MS = 5000

const heroSlides = [
  'monetize your account.',
  'make movies.',
  'make comedy movies.',
  'create celebrity content.',
  'tell sad stories.',
]

const heroSlideReducer = (state, next) => ({
  current:
    typeof next === 'function' ? next(state.current) : next,
  previous: state.current,
})

const videoCategories = [
  {
    key: 'celebrity',
    title: 'Celebrity',
    videos: clips('celebrity'),
  },
  {
    key: 'movie',
    title: 'Movie',
    videos: clips('movie', 3),
  },
  {
    key: 'comedy',
    title: 'Comedy',
    videos: clips('comedy'),
  },
  {
    key: 'sad-story',
    title: 'Sad Story',
    videos: clips('sad-story'),
  },
]

const getSafeReturnTo = (value) => {
  if (typeof value !== 'string' || !value.startsWith('/')) return '/'
  if (value.startsWith('//') || value.startsWith('/\\')) return '/'
  if (
    value === '/login' ||
    value.startsWith('/login?') ||
    value.startsWith('/login#')
  ) {
    return '/'
  }
  return value
}

const getSignUpErrorMessage = (error) => {
  switch (error?.code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-up was cancelled. Tap the button to try again.'
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google window. Allow popups and try again, or use WhatsApp to buy.'
    case 'auth/operation-not-supported-in-this-environment':
    case 'auth/web-storage-unsupported':
      return 'This browser blocks Google sign-up. Open the page in Chrome or Safari, or use WhatsApp to buy.'
    case 'auth/unauthorized-domain':
      return 'This site is not authorized for Google sign-in. Please contact support.'
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.'
    default:
      return 'Could not sign up with Google. Please try again.'
  }
}

const LoopVideo = ({ src, label, onLearn }) => {
  const videoRef = useRef(null)
  const [missing, setMissing] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            video.play().catch(() => {})
          } else {
            video.pause()
          }
        })
      },
      { threshold: 0.3 }
    )

    observer.observe(video)
    return () => observer.disconnect()
  }, [])

  return (
    <figure
      className={`magic-video${missing ? ' is-empty' : ''}`}
      onContextMenu={(event) => event.preventDefault()}
      onDragStart={(event) => event.preventDefault()}
    >
      {missing ? (
        <div className="magic-fallback" aria-hidden="true">
          <small>Coming soon</small>
        </div>
      ) : (
        <video
          ref={videoRef}
          src={src}
          muted
          loop
          playsInline
          preload="none"
          disablePictureInPicture
          controlsList="nodownload noplaybackrate"
          draggable={false}
          onContextMenu={(event) => event.preventDefault()}
          onDragStart={(event) => event.preventDefault()}
          onError={() => setMissing(true)}
          aria-hidden="true"
        />
      )}
      <span className="magic-shield" aria-hidden="true" />
      <button
        type="button"
        className="magic-learn"
        onClick={onLearn}
        aria-label={`Learn ${label}`}
      >
        Learn
      </button>
    </figure>
  )
}

const Login = () => {
  const {
    user,
    signInWithGoogle,
    signInWithGoogleRedirect,
    loading,
    blockedMessage,
    authError,
    clearAuthError,
  } = useAuth()
  const [inAppBrowser] = useState(() => isInAppBrowser())
  const navigate = useNavigate()
  const location = useLocation()
  const [{ current: heroSlide, previous: previousHeroSlide }, setHeroSlide] =
    useReducer(heroSlideReducer, {
      current: 0,
      previous: heroSlides.length - 1,
    })
  const [quickSignupOpen, setQuickSignupOpen] = useState(false)
  const [signingIn, setSigningIn] = useState(false)
  const [signUpError, setSignUpError] = useState('')

  const params = new URLSearchParams(location.search)
  const returnTo = getSafeReturnTo(params.get('returnTo'))

  useEffect(() => {
    if (!loading && user) navigate(returnTo, { replace: true })
  }, [user, loading, navigate, returnTo])

  useEffect(() => {
    if (!authError) return
    setSignUpError(getSignUpErrorMessage(authError))
    clearAuthError()
  }, [authError, clearAuthError])

  useEffect(() => {
    if (loading || user) {
      setQuickSignupOpen(false)
      return undefined
    }

    const timer = window.setTimeout(() => {
      setQuickSignupOpen(true)
    }, QUICK_SIGNUP_DELAY_MS)

    return () => window.clearTimeout(timer)
  }, [loading, user])

  useEffect(() => {
    const reduceMotion = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)'
    )?.matches

    if (reduceMotion) return undefined

    const timer = window.setInterval(() => {
      setHeroSlide((current) => (current + 1) % heroSlides.length)
    }, 3800)

    return () => window.clearInterval(timer)
  }, [heroSlide])

  const start = async () => {
    if (loading || signingIn) return

    setSignUpError('')
    setSigningIn(true)

    try {
      const result = await signInWithGoogle()
      if (result) setQuickSignupOpen(false)
    } catch (error) {
      const code = error?.code || 'unknown'
      console.error('Google sign-up failed:', code)

      const canRedirect =
        !inAppBrowser &&
        (code === 'auth/popup-blocked' ||
          code === 'auth/operation-not-supported-in-this-environment')

      if (canRedirect) {
        try {
          await signInWithGoogleRedirect()
          return
        } catch (redirectError) {
          console.error(
            'Google redirect sign-up failed:',
            redirectError?.code || 'unknown'
          )
          setSignUpError(getSignUpErrorMessage(redirectError))
          return
        }
      }

      setSignUpError(getSignUpErrorMessage(error))
    } finally {
      setSigningIn(false)
    }
  }

  const startOrWhatsApp = () => {
    if (inAppBrowser) {
      window.location.href = getGeneralInquiryUrl()
      return
    }
    start()
  }

  useEffect(() => {
    if (!quickSignupOpen) return undefined

    const handleKeyDown = (event) => {
      if (event.key !== 'Escape') return
      setQuickSignupOpen(false)
      setSignUpError('')
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [quickSignupOpen])

  const dismissQuickSignup = () => {
    setQuickSignupOpen(false)
    setSignUpError('')
  }

  return (
    <PageTransition>
      <div className="welcome" id="top">
        <header className="welcome-nav">
          <div className="welcome-container welcome-nav-inner">
            <a className="brand welcome-brand" href="#top">
              <span className="brand-word">{PLATFORM_NAME}</span>
            </a>

            <nav className="welcome-links" aria-label="Welcome">
              <a href="#showcase">Showcase</a>
            </nav>

            <button
              type="button"
              className="welcome-start"
              onClick={startOrWhatsApp}
              disabled={!inAppBrowser && (loading || signingIn)}
            >
              {inAppBrowser ? 'Buy on WhatsApp' : 'Sign up'}
            </button>
          </div>
        </header>

        <main className="welcome-main">
          <section className="welcome-hero">
            <div className="welcome-hero-scene" aria-hidden="true">
              <span className="hero-glow" />
              <span className="hero-ring hero-ring--a" />
              <span className="hero-ring hero-ring--b" />
              <span className="hero-ring hero-ring--c" />
              <span className="hero-panel hero-panel--a" />
              <span className="hero-panel hero-panel--b" />
              <span className="hero-panel hero-panel--c" />
              <span className="hero-panel hero-panel--d" />
              <span className="hero-grid" />
            </div>
            <span className="welcome-hero-scrim" aria-hidden="true" />
            <div className="welcome-container welcome-hero-inner">
              <h1 className="welcome-headline">
                <span className="welcome-headline-kicker">
                  Learn how to use AI to
                </span>
                <span className="welcome-headline-slider">
                  {heroSlides.map((slide, index) => {
                    const state =
                      index === heroSlide
                        ? 'active'
                        : index === previousHeroSlide
                          ? 'past'
                          : 'next'

                    return (
                      <span
                        key={slide}
                        className="welcome-slide"
                        data-state={state}
                        aria-hidden={state !== 'active'}
                      >
                        {slide}
                      </span>
                    )
                  })}
                </span>
              </h1>
              <div
                className="welcome-slide-dots"
                role="group"
                aria-label="Hero highlights"
              >
                {heroSlides.map((slide, index) => (
                  <button
                    key={slide}
                    type="button"
                    className={`welcome-slide-dot${
                      index === heroSlide ? ' is-active' : ''
                    }`}
                    onClick={() => {
                      if (index !== heroSlide) setHeroSlide(index)
                    }}
                    aria-label={`Show: ${slide}`}
                    aria-current={index === heroSlide ? 'true' : undefined}
                  />
                ))}
              </div>
              <p className="welcome-tagline">
                Short courses. Real workflows. Your own pace.
              </p>

              {blockedMessage && (
                <div className="login-suspended" role="alert">
                  <strong>Account suspended</strong>
                  <span>{blockedMessage}</span>
                  <span>
                    You cannot sign in or register with this email. Contact
                    support if you think this is a mistake.
                  </span>
                </div>
              )}

              {signUpError && !quickSignupOpen && (
                <div className="error-msg login-auth-error" role="alert">
                  {signUpError}
                </div>
              )}

              {inAppBrowser && (
                <div className="inapp-notice" role="note">
                  <strong>Opened inside Facebook or Instagram?</strong>
                  <span>
                    Google sign-up can be blocked in this browser. Tap the
                    menu and choose <strong>Open in browser</strong>, or{' '}
                    <a
                      href={getGeneralInquiryUrl()}
                      target="_blank"
                      rel="noreferrer"
                    >
                      buy on WhatsApp
                    </a>
                    .
                  </span>
                </div>
              )}

              <div className="welcome-cta">
                <button
                  type="button"
                  className={`google-btn welcome-google${
                    inAppBrowser ? ' buy-whatsapp-btn' : ''
                  }`}
                  onClick={startOrWhatsApp}
                  disabled={!inAppBrowser && (loading || signingIn)}
                >
                  {!inAppBrowser && (
                    <img
                      src={GOOGLE_ICON_URL}
                      alt=""
                    />
                  )}
                  {inAppBrowser ? 'Buy on WhatsApp' : 'Sign up with Google'}
                </button>
                <a className="welcome-ghost" href="#showcase">
                  Browse the reels
                </a>
              </div>
            </div>
          </section>

          <section
            className="magic"
            id="showcase"
            onContextMenu={(event) => event.preventDefault()}
          >
            <div className="welcome-container">
              <div className="welcome-section-head magic-head">
                <span className="welcome-eyebrow">Sample reels</span>
                <h2>See the style before you start.</h2>
                <p>
                  Short silent loops from each track. Watch a few, then pick
                  your course.
                </p>
              </div>

              <div className="magic-rows">
                {videoCategories.map((category) => (
                  <div className="magic-row" key={category.key}>
                    <div className="magic-row-head">
                      <h3>{category.title}</h3>
                    </div>

                    <div className="magic-grid">
                      {category.videos.map((src) => (
                        <LoopVideo
                          key={src}
                          src={src}
                          label={category.title}
                          onLearn={startOrWhatsApp}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="welcome-final">
            <div className="welcome-container welcome-final-inner">
              <h2>Your next scene starts here.</h2>
              <p>Join {PLATFORM_NAME} and turn AI into your creative edge.</p>
              <button
                type="button"
                className={`google-btn${inAppBrowser ? ' buy-whatsapp-btn' : ''}`}
                onClick={startOrWhatsApp}
                disabled={!inAppBrowser && (loading || signingIn)}
              >
                {!inAppBrowser && (
                  <img
                    src={GOOGLE_ICON_URL}
                    alt=""
                  />
                )}
                {inAppBrowser ? 'Buy on WhatsApp' : 'Sign up with Google'}
              </button>
            </div>

            <div className="welcome-final-marquee" aria-hidden="true">
              <div className="welcome-final-track">
                {[0, 1].map((group) => (
                  <div className="welcome-final-group" key={group}>
                    {[
                      'AI Movies',
                      'Comedy',
                      'Celebrity Content',
                      'Sad Story',
                      'Monetization',
                    ].map((item) => (
                      <span key={item}>{item}</span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </section>
        </main>

        <footer className="welcome-footer">
          <span className="welcome-footer-word" aria-hidden="true">
            {PLATFORM_NAME}
          </span>
          <div className="welcome-container">
            <div className="welcome-footer-top">
              <div className="welcome-footer-brand">
                <span className="brand welcome-brand">
                  <span className="brand-word">{PLATFORM_NAME}</span>
                </span>
                <p>Learn AI. Make stories. Get paid.</p>
              </div>

              <nav className="welcome-footer-links" aria-label="Footer">
                <a href="#showcase">Showcase</a>
                <button
                  type="button"
                  onClick={startOrWhatsApp}
                  disabled={!inAppBrowser && (loading || signingIn)}
                >
                  {inAppBrowser ? 'Buy on WhatsApp' : 'Sign up'}
                </button>
              </nav>
            </div>

            <div className="welcome-footer-bottom">
              <p>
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
              <p>Built for creators.</p>
            </div>
          </div>
        </footer>
      </div>

      {quickSignupOpen && !user &&
        createPortal(
          <div className="modal-backdrop quick-signup-backdrop">
            <div
              className="modal quick-signup-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="quick-signup-title"
            >
              <button
                type="button"
                className="checkout-close quick-signup-close"
                onClick={dismissQuickSignup}
                aria-label="Close sign up prompt"
              >
                ×
              </button>
              <h3 id="quick-signup-title">Sign up in one click</h3>
              <p className="modal-sub">
                Continue with Google. No password to remember.
              </p>

              {inAppBrowser && (
                <div className="inapp-notice compact" role="note">
                  Google sign-up can be blocked inside Facebook or Instagram.
                  Open this page in your browser, or{' '}
                  <a
                    href={getGeneralInquiryUrl()}
                    target="_blank"
                    rel="noreferrer"
                  >
                    buy on WhatsApp
                  </a>
                  .
                </div>
              )}

              {blockedMessage && (
                <p className="error-msg" role="alert">
                  {blockedMessage}
                </p>
              )}
              {signUpError && (
                <p className="error-msg" role="alert">
                  {signUpError}
                </p>
              )}

              <button
                type="button"
                className={`google-btn${inAppBrowser ? ' buy-whatsapp-btn' : ''}`}
                onClick={startOrWhatsApp}
                disabled={!inAppBrowser && (loading || signingIn)}
              >
                {!inAppBrowser && <img src={GOOGLE_ICON_URL} alt="" />}
                {inAppBrowser
                  ? 'Buy on WhatsApp'
                  : signingIn
                    ? 'Opening Google…'
                    : 'Continue with Google'}
              </button>
              <button
                type="button"
                className="quick-signup-dismiss"
                onClick={dismissQuickSignup}
              >
                Maybe later
              </button>
            </div>
          </div>,
          document.body
        )}
    </PageTransition>
  )
}

export default Login
