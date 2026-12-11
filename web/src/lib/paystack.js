import { addDoc, collection, serverTimestamp } from 'firebase/firestore'

import { CURRENCY, PAYSTACK_PUBLIC_KEY } from '../config'
import { db } from '../firebase'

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
      callback: async (response) => {
        try {
          await saveOrder({ course, user, reference: response.reference })
        } catch (error) {
          console.error('Could not save order:', error)
        }
        onSuccess?.(response)
      },
      onClose: () => onClose?.(),
    })
    handler.openIframe()
  } catch (error) {
    onError?.(error.message || 'Could not start checkout.')
  }
}
