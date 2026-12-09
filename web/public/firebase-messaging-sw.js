/* eslint-disable no-undef */
importScripts('https://www.gstatic.com/firebasejs/13.4.0/firebase-app-compat.js')
importScripts(
  'https://www.gstatic.com/firebasejs/13.4.0/firebase-messaging-compat.js'
)

firebase.initializeApp({
  apiKey: 'AIzaSyDWNn21b61W-B1hQWf2IXL3x1XP_ENV3aE',
  authDomain: 'eyes-358ce.firebaseapp.com',
  projectId: 'eyes-358ce',
  storageBucket: 'eyes-358ce.firebasestorage.app',
  messagingSenderId: '353348035776',
  appId: '1:353348035776:web:742d51a39e955904957925',
})

const messaging = firebase.messaging()

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || 'New message'
  const options = {
    body: payload.notification?.body || '',
    icon: '/favicon.png',
  }
  self.registration.showNotification(title, options)
})
