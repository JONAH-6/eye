import { useEffect, useState } from 'react'

import { doc, serverTimestamp, setDoc } from 'firebase/firestore'

import { PLATFORM_NAME } from '../../config'
import { useAuth } from '../../context/authcontext'
import { db } from '../../firebase'
import useWallpaper from '../../lib/useWallpaper'

const AdminSettings = () => {
  const { user } = useAuth()
  const liveWallpaper = useWallpaper()
  const [input, setInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [note, setNote] = useState('')

  useEffect(() => {
    setInput(liveWallpaper)
  }, [liveWallpaper])

  const flash = (message) => {
    setNote(message)
    window.setTimeout(() => setNote(''), 4000)
  }

  const saveWallpaper = async (value) => {
    if (saving) return
    setSaving(true)
    try {
      const next = (value || '').trim()
      await setDoc(
        doc(db, 'settings', 'site'),
        {
          wallpaper: next,
          updatedAt: serverTimestamp(),
          updatedBy: user?.email || '',
        },
        { merge: true }
      )
      flash(next ? 'Wallpaper updated.' : 'Wallpaper removed.')
    } catch (error) {
      if (error?.code === 'permission-denied') {
        flash(
          'Permission denied — publish the latest firestore.rules in Firebase Console, then try again.'
        )
      } else {
        flash('Could not save wallpaper: ' + error.message)
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="adm-page-head">
        <div>
          <h1>Settings</h1>
          <p>Control the look of the store and see account details.</p>
        </div>
      </div>

      {note && <div className="adm-note">{note}</div>}

      <div className="adm-settings-grid">
        <section className="adm-card">
          <div className="adm-card-head">
            <h2>App wallpaper</h2>
          </div>

          <p className="field-hint">
            Paste a direct image link. It shows behind the frosted-glass cards
            on the shop, course and login screens.
          </p>

          <form
            className="course-form"
            onSubmit={(event) => {
              event.preventDefault()
              saveWallpaper(input)
            }}
          >
            <label>Wallpaper image URL</label>
            <input
              type="url"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="https://…/wallpaper.jpg"
            />

            {input.trim() && (
              <div
                className="wallpaper-preview"
                style={{ backgroundImage: `url("${input.trim()}")` }}
              />
            )}

            <div className="wallpaper-actions">
              <button type="submit" className="add-btn" disabled={saving}>
                {saving ? 'Saving…' : 'Save wallpaper'}
              </button>
              <button
                type="button"
                className="mini-btn danger"
                onClick={() => saveWallpaper('')}
                disabled={saving || !liveWallpaper}
              >
                Remove
              </button>
            </div>
          </form>
        </section>

        <section className="adm-card">
          <div className="adm-card-head">
            <h2>Workspace</h2>
          </div>

          <ul className="adm-info-list">
            <li>
              <span>Platform</span>
              <strong>{PLATFORM_NAME}</strong>
            </li>
            <li>
              <span>Admin account</span>
              <strong>{user?.email}</strong>
            </li>
            <li>
              <span>Wallpaper source</span>
              <code>settings/site → wallpaper</code>
            </li>
            <li>
              <span>Help requests</span>
              <code>help_requests</code>
            </li>
          </ul>

          <p className="field-hint" style={{ marginTop: 16 }}>
            If saving fails with “permission denied”, open Firebase Console →
            Firestore → Rules and publish the latest <code>firestore.rules</code>{' '}
            file from this project.
          </p>
        </section>
      </div>
    </>
  )
}

export default AdminSettings
