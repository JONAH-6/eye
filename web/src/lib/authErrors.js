export const getGoogleAuthErrorMessage = (error) => {
  switch (error?.code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-up was cancelled. Tap the button to try again.'
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google window. Allow popups and try again, or use our WhatsApp group.'
    case 'auth/operation-not-supported-in-this-environment':
    case 'auth/web-storage-unsupported':
      return 'This browser blocks Google sign-up. Open the page in Chrome or Safari, or use our WhatsApp group.'
    case 'auth/unauthorized-domain':
      return 'This site is not authorized for Google sign-in. Please contact support.'
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.'
    default:
      return 'Could not sign up with Google. Please try again.'
  }
}

export const shouldUseRedirectFallback = (error, inAppBrowser) => {
  if (inAppBrowser) return false
  const code = error?.code || ''
  return (
    code === 'auth/popup-blocked' ||
    code === 'auth/operation-not-supported-in-this-environment'
  )
}
