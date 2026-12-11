import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, LogOut, Mail, Moon, ShieldCheck, Sun, User } from 'lucide-react';

import { getInitials } from '../components/UserMenu';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { APP_NAME } from '../utils/constants';

/**
 * Mobile settings screen. Only exposes settings the app actually supports:
 * the signed-in profile, the colour theme and log out.
 */
export default function Settings() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    document.title = `Settings · ${APP_NAME}`;
  }, []);

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="settings-page">
      <header className="settings-header">
        <Link to="/" className="icon-btn" aria-label="Back to dashboard">
          <ArrowLeft size={20} />
        </Link>
        <h1>Settings</h1>
      </header>

      <div className="settings-scroll">
        <div className="settings-inner">
          <section>
            <h2 className="settings-section-title">Profile</h2>
            <div className="settings-card">
              <div className="settings-profile">
                <span className="avatar" aria-hidden="true">
                  {getInitials(user?.fullName)}
                </span>
                <div>
                  <div className="user-name">{user?.fullName || 'Account'}</div>
                  {user?.email ? <div className="user-email">{user.email}</div> : null}
                </div>
              </div>
            </div>
          </section>

          <section>
            <h2 className="settings-section-title">Appearance</h2>
            <div className="settings-card">
              <div className="settings-row">
                <span className="settings-row-label">
                  {theme === 'dark' ? <Moon size={18} /> : <Sun size={18} />}
                  Theme
                </span>
                <span className="settings-row-value">{theme === 'dark' ? 'Dark' : 'Light'}</span>
              </div>

              <div className="theme-options" role="radiogroup" aria-label="Colour theme">
                <button
                  type="button"
                  role="radio"
                  aria-checked={theme === 'light'}
                  className={`theme-option ${theme === 'light' ? 'is-selected' : ''}`}
                  onClick={() => setTheme('light')}
                >
                  <span className="theme-swatch light" aria-hidden="true" />
                  <span className="theme-option-label">
                    {theme === 'light' ? <Check size={14} /> : null}
                    Light
                  </span>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={theme === 'dark'}
                  className={`theme-option ${theme === 'dark' ? 'is-selected' : ''}`}
                  onClick={() => setTheme('dark')}
                >
                  <span className="theme-swatch dark" aria-hidden="true" />
                  <span className="theme-option-label">
                    {theme === 'dark' ? <Check size={14} /> : null}
                    Dark
                  </span>
                </button>
              </div>
            </div>
          </section>

          <section>
            <h2 className="settings-section-title">Account</h2>
            <div className="settings-card">
              <div className="settings-row">
                <span className="settings-row-label">
                  <User size={18} />
                  Name
                </span>
                <span className="settings-row-value">{user?.fullName || '—'}</span>
              </div>
              <div className="settings-row">
                <span className="settings-row-label">
                  <Mail size={18} />
                  Email
                </span>
                <span className="settings-row-value">{user?.email || '—'}</span>
              </div>
              <div className="settings-row">
                <span className="settings-row-label">
                  <ShieldCheck size={18} />
                  Session
                </span>
                <span className="settings-row-value">Secured with JWT</span>
              </div>
            </div>
          </section>

          <button type="button" className="btn btn-danger btn-block" onClick={handleLogout}>
            <LogOut size={17} />
            Log out
          </button>
        </div>
      </div>
    </div>
  );
}
