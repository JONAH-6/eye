import { createContext, useContext, useEffect, useRef, useState } from 'react'

import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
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

const AuthContext = createContext(null)

export const useAuth = () => useContext(AuthContext)

const HEARTBEAT_MS = 60 * 1000

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null) // firebase user
  const [profile, setProfile] = useState(null) // { isBlocked, displayName, ... }
  const [loading, setLoading] = useState(true)
  const profileUnsubRef = useRef(null)
  const heartbeatRef = useRef(null)
  const activeUidRef = useRef(null)

  // On mount: watch auth state.
  // IMPORTANT: flip `loading` off as soon as auth is known. The Firestore
  // profile load happens in the background so it never blocks the UI.
  useEffect(() => {
    const stopHeartbeat = () => {
      if (heartbeatRef.current) {
        clearInterval(heartbeatRef.current)
        heartbeatRef.current = null
      }
    }

    const markActive = (uid) => {
      if (!uid) return
      setDoc(
        doc(db, 'users', uid),
        { isOnline: true, lastActive: serverTimestamp() },
        { merge: true }
      ).catch(() => {})
    }

    const startHeartbeat = (uid) => {
      stopHeartbeat()
      activeUidRef.current = uid
      markActive(uid)
      heartbeatRef.current = setInterval(() => markActive(uid), HEARTBEAT_MS)
    }

    const handleVisibility = () => {
      if (
        typeof document !== 'undefined' &&
        document.visibilityState === 'visible' &&
        activeUidRef.current
      ) {
        markActive(activeUidRef.current)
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

      const ref = doc(db, 'users', u.uid)
      startHeartbeat(u.uid)

      // Background sync — does not block rendering.
      ;(async () => {
        try {
          const existing = await getDoc(ref)
          const data = existing.exists() ? existing.data() : null

          const next = {
            uid: u.uid,
            email: u.email,
            displayName: u.displayName,
            photoURL: u.photoURL,
            isOnline: true,
            lastLogin: serverTimestamp(),
            lastActive: serverTimestamp(),
          }

          if (!data) {
            next.isBlocked = false
            next.joinedAt = serverTimestamp()
          } else if (!data.joinedAt) {
            next.joinedAt = serverTimestamp()
          }

          await setDoc(ref, next, { merge: true })

          // watch profile (isBlocked live + presence)
          profileUnsubRef.current = onSnapshot(ref, (snap) => {
            if (snap.exists()) {
              setProfile({ id: snap.id, ...snap.data() })
            }
          })
        } catch (error) {
          console.error('Failed to load user profile:', error)
          // auth still works even if Firestore fails
          setProfile({
            uid: u.uid,
            email: u.email,
            displayName: u.displayName,
            photoURL: u.photoURL,
            isBlocked: false,
          })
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
    }
  }, [])

  // Admin is decided by the email list in config.js (and the Firestore rules)
  const isAdmin = !!user && isAdminEmail(user.email)

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider()
    await signInWithPopup(auth, provider)
  }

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
      value={{ user, profile, loading, isAdmin, signInWithGoogle, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}
