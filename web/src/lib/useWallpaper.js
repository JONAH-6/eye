import { useEffect, useState } from 'react'

import { doc, onSnapshot } from 'firebase/firestore'

import { db } from '../firebase'

const useWallpaper = () => {
  const [wallpaper, setWallpaper] = useState('')

  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'site'),
      (snap) => {
        const url = snap.exists() ? snap.data().wallpaper : ''
        setWallpaper(typeof url === 'string' ? url.trim() : '')
      },
      (error) => {
        console.error('Failed to load wallpaper:', error)
      }
    )
    return () => unsub()
  }, [])

  return wallpaper
}

export default useWallpaper
