import { PLATFORM_NAME, WHATSAPP_NUMBER } from '../config'

export const getWhatsAppUrl = (message) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`

export const getCourseAccessMessage = (course, reference) => {
  const title = course?.title || 'course'
  const lines = [
    `Hi, I just bought "${title}" on ${PLATFORM_NAME}. How can I access the course?`,
  ]

  if (reference) lines.push(`Payment ref: ${reference}`)
  if (typeof window !== 'undefined' && course?.id) {
    lines.push(`Course link: ${window.location.origin}/course/${course.id}`)
  }

  return lines.join('\n')
}

export const getCourseAccessUrl = (course, reference) =>
  getWhatsAppUrl(getCourseAccessMessage(course, reference))
