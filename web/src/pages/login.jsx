import { useEffect, useRef, useState } from 'react'

import { useNavigate } from 'react-router-dom'

import AppBackground from '../components/AppBackground'
import PageTransition from '../components/PageTransition'
import { PLATFORM_NAME, PLATFORM_TAGLINE } from '../config'
import { useAuth } from '../context/authcontext'
import useWallpaper from '../lib/useWallpaper'

const clips = (folder) =>
  Array.from({ length: 5 }, (_, index) => `/videos/${folder}/${index + 1}.mp4`)

const videoCategories = [
  {
    key: 'celebrity',
    title: 'Celebrity AI Animation',
    videos: clips('celebrity'),
  },
  {
    key: 'movie',
    title: 'Movie AI Animation',
    videos: clips('movie'),
  },
  {
    key: 'comedy',
    title: 'Comedy AI Animation',
    videos: clips('comedy'),
  },
  {
    key: 'sad-story',
    title: 'Sad Story AI Animation',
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
  const { user, signInWithGoogle, loading } = useAuth()
  const navigate = useNavigate()
  const wallpaper = useWallpaper()

  useEffect(() => {
    if (!loading && user) navigate('/', { replace: true })
  }, [user, loading, navigate])

  const start = () => {
    if (!loading) signInWithGoogle()
  }

  return (
    <PageTransition>
      <div className="welcome" id="top">
        <AppBackground url={wallpaper} />

        <header className="welcome-nav">
          <div className="welcome-container welcome-nav-inner">
            <a className="brand welcome-brand" href="#top">
              <span className="brand-mark" aria-hidden="true">
                ✦
              </span>
              <span className="brand-word">{PLATFORM_NAME}</span>
            </a>

            <nav className="welcome-links" aria-label="Welcome">
              <a href="#magic">Magic</a>
            </nav>

            <button
              type="button"
              className="welcome-start"
              onClick={start}
              disabled={loading}
            >
              Get started
            </button>
          </div>
        </header>

        <main className="welcome-main">
          <section className="welcome-hero">
            <div className="welcome-container welcome-hero-inner">
              <span className="welcome-eyebrow">AI animation, curated</span>
              <h1>Welcome to {PLATFORM_NAME}</h1>
              <p className="welcome-tagline">{PLATFORM_TAGLINE}</p>
              <p className="welcome-lead">
                Focused, high-quality AI animation without the noise. Watch
                handpicked loops in every style, then learn how to make your
                own at your own pace.
              </p>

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
                  Start learning
                </button>
                <a className="welcome-ghost" href="#magic">
                  Watch the magic
                </a>
              </div>

              <p className="welcome-note">
                Sign in to browse and buy premium courses.
              </p>

              <div className="welcome-trust">
                <span>Secure Google sign-in</span>
                <span>Instant access</span>
                <span>Learn at your pace</span>
              </div>
            </div>
          </section>

          <section
            className="magic"
            id="magic"
            onContextMenu={(event) => event.preventDefault()}
          >
            <div className="welcome-container">
              <div className="welcome-section-head magic-head">
                <span className="welcome-eyebrow">The showcase</span>
                <h2>AI animation, on loop</h2>
                <p>
                  Twenty-second silent loops in every style — playing
                  continuously so you can feel the vibe before you sign in.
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
              <h2>Start learning today</h2>
              <p>One Google sign-in and you are in.</p>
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
                Continue with Google
              </button>
            </div>
          </section>
        </main>

        <footer className="welcome-footer">
          <div className="welcome-container welcome-footer-inner">
            <span className="brand welcome-brand">
              <span className="brand-mark" aria-hidden="true">
                ✦
              </span>
              <span className="brand-word">{PLATFORM_NAME}</span>
            </span>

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
          </div>
        </footer>
      </div>
    </PageTransition>
  )
}

export default Login
