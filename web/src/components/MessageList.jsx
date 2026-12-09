import { useEffect, useRef } from 'react'

import MessageBubble from './MessageBubble'

const MessageList = ({ messages, currentUser, isAdmin }) => {
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  return (
    <div className="message-list">
      {messages.map((m) => (
        <MessageBubble
          key={m.id}
          message={m}
          mine={m.uid === currentUser?.uid}
          isAdmin={isAdmin}
        />
      ))}
      <div ref={bottomRef} />
    </div>
  )
}

export default MessageList
