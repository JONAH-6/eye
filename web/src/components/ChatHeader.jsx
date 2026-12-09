import { Bell, Eye, Lock, LogOut, Pencil, Unlock } from 'lucide-react'

const ChatHeader = ({
  groupName,
  onlineCount,
  memberCount,
  isAdmin,
  adminOnly,
  toggleAdminOnly,
  onOpenSettings,
  onEnableNotifications,
  notificationsEnabled,
  onLogout,
}) => {
  return (
    <div className="chat-header">
      <button className="header-left" onClick={onOpenSettings}>
        <div className="avatar">G</div>
        <div className="header-info">
          <div className="header-title">
            {groupName}
            {isAdmin && <Pencil size={13} />}
          </div>
          <div className="header-sub">
            <Eye size={13} />
            {onlineCount} online · {memberCount} members
          </div>
        </div>
      </button>

      <div className="header-actions">
        {!notificationsEnabled && (
          <button
            className="icon-btn"
            onClick={onEnableNotifications}
            title="Enable notifications"
          >
            <Bell size={18} />
          </button>
        )}
        {isAdmin && (
          <button
            className={`icon-btn ${adminOnly ? 'on' : ''}`}
            onClick={toggleAdminOnly}
            title={adminOnly ? 'Admin-only ON' : 'Admin-only OFF'}
          >
            {adminOnly ? <Lock size={18} /> : <Unlock size={18} />}
          </button>
        )}
        <button className="icon-btn" onClick={onLogout} title="Sign out">
          <LogOut size={18} />
        </button>
      </div>
    </div>
  )
}

export default ChatHeader
