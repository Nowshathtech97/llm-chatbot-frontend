import { Link } from 'react-router-dom';
import { LogOut } from 'lucide-react';

export function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Drawer footer: user profile, settings and log out. Closes the mobile drawer
 * (`onNavigate`) after a navigation item is chosen.
 */
export default function UserMenu({ user, onLogout, onNavigate }) {
  const displayName = user?.fullName || 'Account';

  return (
    <div className="sidebar-footer">
      <Link to="/settings" className="profile-card" onClick={onNavigate}>
        <span className="avatar" aria-hidden="true">
          {getInitials(user?.fullName)}
        </span>
        <span className="profile-meta">
          <span className="user-name">{displayName}</span>
          {user?.email ? <span className="user-email">{user.email}</span> : null}
        </span>
      </Link>

      <button type="button" className="sidebar-action danger" onClick={onLogout}>
        <LogOut size={18} />
        <span>Log out</span>
      </button>
    </div>
  );
}
