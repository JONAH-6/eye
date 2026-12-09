import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getMessaging, isSupported } from 'firebase/messaging'

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: 'AIzaSyDWNn21b61W-B1hQWf2IXL3x1XP_ENV3aE',
  authDomain: 'eyes-358ce.firebaseapp.com',
  projectId: 'eyes-358ce',
  storageBucket: 'eyes-358ce.firebasestorage.app',
  messagingSenderId: '353348035776',
  appId: '1:353348035776:web:742d51a39e955904957925',
}

const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)
export const db = getFirestore(app)

// FCM (optional, lazy — only if browser supports it)
export const getFcm = async () => {
  if (await isSupported()) return getMessaging(app)
  return null
}
