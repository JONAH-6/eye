import { useRef, useState } from 'react'

import { Bot, Loader2, Mic, Paperclip, Send, Square } from 'lucide-react'

import { useAuth } from '../context/authcontext'
import { uploadToCloudinary } from '../utils/uploadMedia'

const MessageInput = ({ onSend, disabled, notice, isAdmin }) => {
  const { user } = useAuth()
  const [text, setText] = useState('')
  const [asBot, setAsBot] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [recording, setRecording] = useState(false)

  const fileInputRef = useRef(null)
  const recorderRef = useRef(null)
  const chunksRef = useRef([])
  const streamRef = useRef(null)

  const submit = async (e) => {
    e.preventDefault()
    if (!text.trim() || uploading) return
    const current = text
    setText('')
    try {
      await onSend({ text: current, type: 'text', isBot: asBot })
    } catch {
      setText(current) // put it back so the user doesn't lose it
    }
  }

  const pickFile = () => fileInputRef.current?.click()

  const handleFile = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const type = file.type.startsWith('image/')
      ? 'image'
      : file.type.startsWith('video/')
        ? 'video'
        : null

    if (!type) {
      alert('Please choose an image or video.')
      return
    }

    setUploading(true)
    setProgress(0)
    try {
      const media = await uploadToCloudinary(file, setProgress)
      await onSend({
        type,
        mediaUrl: media.url,
        fileName: file.name,
        isBot: asBot,
      })
    } catch (error) {
      console.error(error)
      alert(error.message)
    } finally {
      setUploading(false)
      setProgress(0)
    }
  }

  const toggleRecording = async () => {
    if (recording) {
      recorderRef.current?.stop()
      return
    }

    if (typeof window === 'undefined' || !window.MediaRecorder) {
      alert('Voice notes are not supported in this browser.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      const recorder = new MediaRecorder(stream)
      chunksRef.current = []

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data)
      }

      recorder.onstop = async () => {
        setRecording(false)
        streamRef.current?.getTracks().forEach((t) => t.stop())

        const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
        if (blob.size === 0) return

        setUploading(true)
        setProgress(0)
        try {
          const media = await uploadToCloudinary(blob, setProgress)
          await onSend({
            type: 'audio',
            mediaUrl: media.url,
            fileName: 'Voice note',
            isBot: asBot,
          })
        } catch (error) {
          console.error(error)
          alert(error.message)
        } finally {
          setUploading(false)
          setProgress(0)
        }
      }

      recorder.start()
      recorderRef.current = recorder
      setRecording(true)
    } catch (error) {
      console.error(error)
      alert('Microphone access denied.')
    }
  }

  if (disabled && notice) {
    return <div className="input-notice">🚫 {notice}</div>
  }

  return (
    <form className="message-input" onSubmit={submit}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*"
        hidden
        onChange={handleFile}
      />

      <button
        type="button"
        className="tool-btn"
        onClick={pickFile}
        disabled={uploading}
        title="Send photo or video"
      >
        {uploading ? (
          <Loader2 size={20} className="spin" />
        ) : (
          <Paperclip size={20} />
        )}
      </button>

      <button
        type="button"
        className={`tool-btn ${recording ? 'recording' : ''}`}
        onClick={toggleRecording}
        disabled={uploading}
        title={recording ? 'Stop recording' : 'Record voice note'}
      >
        {recording ? <Square size={18} /> : <Mic size={20} />}
      </button>

      {isAdmin && (
        <button
          type="button"
          className={`tool-btn ${asBot ? 'on' : ''}`}
          onClick={() => setAsBot((v) => !v)}
          title="Post as bot"
        >
          <Bot size={20} />
        </button>
      )}

      <input
        className="text-input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={asBot ? 'Post as bot…' : 'Type a message'}
        disabled={uploading}
      />

      <button type="submit" className="send-btn" disabled={uploading}>
        <Send size={18} />
      </button>

      {uploading && (
        <div className="upload-bar" style={{ width: `${progress}%` }} />
      )}
    </form>
  )
}

export default MessageInput
