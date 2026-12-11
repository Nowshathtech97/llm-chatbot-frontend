import { Menu, Plus } from 'lucide-react';

import { APP_NAME } from '../utils/constants';
import Logo from './Logo';

/**
 * Compact mobile top bar: menu (drawer) · logo + app name · new chat.
 * When a conversation is open its title is shown as a subtitle.
 */
export default function ChatHeader({ title, onNewChat, onOpenSidebar }) {
  const showSubtitle = Boolean(title) && title !== APP_NAME;

  return (
    <header className="app-header">
      <button
        type="button"
        className="icon-btn header-menu-btn"
        onClick={onOpenSidebar}
        aria-label="Open menu"
      >
        <Menu size={20} />
      </button>

      <div className="header-brand">
        <Logo size={28} />
        <span className="header-brand-text">
          <span className="header-app-name">{APP_NAME}</span>
          {showSubtitle ? <span className="header-subtitle">{title}</span> : null}
        </span>
      </div>

      <div className="header-actions">
        <button
          type="button"
          className="icon-btn"
          onClick={onNewChat}
          aria-label="Start a new chat"
          title="New chat"
        >
          <Plus size={20} />
        </button>
      </div>
    </header>
  );
}
