import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  BellRing,
  CalendarClock,
  Check,
  Settings,
  Menu,
  RefreshCw,
  X,
} from 'lucide-react';

import Sidebar from '../components/Sidebar';
import { Spinner } from '../components/LoadingIndicator';
import { useAuth } from '../context/AuthContext';
import { useFinancialProfile } from '../context/FinancialProfileContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import reminderService from '../services/reminderService';
import { APP_NAME, DEFAULT_CURRENCY } from '../utils/constants';
import { formatCount, formatMoney } from '../utils/money';

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'DISMISSED', label: 'Dismissed' },
];
const CATEGORIES = ['', 'CREDIT_CARD', 'LOAN', 'INVOICE', 'BILL', 'SAVINGS_GOAL', 'INVESTMENT'];

const cx = (...parts) => parts.filter(Boolean).join(' ');

function titleCase(value) {
  if (!value) return '';
  return String(value)
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function statusTone(status) {
  switch (status) {
    case 'COMPLETED':
      return 'is-ok';
    case 'DISMISSED':
      return 'is-muted';
    default:
      return 'is-warn';
  }
}

function dueLabel(reminder) {
  if (reminder.overdue) return 'Overdue';
  const days = reminder.daysUntilDue;
  if (days == null) return reminder.dueDate || '';
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  return `Due in ${days} days`;
}

export default function Reminders() {
  const { user, logout } = useAuth();
  const { currency, accountType } = useFinancialProfile();
  const toast = useToast();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [due, setDue] = useState('');
  const [preferences, setPreferences] = useState(null);
  const [savedPreferences, setSavedPreferences] = useState(null);
  const [preferencesLoading, setPreferencesLoading] = useState(true);
  const [preferencesError, setPreferencesError] = useState(null);
  const [savingPreferences, setSavingPreferences] = useState(false);
  const savingPreferencesRef = useRef(false);
  const [summary, setSummary] = useState(null);
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    document.title = `Reminders · ${APP_NAME}`;
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [summaryData, listData] = await Promise.all([
        reminderService.summary(),
        reminderService.list(status || undefined, category || undefined, due || undefined),
      ]);
      setSummary(summaryData);
      setReminders(listData || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load your reminders.'));
      setSummary(null);
      setReminders([]);
    } finally {
      setLoading(false);
    }
  }, [status, category, due]);

  useEffect(() => {
    load();
  }, [load]);

  const loadPreferences = useCallback(async () => {
    setPreferencesLoading(true);
    setPreferencesError(null);
    try {
      const loaded = await reminderService.preferences();
      setPreferences(loaded);
      setSavedPreferences(loaded);
    } catch (err) {
      setPreferences(null);
      setPreferencesError(getErrorMessage(err, 'Could not load reminder preferences.'));
    } finally {
      setPreferencesLoading(false);
    }
  }, []);

  useEffect(() => { loadPreferences(); }, [loadPreferences]);

  async function updatePreference(key, value) {
    if (savingPreferencesRef.current || !preferences || !savedPreferences) return;
    const next = { ...preferences, [key]: value };
    setPreferences(next);
    savingPreferencesRef.current = true;
    setSavingPreferences(true);
    try {
      const saved = await reminderService.savePreferences(next);
      setPreferences(saved);
      setSavedPreferences(saved);
    } catch (err) {
      setPreferences(savedPreferences);
      toast.error(getErrorMessage(err, 'Could not save reminder preferences. Your previous settings were restored.'));
    } finally {
      savingPreferencesRef.current = false;
      setSavingPreferences(false);
    }
  }

  async function handleGenerate() {
    setGenerating(true);
    try {
      const created = await reminderService.generate();
      toast.success(
        created && created.length > 0
          ? `${created.length} reminder${created.length > 1 ? 's' : ''} generated.`
          : 'Your reminders are already up to date.'
      );
      window.dispatchEvent(new Event('reminders:updated'));
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not generate reminders.'));
    } finally {
      setGenerating(false);
    }
  }

  async function runAction(reminder, action, message) {
    setBusyId(reminder.reminderId);
    try {
      if (action === 'complete') await reminderService.complete(reminder.reminderId);
      else if (action === 'dismiss') await reminderService.dismiss(reminder.reminderId);
      else if (action === 'read') await reminderService.markRead(reminder.reminderId);
      else await reminderService.dismiss(reminder.reminderId);
      toast.success(message);
      window.dispatchEvent(new Event('reminders:updated'));
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update the reminder.'));
    } finally {
      setBusyId(null);
    }
  }

  const fallbackCurrency = currency || DEFAULT_CURRENCY;

  return (
    <div
      className={cx(
        'app-shell',
        collapsed && 'sidebar-collapsed',
        mobileOpen && 'sidebar-open'
      )}
    >
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((value) => !value)}
        showConversations={false}
        user={user}
        onLogout={logout}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <main className="home-main">
        <header className="home-topbar">
          <button
            type="button"
            className="icon-btn header-menu-btn"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>

          <div className="home-topbar-right">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleGenerate}
              disabled={generating}
            >
              {generating ? <Spinner size={15} /> : <RefreshCw size={16} />}
              <span className="tx-add-label">Generate</span>
            </button>
          </div>
        </header>

        <div className="home-scroll">
          <div className="home-inner">
            <div className="home-greeting">
              <div>
                <h1>Reminders</h1>
                <p>Upcoming bills, EMIs and follow-ups across your accounts</p>
              </div>
            </div>

            <section className="p5-stats">
              <article className="card p5-stat">
                <div className="card-head">
                  <span className="card-icon">
                    <Bell size={18} />
                  </span>
                  <span className="card-title">Pending</span>
                </div>
                <p className="p5-stat-value">
                  {formatCount(summary?.totalPending ?? 0)}
                </p>
              </article>

              <article className="card p5-stat">
                <div className="card-head">
                  <span className="card-icon">
                    <BellRing size={18} />
                  </span>
                  <span className="card-title">Overdue</span>
                </div>
                <p className="p5-stat-value is-negative">
                  {formatCount(summary?.overdueCount ?? 0)}
                </p>
              </article>

              <article className="card p5-stat">
                <div className="card-head">
                  <span className="card-icon">
                    <CalendarClock size={18} />
                  </span>
                  <span className="card-title">Due within 7 days</span>
                </div>
                <p className="p5-stat-value">
                  {formatCount(summary?.dueSoonCount ?? 0)}
                </p>
              </article>
            </section>

            <div className="p5-tabs" role="tablist" aria-label="Reminder status filter">
              {FILTERS.map((filter) => (
                <button
                  key={filter.value || 'all'}
                  type="button"
                  role="tab"
                  aria-selected={status === filter.value}
                  className={cx('p5-tab', status === filter.value && 'is-active')}
                  onClick={() => setStatus(filter.value)}
                >
                  {filter.label}
                </button>
              ))}
            </div>

            <div className="card p5-section" style={{ padding: 16, marginBottom: 16 }}>
              <div className="card-head"><Settings size={17} /><span className="card-title">Reminder preferences</span>{savingPreferences ? <span className="p5-badge is-info">Saving…</span> : null}</div>
              {preferencesLoading ? <div className="state-block"><Spinner size={16} /> Loading reminder preferences…</div>
                : preferencesError ? <div className="state-block"><p>{preferencesError}</p><button type="button" className="btn btn-ghost btn-sm" onClick={loadPreferences}>Retry</button></div>
                : preferences ? <div className="p5-tabs" aria-label="Reminder preferences">
                {[["creditCards", "Credit cards"], ["loans", "Loans"], ["business", "Business"], ["savingsGoals", "Savings goals"], ["investments", "Investments"]].map(([key, label]) => <label key={key} className="p5-tab">
                  <input type="checkbox" checked={Boolean(preferences[key])} disabled={savingPreferences || (key === 'business' && accountType !== 'BUSINESS')} onChange={(event) => updatePreference(key, event.target.checked)} /> {label}
                </label>)}
                <label className="p5-tab">Lead time
                  <input type="number" min="0" max="90" value={preferences.leadTimeDays} disabled={savingPreferences}
                    onChange={(event) => setPreferences({ ...preferences, leadTimeDays: event.target.value })}
                    onBlur={() => updatePreference('leadTimeDays', Math.max(0, Math.min(90, Number(preferences.leadTimeDays) || 0)))} /> days
                </label>
              </div> : null}
            </div>

            <div className="p5-tabs" aria-label="Reminder category and due date filters">
              <select aria-label="Filter by category" value={category} onChange={(event) => setCategory(event.target.value)}>
                {CATEGORIES.map((value) => <option key={value || 'all'} value={value}>{value ? titleCase(value) : 'All categories'}</option>)}
              </select>
              <select aria-label="Filter by due date" value={due} onChange={(event) => setDue(event.target.value)}>
                <option value="">Any due date</option><option value="active">Active</option>
                <option value="upcoming">Upcoming / due today</option><option value="overdue">Overdue</option>
              </select>
            </div>

            <section className="card p5-section">
              {loading ? (
                <div className="p5-list" style={{ padding: 8 }}>
                  {Array.from({ length: 5 }).map((_, index) => (
                    // eslint-disable-next-line react/no-array-index-key
                    <div key={index} className="skeleton p5-skeleton-row" />
                  ))}
                </div>
              ) : error ? (
                <div className="state-block">
                  <span className="state-icon">
                    <Bell size={22} />
                  </span>
                  <h3>Could not load reminders</h3>
                  <p>{error}</p>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={load}>
                    Retry
                  </button>
                </div>
              ) : reminders.length === 0 ? (
                <div className="state-block">
                  <span className="state-icon">
                    <Bell size={22} />
                  </span>
                  <h3>No reminders{status ? ' in this view' : ' yet'}</h3>
                  <p>
                    Generate reminders to scan enabled modules, including available savings goals.
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handleGenerate}
                    disabled={generating}
                  >
                    {generating ? <Spinner size={15} /> : <RefreshCw size={15} />}
                    Generate reminders
                  </button>
                </div>
              ) : (
                <ul className="p5-list">
                  {reminders.map((reminder) => (
                    <li key={reminder.reminderId} className="p5-list-row">
                      <span className="p5-list-main">
                        <span className="p5-list-title">{reminder.title}</span>
                        <span className="p5-list-sub">
                          <span className={cx('p5-badge', 'is-info')} style={{ marginRight: 6 }}>
                            {titleCase(reminder.category)}
                          </span>
                          {reminder.dueDate ? `${reminder.dueDate} · ` : ''}
                          <span className={reminder.overdue ? 'p5-error' : undefined}>
                            {dueLabel(reminder)}
                          </span>
                          {reminder.description ? ` · ${reminder.description}` : ''}
                        </span>
                      </span>

                      {reminder.amount != null ? (
                        <span className="p5-list-amount">
                          {formatMoney(reminder.amount, reminder.currency || fallbackCurrency)}
                        </span>
                      ) : null}

                      <span className={cx('p5-badge', statusTone(reminder.status))}>
                        {titleCase(reminder.status)}
                      </span>

                      <span className="p5-actions">
                        {reminder.status === 'PENDING' ? (
                          <>
                            {!reminder.read ? <button type="button" className="icon-btn icon-btn-xs"
                              onClick={() => runAction(reminder, 'read', 'Reminder marked as read.')}
                              disabled={busyId === reminder.reminderId} aria-label="Mark read" title="Mark read"><Check size={15} /></button> : null}
                            <button
                              type="button"
                              className="icon-btn icon-btn-xs"
                              onClick={() =>
                                runAction(reminder, 'complete', 'Reminder completed.')
                              }
                              disabled={busyId === reminder.reminderId}
                              aria-label="Mark complete"
                              title="Mark complete"
                            >
                              <Check size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn icon-btn-xs"
                              onClick={() =>
                                runAction(reminder, 'dismiss', 'Reminder dismissed.')
                              }
                              disabled={busyId === reminder.reminderId}
                              aria-label="Dismiss"
                              title="Dismiss"
                            >
                              <X size={15} />
                            </button>
                          </>
                        ) : null}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
