import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Briefcase,
  CreditCard,
  Home,
  Landmark,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  PiggyBank,
  Plus,
  Receipt,
  Search,
  Settings as SettingsIcon,
  TrendingUp,
  X,
} from 'lucide-react';

import { APP_NAME, ACCOUNT_TYPE_META, ACCOUNT_TYPES } from '../utils/constants';
import { useFinancialProfile } from '../context/FinancialProfileContext';
import ConversationItem from './ConversationItem';
import Logo from './Logo';
import { Spinner } from './LoadingIndicator';
import UserMenu from './UserMenu';
import reminderService from '../services/reminderService';

const CREDIT_PERCENT = 70;
const RING_RADIUS = 18;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

// Shared navigation shown to every account type. Account-specific entries are
// added per account type below as their pages ship.
const COMMON_NAV_ITEMS = [
  { to: '/analytics', label: 'Analytics', icon: BarChart3, end: false },
  { to: '/savings', label: 'Savings Planner', icon: PiggyBank, end: false },
  { to: '/transactions', label: 'Transactions', icon: Receipt, end: false },
  { to: '/credit-cards', label: 'Credit Cards', icon: CreditCard, end: false },
  { to: '/loans', label: 'Loans', icon: Landmark, end: false },
  { to: '/investments', label: 'Investments', icon: TrendingUp, end: false },
  { to: '/reminders', label: 'Reminders', icon: Bell, end: false },
  { to: '/chat', label: 'Chat', icon: MessageSquare, end: false },
  { to: '/settings', label: 'Settings', icon: SettingsIcon, end: false },
];

// Business accounts get an extra section for sales, receivables and payables.
const BUSINESS_NAV_ITEMS = [
  { to: '/business', label: 'Business', icon: Briefcase, end: false },
];

const NAV_BY_TYPE = {
  [ACCOUNT_TYPES.PERSONAL]: [
    { to: '/', label: 'Dashboard', icon: Home, end: true },
    ...COMMON_NAV_ITEMS,
  ],
  [ACCOUNT_TYPES.BUSINESS]: [
    { to: '/', label: 'Business Dashboard', icon: Home, end: true },
    ...BUSINESS_NAV_ITEMS,
    ...COMMON_NAV_ITEMS,
  ],
};

const DEFAULT_NAV_ITEMS = NAV_BY_TYPE[ACCOUNT_TYPES.PERSONAL];

