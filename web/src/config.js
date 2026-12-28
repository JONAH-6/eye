// iLearn — platform configuration

export const PLATFORM_NAME = 'iLearn'
export const PLATFORM_TAGLINE = 'Learn something that changes everything.'

// Only these Google accounts can open the admin dashboard and write courses.
// Keep this in sync with the admin email in firestore.rules.
export const ADMIN_EMAILS = ['maziemeka6@gmail.com']

// Paystack public key for course checkout. Public keys are safe in the browser.
// The secret key must never be placed in this file or any client-side code.
export const PAYSTACK_PUBLIC_KEY =
  'pk_live_1868667df0704f583055b189f21c85769a6ddebd'

// Currency used for prices / Paystack
export const CURRENCY = 'NGN'
export const CURRENCY_SYMBOL = '₦'

// WhatsApp group for course inquiries and buyer access
export const WHATSAPP_GROUP_URL =
  'https://chat.whatsapp.com/LEo19mO5N1VCq27dQWanLI'

// Meta Pixel ID for Facebook/Instagram ad tracking. Leave empty to disable.
export const META_PIXEL_ID = ''

export const isAdminEmail = (email) =>
  ADMIN_EMAILS.map((e) => e.toLowerCase()).includes((email || '').toLowerCase())
