import { useEffect } from 'react'

import { useNavigate } from 'react-router-dom'

import AppBackground from '../components/AppBackground'
import PageTransition from '../components/PageTransition'
import { PLATFORM_NAME, PLATFORM_TAGLINE } from '../config'
import { useAuth } from '../context/authcontext'
import useWallpaper from '../lib/useWallpaper'

const Login = () => {
  const { user, signInWithGoogle, loading } = useAuth()
  const navigate = useNavigate()
  const wallpaper = useWallpaper()

  useEffect(() => {
    if (!loading && user) navigate('/', { replace: true })
  }, [user, loading, navigate])

  return (
    <PageTransition>
      <div className="login-page">
        <AppBackground url={wallpaper} />
        <div className="login-glow" aria-hidden="true" />

      <div className="login-card">
        <div className="brand login-brand">
          <span className="brand-word">{PLATFORM_NAME}</span>
        </div>

        <h1>Welcome to {PLATFORM_NAME}</h1>
        <p className="login-sub">{PLATFORM_TAGLINE}</p>

        <button
          className="google-btn"
          onClick={signInWithGoogle}
          disabled={loading}
        >
          <img
            src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
            alt=""
          />
          Continue with Google
        </button>

        <p className="login-note">
          Sign in to browse and buy premium courses.
        </p>
      </div>

      <p className="login-secret">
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
    </PageTransition>
  )
}

export default Login