function CreditsCard() {
  const dash = (CREDIT_PERCENT / 100) * RING_CIRCUMFERENCE;

  return (
    <div className="credits-card">
      <div className="credits-ring" aria-hidden="true">
        <svg width="46" height="46" viewBox="0 0 46 46">
          <circle
            cx="23"
            cy="23"
            r={RING_RADIUS}
            fill="none"
            stroke="var(--surface-2)"
            strokeWidth="4"
          />
          <circle
            cx="23"
            cy="23"
            r={RING_RADIUS}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={`${dash} ${RING_CIRCUMFERENCE}`}
          />
        </svg>
        <span className="credits-ring-value">{CREDIT_PERCENT}%</span>
      </div>
      <div className="credits-text">
        <span className="credits-title">2,800 credits left</span>
        <span className="credits-sub">
          We aren&apos;t enforcing AI limits for Full seats yet.
        </span>
      </div>
    </div>
  );
}

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  showConversations = true,
  conversations = [],
  groups = [],
  activeId,
  onSelectConversation,
  onDeleteConversation,
  onNewChat,
  loading,
  loadingMore,
  error,
  onRetry,
  hasMore,
  onLoadMore,
  search = '',
  onSearchChange,
  user,
  onLogout,
  onCloseMobile,
}) {
  const isSearching = search.trim().length > 0;
  const showSkeletons = loading && conversations.length === 0;
  const showError = !loading && error && conversations.length === 0;
  const showEmpty = !loading && !error && conversations.length === 0;

  const { accountType } = useFinancialProfile();
  const [unreadReminders, setUnreadReminders] = useState(0);
  const navItems = NAV_BY_TYPE[accountType] || DEFAULT_NAV_ITEMS;
  const accountMeta = accountType ? ACCOUNT_TYPE_META[accountType] : null;

  useEffect(() => {
    let active = true;
    const refresh = () => reminderService.list().then((rows) => {
      if (active) setUnreadReminders((rows || []).filter((item) => item.status === 'PENDING' && !item.read).length);
    }).catch(() => { if (active) setUnreadReminders(0); });
    refresh();
    window.addEventListener('reminders:updated', refresh);
    return () => { active = false; window.removeEventListener('reminders:updated', refresh); };
  }, []);

  return (
    <>
      <button
        type="button"
        className="sidebar-overlay"
        aria-label="Close menu"
        tabIndex={-1}
        onClick={onCloseMobile}
      />

      <aside className="sidebar" aria-label="Navigation">
        <div className="sidebar-top">
          <span className="sidebar-brand">
            <Logo size={30} />
            <span className="brand-name">{APP_NAME}</span>
          </span>

          <button
            type="button"
            className="icon-btn icon-btn-xs sidebar-close"
            onClick={onCloseMobile}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>

          <button
            type="button"
            className="icon-btn icon-btn-xs sidebar-collapse-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        </div>

        {accountMeta ? (
          <div className="account-chip" title={`${accountMeta.label} account`}>
            <span className="account-chip-dot" aria-hidden="true" />
            <span className="account-chip-label">{accountMeta.label}</span>
          </div>
        ) : null}

        <nav className="sidebar-nav" aria-label="Primary">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onCloseMobile}
              className={({ isActive }) => `nav-item ${isActive ? 'is-active' : ''}`}
            >
              <span className="nav-icon">
                <Icon size={18} />
              </span>
              <span className="nav-label">{label}</span>
              {to === '/reminders' && unreadReminders > 0 ? (
                <span className="p5-badge is-warn" aria-label={`${unreadReminders} unread reminders`}>
                  {unreadReminders > 99 ? '99+' : unreadReminders}
                </span>
              ) : null}
            </NavLink>
          ))}
        </nav>

        {showConversations ? (
          <>
            <div className="sidebar-newchat">
              <button
                type="button"
                className="btn btn-primary new-chat-btn"
                onClick={onNewChat}
              >
                <Plus size={17} />
                <span className="new-chat-label">New chat</span>
              </button>
            </div>

            <div className="sidebar-search">
              <Search size={15} className="search-icon" />
              <input
                type="search"
                value={search}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder="Search conversations"
                aria-label="Search conversations"
              />
            </div>

            <nav className="conversation-scroll" aria-label="Conversation history">
              {showSkeletons ? (
                Array.from({ length: 5 }).map((_, index) => (
                  // eslint-disable-next-line react/no-array-index-key
                  <div key={index} className="skeleton skeleton-conv" />
                ))
              ) : showError ? (
                <div className="state-block" style={{ padding: '30px 16px' }}>
                  <p>{error}</p>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={onRetry}>
                    Retry
                  </button>
                </div>
              ) : showEmpty ? (
                <div className="state-block" style={{ padding: '30px 16px' }}>
                  <p>
                    {isSearching
                      ? 'No conversations match your search.'
                      : 'No conversations yet. Start a new chat to begin.'}
                  </p>
                </div>
              ) : (
                groups.map((group) => (
                  <div className="conversation-group" key={group.key}>
                    <div className="conversation-group-title">{group.label}</div>
                    {group.items.map((conversation) => (
                      <ConversationItem
                        key={conversation.conversationId}
                        conversation={conversation}
                        active={conversation.conversationId === activeId}
                        onSelect={onSelectConversation}
                        onDelete={onDeleteConversation}
                      />
                    ))}
                  </div>
                ))
              )}

              {hasMore ? (
                <div style={{ padding: '4px 0 10px' }}>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm btn-block"
                    onClick={onLoadMore}
                    disabled={loadingMore}
                  >
                    {loadingMore ? <Spinner size={14} /> : null}
                    {loadingMore ? 'Loading…' : 'Load more'}
                  </button>
                </div>
              ) : null}
            </nav>
          </>
        ) : (
          <div style={{ flex: 1 }} />
        )}

        <CreditsCard />

        <UserMenu user={user} onLogout={onLogout} onNavigate={onCloseMobile} />
      </aside>
    </>
  );
}
