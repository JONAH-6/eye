import { useRef, useState } from 'react'

import {
  arrayRemove,
  arrayUnion,
  deleteDoc,
  doc,
  updateDoc,
} from 'firebase/firestore'
import { Trash2 } from 'lucide-react'

import { useAuth } from '../context/authcontext'
import { db } from '../firebase'

const EMOJIS = ['👍', '❤️', '😂', '🔥', '😍', '👏', '🙏', '😮', '😢', '🎉']

const MessageBubble = ({ message, mine, isAdmin }) => {
  const { user } = useAuth()
  const [showPicker, setShowPicker] = useState(false)
  const touchTimer = useRef(null)
  const mediaType = message.type || message.mediaType

  const react = async (emoji) => {
    const ref = doc(db, 'messages', message.id)
    const current = message.reactions?.[emoji] || []
    if (current.includes(user.uid)) {
      await updateDoc(ref, { [`reactions.${emoji}`]: arrayRemove(user.uid) })
    } else {
      await updateDoc(ref, { [`reactions.${emoji}`]: arrayUnion(user.uid) })
    }
    setShowPicker(false)
  }

  const remove = async () => {
    if (!isAdmin) return
    await deleteDoc(doc(db, 'messages', message.id))
    setShowPicker(false)
  }

  return (
    <div className={`bubble-row ${mine ? 'mine' : 'theirs'}`}>
      <div
        className="bubble"
        onContextMenu={(e) => {
          e.preventDefault()
          setShowPicker(true)
        }}
        onTouchStart={() => {
          touchTimer.current = setTimeout(() => setShowPicker(true), 500)
        }}
        onTouchEnd={() => clearTimeout(touchTimer.current)}
        onDoubleClick={() => setShowPicker(true)}
      >
        {!mine && (
          <div className="bubble-name">
            {message.name} {message.isBot ? '🤖' : ''}
          </div>
        )}

        {mediaType === 'image' && message.mediaUrl && (
          <img
            className="bubble-media"
            src={message.mediaUrl}
            alt={message.fileName || 'image'}
          />
        )}

        {mediaType === 'video' && message.mediaUrl && (
          <video
            className="bubble-media"
            src={message.mediaUrl}
            controls
            preload="metadata"
          />
        )}

        {mediaType === 'audio' && message.mediaUrl && (
          <audio className="bubble-audio" src={message.mediaUrl} controls />
        )}

        {message.text && <div className="bubble-text">{message.text}</div>}

        <div className="bubble-reactions">
          {Object.entries(message.reactions || {}).map(([emoji, users]) => (
            <span key={emoji} className="reaction-chip">
              {emoji} {users.length}
            </span>
          ))}
        </div>
      </div>

      {showPicker && (
        <div className="emoji-picker">
          {EMOJIS.map((e) => (
            <button key={e} onClick={() => react(e)}>
              {e}
            </button>
          ))}
          {isAdmin && (
            <button
              className="delete-react"
              onClick={remove}
              title="Delete message"
            >
              <Trash2 size={18} />
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export default MessageBubble
