import { getFcm, db } from '../firebase'
import { VAPID_KEY } from '../config'
import { doc, setDoc, arrayUnion } from 'firebase/firestore'
import { getToken, onMessage } from 'firebase/messaging'

/**
 * Ask the user for notification permission and save their FCM token
 * to their Firestore user document so the backend can push to them.
 */
export const enableNotifications = async (user) => {
  if (!('Notification' in window)) {
    throw new Error('Notifications are not supported in this browser.')
  }

  if (!VAPID_KEY) {
    throw new Error(
      'Push notifications are not configured yet. Add VAPID_KEY in web/src/config.js (Firebase Console > Cloud Messaging > Web Push certificates).'
    )
  }

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return null

  const messaging = await getFcm()
  if (!messaging) {
    throw new Error('Push messaging is not supported in this browser.')
  }

  const registration = await navigator.serviceWorker.register(
    '/firebase-messaging-sw.js'
  )

  const token = await getToken(messaging, {
    vapidKey: VAPID_KEY,
    serviceWorkerRegistration: registration,
  })

  if (token) {
    await setDoc(
      doc(db, 'users', user.uid),
      { fcmTokens: arrayUnion(token) },
      { merge: true }
    )
  }

  return token
}

/**
 * Foreground messages (tab is open). Returns an unsubscribe function.
 */
export const listenForMessages = async (onMessageReceived) => {
  const messaging = await getFcm()
  if (!messaging) return () => {}
  return onMessage(messaging, onMessageReceived)
}
