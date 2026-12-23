import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'

import {
  GoogleAuthProvider,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth'
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore'

import { isAdminEmail } from '../config'
import { auth, db } from '../firebase'
import { trackMetaEvent } from '../lib/tracking'

const AuthContext = createContext(null)

export const useAuth = () => useContext(AuthContext)

const HEARTBEAT_MS = 60 * 1000

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null) // firebase user
  const [profile, setProfile] = useState(null) // { isBlocked, displayName, ... }
  const [loading, setLoading] = useState(true)
  const [blockedMessage, setBlockedMessage] = useState('')
  const [authError, setAuthError] = useState(null)
  const profileUnsubRef = useRef(null)
  const heartbeatRef = useRef(null)
  const activeUidRef = useRef(null)
  const activeUserRef = useRef(null)
  const blockedRef = useRef(false)

  // On mount: watch auth state.
  // IMPORTANT: flip `loading` off as soon as auth is known. The Firestore
  // profile load happens in the background so it never blocks the UI.
  useEffect(() => {
    getRedirectResult(auth).catch((error) => {
      console.error('Google redirect sign-up failed:', error?.code || 'unknown')
      setAuthError(error)
    })

    const stopHeartbeat = () => {
      if (heartbeatRef.current) {
        clearInterval(heartbeatRef.current)
        heartbeatRef.current = null
      }
    }

    const markActive = (uid, account) => {
      if (!uid) return
      const payload = { isOnline: true, lastActive: serverTimestamp() }
      if (account) {
        payload.uid = uid
        payload.email = account.email ?? null
        payload.displayName = account.displayName ?? null
        payload.photoURL = account.photoURL ?? null
      }
      setDoc(doc(db, 'users', uid), payload, { merge: true }).catch(() => {})
    }

    const startHeartbeat = (uid, account) => {
      stopHeartbeat()
      activeUidRef.current = uid
      activeUserRef.current = account
      markActive(uid, account)
      heartbeatRef.current = setInterval(
        () => markActive(activeUidRef.current, activeUserRef.current),
        HEARTBEAT_MS
      )
    }

    const handleVisibility = () => {
      if (
        typeof document !== 'undefined' &&
        document.visibilityState === 'visible' &&
        activeUidRef.current
      ) {
        markActive(activeUidRef.current, activeUserRef.current)
      }
    }

    const handlePageHide = () => {
      const uid = activeUidRef.current
      if (!uid) return
      setDoc(
        doc(db, 'users', uid),
        { isOnline: false, lastActive: serverTimestamp() },
        { merge: true }
      ).catch(() => {})
    }

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility)
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', handlePageHide)
    }

    const unsubAuth = onAuthStateChanged(auth, (u) => {
      // stop watching the previous user's profile
      if (profileUnsubRef.current) {
        profileUnsubRef.current()
        profileUnsubRef.current = null
      }

      setUser(u)
      setLoading(false)

      if (!u) {
        stopHeartbeat()
        activeUidRef.current = null
        setProfile(null)
        return
      }

      blockedRef.current = false
      const ref = doc(db, 'users', u.uid)
      startHeartbeat(u.uid, u)

      // Keep the profile live (presence + admin block state).
      profileUnsubRef.current = onSnapshot(
        ref,
        (snap) => {
          if (!snap.exists()) return

          const data = snap.data()
          setProfile({ id: snap.id, ...data })

          if (data.isBlocked) {
            const message =
              data.blockedReason ||
              'This account has been suspended. Contact support.'
            setBlockedMessage(message)
            if (!blockedRef.current) {
              blockedRef.current = true
              signOut(auth).catch(() => {})
            }
          } else {
            blockedRef.current = false
            setBlockedMessage('')
          }
        },
        (error) => console.error('Failed to watch user profile:', error)
      )

      // Background sync: fill in identity and join date without blocking the UI.
      ;(async () => {
        try {
          const existing = await getDoc(ref)
          const data = existing.exists() ? existing.data() : null

          const next = {
            uid: u.uid,
            email: u.email ?? null,
            displayName: u.displayName ?? null,
            photoURL: u.photoURL ?? null,
            isOnline: true,
            lastLogin: serverTimestamp(),
            lastActive: serverTimestamp(),
          }

          if (!data || !data.joinedAt) {
            next.joinedAt = serverTimestamp()
          }

          await setDoc(ref, next, { merge: true })

          if (!data || !data.joinedAt) {
            trackMetaEvent('CompleteRegistration', { status: true })
          }
        } catch (error) {
          console.error('Failed to save user profile:', error)
          // Auth still works even if Firestore is unavailable; the heartbeat
          // retries the identity fields on its next tick.
          setProfile((current) =>
            current ?? {
              id: u.uid,
              uid: u.uid,
              email: u.email,
              displayName: u.displayName,
              photoURL: u.photoURL,
              isBlocked: false,
            }
          )
        }
      })()
    })

    return () => {
      unsubAuth()
      stopHeartbeat()
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility)
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('pagehide', handlePageHide)
      }
      if (profileUnsubRef.current) profileUnsubRef.current()
      activeUidRef.current = null
      activeUserRef.current = null
    }
  }, [])

  // Admin is decided by the email list in config.js (and the Firestore rules)
  const isAdmin = !!user && isAdminEmail(user.email)

  const signInWithGoogle = async () => {
    setBlockedMessage('')
    setAuthError(null)
    const provider = new GoogleAuthProvider()
    const credential = await signInWithPopup(auth, provider)
    const account = credential.user

    if (account) {
      try {
        const statusSnap = await getDoc(doc(db, 'users', account.uid))
        if (statusSnap.exists() && statusSnap.data().isBlocked) {
          const message =
            statusSnap.data().blockedReason ||
            'This account has been suspended. Contact support.'
          setBlockedMessage(message)
          await signOut(auth)
          return null
        }
      } catch (error) {
        console.error('Failed to check account status:', error)
      }

      try {
        await setDoc(
          doc(db, 'users', account.uid),
          {
            uid: account.uid,
            email: account.email ?? null,
            displayName: account.displayName ?? null,
            photoURL: account.photoURL ?? null,
            isOnline: true,
            lastLogin: serverTimestamp(),
            lastActive: serverTimestamp(),
          },
          { merge: true }
        )
      } catch (error) {
        console.error('Failed to save signed-in user:', error)
      }
    }

    return credential
  }

  const signInWithGoogleRedirect = async () => {
    setBlockedMessage('')
    setAuthError(null)
    const provider = new GoogleAuthProvider()
    await signInWithRedirect(auth, provider)
  }

  const clearAuthError = useCallback(() => setAuthError(null), [])

  const logout = async () => {
    const uid = user?.uid
    if (uid) {
      try {
        await setDoc(
          doc(db, 'users', uid),
          { isOnline: false, lastActive: serverTimestamp() },
          { merge: true }
        )
      } catch (error) {
        console.error('Failed to mark user offline:', error)
      }
    }
    await signOut(auth)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAdmin,
        blockedMessage,
        authError,
        clearAuthError,
        signInWithGoogle,
        signInWithGoogleRedirect,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
