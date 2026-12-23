const IN_APP_BROWSER_RE =
  /FBAN|FBAV|FBIOS|FB_IAB|Instagram|Messenger|Line\/|TikTok|musical_ly|Twitter|LinkedInApp|Snapchat/i

export const isInAppBrowser = () =>
  typeof navigator !== 'undefined' &&
  IN_APP_BROWSER_RE.test(navigator.userAgent || '')
