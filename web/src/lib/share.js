export const getCourseLink = (courseId) => {
  if (typeof window === 'undefined') return ''
  return `${window.location.origin}/course/${courseId}`
}

export const copyText = async (text) => {
  if (!text) return false

  let copiedWithApi = false

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      copiedWithApi = true
    }
  } catch {
    copiedWithApi = false
  }

  if (copiedWithApi) return true

  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.top = '-9999px'
    document.body.appendChild(textarea)
    textarea.select()
    const copied = document.execCommand('copy')
    document.body.removeChild(textarea)
    return copied
  } catch {
    return false
  }
}

export const copyCourseLink = (courseId) => copyText(getCourseLink(courseId))
