import { useEffect } from 'react'

import { useNavigate } from 'react-router-dom'

import AppBackground from '../components/AppBackground'
import PageTransition from '../components/PageTransition'
import { PLATFORM_NAME, PLATFORM_TAGLINE } from '../config'
import { useAuth } from '../context/authcontext'
import useWallpaper from '../lib/useWallpaper'

const FAQs = [
  {
    q: 'What is Eye?',
    a: 'Eye is a curated marketplace for premium video courses. Every title is handpicked, so you spend less time searching and more time learning.',
  },
  {
    q: 'Do I need an account?',
    a: 'Yes. Sign in with Google to browse the catalog and keep your purchases in sync across every device.',
  },
  {
    q: 'How do I buy a course?',
    a: 'Open any course, tap Buy, and finish the secure checkout. Your purchase is saved to your History right away.',
  },
  {
    q: 'Can I watch a course again later?',
    a: 'Anytime. Every course you buy stays in your History, ready to replay whenever you want.',
  },
]

const features = [
  {
    title: 'Handpicked courses',
    text: 'Every title is chosen for quality and clarity. No filler, no endless scrolling — just lessons worth your time.',
    icon: (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
      </svg>
    ),
  },
  {
    title: 'Focused library',
    text: 'One clean place for everything you want to learn. No noise, no clutter, and nothing to distract you.',
    icon: (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 3 3 7.5l9 4.5 9-4.5L12 3z" />
        <path d="M3 12l9 4.5 9-4.5" />
        <path d="M3 16.5 12 21l9-4.5" />
      </svg>
    ),
  },
  {
    title: 'Yours to rewatch',
    text: 'Buy once and keep access. Replay any lesson whenever you need a refresher, on any device.',
    icon: (
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="m10 8.5 5 3.5-5 3.5v-7z" />
      </svg>
    ),
  },
]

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
              <a href="#why">Why Eye</a>
              <a href="#about">About</a>
              <a href="#faq">FAQ</a>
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
              <span className="welcome-eyebrow">Premium courses, curated</span>
              <h1>Welcome to {PLATFORM_NAME}</h1>
              <p className="welcome-tagline">{PLATFORM_TAGLINE}</p>
              <p className="welcome-lead">
                Focused, high-quality courses without the noise. One clean
                library, handpicked lessons, and everything you buy stays
                yours.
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
                <a className="welcome-ghost" href="#why">
                  Explore why Eye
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

          <section className="welcome-section" id="why">
            <div className="welcome-container">
              <div className="welcome-section-head">
                <span className="welcome-eyebrow">Why Eye</span>
                <h2>A calmer way to learn</h2>
                <p>
                  Focused, high-quality courses without the noise. One clean
                  library, handpicked lessons, and everything you buy stays
                  yours.
                </p>
              </div>

              <div className="welcome-features">
                {features.map((feature) => (
                  <article key={feature.title} className="welcome-feature">
                    <span className="welcome-feature-icon">
                      {feature.icon}
                    </span>
                    <h3>{feature.title}</h3>
                    <p>{feature.text}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section className="welcome-section alt" id="about">
            <div className="welcome-container welcome-about-grid">
              <div>
                <span className="welcome-eyebrow">About Eye</span>
                <h2>Built for people who want to move forward</h2>
              </div>

              <div className="welcome-about-copy">
                <p className="welcome-about-strong">
                  Eye brings together premium courses from trusted creators. No
                  endless scrolling and no filler — just lessons that move you
                  forward, at your own pace.
                </p>
                <p>
                  We keep the catalog small and deliberate. Every course is
                  reviewed before it goes live, so what you see is worth your
                  time. Buy once, keep access, and return whenever you want.
                </p>
                <p>
                  Whether you are sharpening a skill or starting something new,
                  Eye gives you a focused place to learn without the noise.
                </p>
              </div>
            </div>
          </section>

          <section className="welcome-section" id="faq">
            <div className="welcome-container">
              <div className="welcome-section-head">
                <span className="welcome-eyebrow">Common questions</span>
                <h2>Everything you need to know</h2>
              </div>

              <div className="welcome-faq">
                {FAQs.map((item) => (
                  <details key={item.q}>
                    <summary>{item.q}</summary>
                    <p>{item.a}</p>
                  </details>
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
