import { useState } from 'react'

import { Check, X } from 'lucide-react'

import { maskEmail } from '../utils/maskEmail'

const GroupSettings = ({
  groupName,
  isAdmin,
  adminOnly,
  members,
  onlineUids,
  currentUid,
  onRename,
  onToggleAdminOnly,
  onToggleBlock,
  onClose,
}) => {
  const [name, setName] = useState(groupName)
  const [saving, setSaving] = useState(false)

  const saveName = async () => {
    const trimmed = name.trim()
    if (!trimmed || trimmed === groupName) return
    setSaving(true)
    try {
      await onRename(trimmed)
    } catch (error) {
      console.error(error)
      alert('Could not rename the group: ' + error.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="settings-overlay" onClick={onClose}>
      <div className="settings-panel" onClick={(e) => e.stopPropagation()}>
        <div className="settings-head">
          <h3>Group settings</h3>
          <button className="icon-btn" onClick={onClose} title="Close">
            <X size={18} />
          </button>
        </div>

        <div className="settings-body">
          <div className="settings-section">
            <label>Group name</label>
            {isAdmin ? (
              <div className="rename-row">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={50}
                  placeholder="Group name"
                />
                <button
                  className="save-btn"
                  onClick={saveName}
                  disabled={saving || !name.trim() || name.trim() === groupName}
                >
                  <Check size={16} /> Save
                </button>
              </div>
            ) : (
              <div className="settings-value">{groupName}</div>
            )}
          </div>

          {isAdmin && (
            <div className="settings-section row-between">
              <div>
                <div className="settings-label">Admin-only mode</div>
                <div className="settings-hint">
                  Only admin can send messages
                </div>
              </div>
              <button
                className={`switch ${adminOnly ? 'on' : ''}`}
                onClick={onToggleAdminOnly}
                aria-label="Toggle admin-only mode"
              >
                <span />
              </button>
            </div>
          )}

          <div className="settings-section">
            <label>Members ({members.length})</label>
            <ul className="members-list">
              {members.map((m) => (
                <li key={m.id}>
                  <span
                    className={`status-dot ${
                      onlineUids.has(m.id) ? 'online' : ''
                    }`}
                  />
                  <div className="member-info">
                    <div className="member-name">
                      {m.displayName || 'Member'}
                      {m.id === currentUid ? ' (you)' : ''}
                      {m.isBlocked ? ' 🚫' : ''}
                    </div>
                    <div className="member-email">{maskEmail(m.email)}</div>
                  </div>
                  {isAdmin && m.id !== currentUid && (
                    <button
                      className={`block-btn ${m.isBlocked ? 'on' : ''}`}
                      onClick={() => onToggleBlock(m)}
                    >
                      {m.isBlocked ? 'Unblock' : 'Block'}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

export default GroupSettings
