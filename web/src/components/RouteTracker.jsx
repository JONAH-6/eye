import { useEffect } from 'react'

import { useLocation } from 'react-router-dom'

import { trackMetaEvent } from '../lib/tracking'

const RouteTracker = () => {
  const { pathname, search } = useLocation()

  useEffect(() => {
    trackMetaEvent('PageView')
  }, [pathname, search])

  return null
}

export default RouteTracker
