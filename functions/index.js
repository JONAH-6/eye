const { onDocumentCreated } = require('firebase-functions/v2/firestore')
const { initializeApp } = require('firebase-admin/app')
const { getFirestore } = require('firebase-admin/firestore')
const { getMessaging } = require('firebase-admin/messaging')

initializeApp()

/**
 * When a new message is created, push a notification to every saved device token.
 * Requires the Blaze plan (Cloud Functions).
 */
exports.notifyOnNewMessage = onDocumentCreated(
  'messages/{messageId}',
  async (event) => {
    const snap = event.data
    if (!snap) return

    const msg = snap.data()
    const db = getFirestore()

    const usersSnap = await db.collection('users').get()
    const allTokens = []

    usersSnap.forEach((d) => {
      const tokens = d.data().fcmTokens
      if (Array.isArray(tokens)) allTokens.push(...tokens)
    })

    const tokens = [...new Set(allTokens)]
    if (tokens.length === 0) return

    const title = msg.isBot ? 'Bot' : msg.name || 'New message'
    const body =
      msg.type === 'image'
        ? '📷 Photo'
        : msg.type === 'video'
          ? '🎥 Video'
          : msg.type === 'audio'
            ? '🎤 Voice note'
            : msg.text || ''

    const res = await getMessaging().sendEachForMulticast({
      tokens,
      notification: { title, body },
      webpush: { fcmOptions: { link: '/' } },
    })

    // Clean up tokens that are no longer valid
    const invalid = []
    res.responses.forEach((r, i) => {
      if (!r.success) invalid.push(tokens[i])
    })

    if (invalid.length > 0) {
      const batch = db.batch()
      usersSnap.forEach((d) => {
        const current = d.data().fcmTokens || []
        const remaining = current.filter((t) => !invalid.includes(t))
        if (remaining.length !== current.length) {
          batch.update(d.ref, { fcmTokens: remaining })
        }
      })
      await batch.commit()
    }
  }
)
