import { useEffect, useReducer, useRef, useState } from 'react'

import { useNavigate } from 'react-router-dom'

import PageTransition from '../components/PageTransition'
import { PLATFORM_NAME } from '../config'
import { useAuth } from '../context/authcontext'

const clips = (folder, count = 5) =>
  Array.from(
    { length: count },
    (_, index) => `/videos/${folder}/${index + 1}.mp4`
  )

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
  const { user, signInWithGoogle, loading, blockedMessage } = useAuth()
  const navigate = useNavigate()
  const [{ current: heroSlide, previous: previousHeroSlide }, setHeroSlide] =
    useReducer(heroSlideReducer, {
      current: 0,
      previous: heroSlides.length - 1,
    })

  useEffect(() => {
    if (!loading && user) navigate('/', { replace: true })
  }, [user, loading, navigate])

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

  const start = () => {
    if (!loading) signInWithGoogle()
  }

  return (
    <PageTransition>
      <div className="welcome" id="top">
        <header className="welcome-nav">
          <div className="welcome-container welcome-nav-inner">
            <a className="brand welcome-brand" href="#top">
              <span className="brand-mark" aria-hidden="true">
                ✦
              </span>
              <span className="brand-word">{PLATFORM_NAME}</span>
            </a>

            <nav className="welcome-links" aria-label="Welcome">
              <a href="#showcase">Showcase</a>
            </nav>

            <button
              type="button"
              className="welcome-start"
              onClick={start}
              disabled={loading}
            >
              Sign up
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

              <div className="welcome-cta">
                <button
                  type="button"
                  className="google-btn welcome-google"
                  onClick={start}
                  disabled={loading}
                >
                  <img
                    src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                    alt=""
                  />
                  Sign up with Google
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
                          onLearn={start}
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
                className="google-btn"
                onClick={start}
                disabled={loading}
              >
                <img
                  src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                  alt=""
                />
                Sign up with Google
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
                  <span className="brand-mark" aria-hidden="true">
                    ✦
                  </span>
                  <span className="brand-word">{PLATFORM_NAME}</span>
                </span>
                <p>Learn AI. Make stories. Get paid.</p>
              </div>

              <nav className="welcome-footer-links" aria-label="Footer">
                <a href="#showcase">Showcase</a>
                <button type="button" onClick={start} disabled={loading}>
                  Sign up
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
    </PageTransition>
  )
}

export default Login
