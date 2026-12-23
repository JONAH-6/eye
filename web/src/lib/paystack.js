import {
  addDoc,
  collection,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore'

import { CURRENCY, PAYSTACK_PUBLIC_KEY } from '../config'
import { db } from '../firebase'
import { trackMetaEvent } from './tracking'

export const isPaymentConfigured = () => !!PAYSTACK_PUBLIC_KEY

const loadPaystack = () =>
  new Promise((resolve, reject) => {
    if (window.PaystackPop) return resolve(window.PaystackPop)

    const existing = document.querySelector('script[data-paystack]')
    if (existing) {
      existing.addEventListener('load', () => resolve(window.PaystackPop))
      existing.addEventListener('error', () =>
        reject(new Error('Could not load Paystack'))
      )
      return
    }

    const script = document.createElement('script')
    script.src = 'https://js.paystack.co/v1/inline.js'
    script.async = true
    script.dataset.paystack = 'true'
    script.onload = () => resolve(window.PaystackPop)
    script.onerror = () => reject(new Error('Could not load Paystack'))
    document.body.appendChild(script)
  })

export const preloadPaystack = () => {
  loadPaystack().catch(() => {})
}

const saveOrder = ({ course, user, reference }) =>
  addDoc(collection(db, 'orders'), {
    reference,
    courseId: course.id,
    courseTitle: course.title,
    amount: Number(course.price) || 0,
    currency: CURRENCY,
    uid: user.uid,
    userEmail: user.email,
    userName: user.displayName || '',
    status: 'successful',
    createdAt: serverTimestamp(),
  })

const recordPaymentAttempt = async ({ course, user, status, reason }) => {
  try {
    await addDoc(collection(db, 'orders'), {
      reference: null,
      courseId: course.id,
      courseTitle: course.title,
      amount: Number(course.price) || 0,
      currency: CURRENCY,
      uid: user.uid,
      userEmail: user.email,
      userName: user.displayName || '',
      status,
      reason: reason || '',
      createdAt: serverTimestamp(),
    })
  } catch (error) {
    console.error('Could not record payment attempt:', error)
  }

  const field =
    status === 'cancelled' ? 'paymentCancellations' : 'paymentFailures'
  const userRef = doc(db, 'users', user.uid)
  let count = 0

  try {
    const snapshot = await getDoc(userRef)
    const data = snapshot.exists() ? snapshot.data() : {}
    count = Number(data[field] || 0) + 1

    await setDoc(
      userRef,
      {
        uid: user.uid,
        email: user.email ?? null,
        displayName: user.displayName ?? null,
        [field]: count,
        lastPaymentAttemptAt: serverTimestamp(),
      },
      { merge: true }
    )
  } catch (error) {
    console.error('Could not update payment stats:', error)
  }

  return { count, status }
}

/**
 * Opens the Paystack popup and records the order on success.
 * `email` is only used for the Paystack receipt; the order is tied to the
 * signed-in account so it shows up in History.
 */
export const payForCourse = async ({
  course,
  user,
  email,
  onSuccess,
  onClose,
  onError,
}) => {
  if (!PAYSTACK_PUBLIC_KEY) {
    onError?.(
      'Checkout is not set up yet. Add your Paystack public key in web/src/config.js.'
    )
    return
  }
  if (!user?.email) {
    onError?.('You need to be signed in to buy.')
    return
  }
  if (!Number(course?.price)) {
    onError?.('This course has no price set yet.')
    return
  }

  let finished = false
  const trackingPayload = {
    value: Number(course.price),
    currency: CURRENCY,
    content_name: course.title,
    content_ids: [course.id],
    content_type: 'product',
  }

  trackMetaEvent('InitiateCheckout', trackingPayload)

  try {
    const PaystackPop = window.PaystackPop || (await loadPaystack())
    const handler = PaystackPop.setup({
      key: PAYSTACK_PUBLIC_KEY,
      email: (email || user.email).trim(),
      amount: Math.round(Number(course.price) * 100),
      currency: CURRENCY,
      metadata: {
        courseId: course.id,
        courseTitle: course.title,
        custom_fields: [
          {
            display_name: 'Course',
            variable_name: 'course',
            value: course.title,
          },
        ],
      },
      callback: (response) => {
        finished = true
        trackMetaEvent('Purchase', trackingPayload)
        saveOrder({ course, user, reference: response.reference })
          .catch((error) => {
            console.error('Could not save order:', error)
          })
          .then(() => onSuccess?.(response))
      },
      onClose: () => {
        if (finished) return
        finished = true
        recordPaymentAttempt({
          course,
          user,
          status: 'cancelled',
          reason: 'Checkout closed before payment completed.',
        })
          .then((result) => onClose?.(result))
          .catch((error) => {
            console.error('Could not record cancelled payment:', error)
            onClose?.({ count: 0, status: 'cancelled' })
          })
      },
    })
    handler.openIframe()
  } catch (error) {
    if (finished) return
    finished = true
    const message = error.message || 'Could not start checkout.'
    recordPaymentAttempt({
      course,
      user,
      status: 'failed',
      reason: message,
    })
      .then((result) => onError?.(message, result))
      .catch(() => onError?.(message))
  }
}
