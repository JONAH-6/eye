import { useEffect, useRef, useState } from 'react'

import { copyCourseLink } from '../lib/share'

const LinkIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.2 1.2" />
    <path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.2-1.2" />
  </svg>
)

const CheckIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.1"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m5 12 4.2 4.2L19 6.5" />
  </svg>
)

const CopyLinkButton = ({
  courseId,
  className = '',
  label = 'Copy link',
  showLabel = false,
  onCopied,
}) => {
  const [copied, setCopied] = useState(false)
  const timer = useRef(null)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const handleCopy = async (event) => {
    event.preventDefault()
    event.stopPropagation()

    const ok = await copyCourseLink(courseId)
    onCopied?.(ok)
    if (!ok) return

    setCopied(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <button
      type="button"
      className={`copy-link-btn${copied ? ' is-copied' : ''}${
        className ? ` ${className}` : ''
      }`}
      onClick={handleCopy}
      aria-label={copied ? 'Product link copied' : 'Copy product link'}
      title={copied ? 'Link copied' : 'Copy product link'}
    >
      {copied ? <CheckIcon /> : <LinkIcon />}
      {showLabel && <span>{copied ? 'Link copied' : label}</span>}
    </button>
  )
}

export default CopyLinkButton
