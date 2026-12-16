const parseUrl = (value) => {
  try {
    return new URL(value)
  } catch {
    return null
  }
}

const getYouTubeId = (url) => {
  const host = url.hostname.replace(/^www\.|^m\./, '')
  if (host === 'youtu.be') return url.pathname.split('/').filter(Boolean)[0]
  if (host !== 'youtube.com' && host !== 'youtube-nocookie.com') return null

  if (url.pathname.startsWith('/shorts/')) {
    return url.pathname.split('/')[2]
  }

  if (url.pathname.startsWith('/embed/')) {
    return url.pathname.split('/')[2]
  }

  return url.searchParams.get('v')
}

const getVimeoId = (url) => {
  const host = url.hostname.replace(/^www\./, '')
  if (host !== 'vimeo.com' && host !== 'player.vimeo.com') return null

  const parts = url.pathname.split('/').filter(Boolean)
  if (host === 'player.vimeo.com' && parts[0] === 'video') return parts[1]
  return parts[0]
}

const CourseVideo = ({ url, poster }) => {
  if (!url) return null

  const parsed = parseUrl(url)
  const youTubeId = parsed ? getYouTubeId(parsed) : null
  const vimeoId = parsed ? getVimeoId(parsed) : null

  if (youTubeId) {
    return (
      <div className="course-video">
        <iframe
          src={`https://www.youtube.com/embed/${youTubeId}`}
          title="Course preview"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          loading="lazy"
        />
      </div>
    )
  }

  if (vimeoId) {
    return (
      <div className="course-video">
        <iframe
          src={`https://player.vimeo.com/video/${vimeoId}`}
          title="Course preview"
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
          loading="lazy"
        />
      </div>
    )
  }

  return (
    <div className="course-video">
      <video
        controls
        playsInline
        preload="metadata"
        poster={poster || undefined}
        src={url}
      >
        Your browser does not support the video tag.
      </video>
    </div>
  )
}

export default CourseVideo
