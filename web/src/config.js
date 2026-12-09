// Eye — platform configuration

export const PLATFORM_NAME = 'Eye'
export const PLATFORM_TAGLINE = 'Learn something that changes everything.'

// Only these Google accounts can open the admin dashboard and write courses.
// Keep this in sync with the admin email in firestore.rules.
export const ADMIN_EMAILS = ['maziemeka6@gmail.com']

// Optional: Paystack public key for course checkout.
// Get it at https://dashboard.paystack.com/#/settings/developers (use test key first).
// Leave empty to show a "checkout not configured" message instead.
export const PAYSTACK_PUBLIC_KEY = ''

// Currency used for prices / Paystack
export const CURRENCY = 'NGN'
export const CURRENCY_SYMBOL = '₦'

export const isAdminEmail = (email) =>
  ADMIN_EMAILS.map((e) => e.toLowerCase()).includes((email || '').toLowerCase())
