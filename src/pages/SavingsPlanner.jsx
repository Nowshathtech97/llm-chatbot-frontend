import { useCallback, useEffect, useState } from 'react';
import { Menu, Plus, PiggyBank, Target, Trash2 } from 'lucide-react';

import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';
import { useFinancialProfile } from '../context/FinancialProfileContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import savingsGoalService from '../services/savingsGoalService';
import { APP_NAME, CURRENCIES, DEFAULT_CURRENCY } from '../utils/constants';
import { formatMoney } from '../utils/money';
import '../styles/savings.css';

const today = () => new Date().toISOString().slice(0, 10);

export default function SavingsPlanner() {
  const { user, logout } = useAuth();
  const { currency: profileCurrency } = useFinancialProfile();
  const toast = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [currency, setCurrency] = useState(profileCurrency || DEFAULT_CURRENCY);
  const [goals, setGoals] = useState([]);
  const [historyDays, setHistoryDays] = useState(0);
  const [historyReliable, setHistoryReliable] = useState(false);
  const [historyTransactionCount, setHistoryTransactionCount] = useState(0);
  const [historyDistinctDates, setHistoryDistinctDates] = useState(0);
  const [monthlySavingsCapacity, setMonthlySavingsCapacity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState('');
  const [form, setForm] = useState({ name: '', targetAmount: '', savedAmount: '0', targetDate: '' });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const planner = await savingsGoalService.list(currency);
      setGoals(planner.goals || []);
      setHistoryDays(planner.historyDays || 0);
      setHistoryReliable(Boolean(planner.historyReliable));
      setHistoryTransactionCount(planner.transactionCount || 0);
      setHistoryDistinctDates(planner.distinctTransactionDates || 0);
      setMonthlySavingsCapacity(planner.monthlySavingsCapacity ?? null);
    }
    catch (err) { setGoals([]); setHistoryDays(0); setHistoryReliable(false); setHistoryTransactionCount(0); setHistoryDistinctDates(0); setMonthlySavingsCapacity(null); setError(getErrorMessage(err, 'Could not load savings goals.')); }
    finally { setLoading(false); }
  }, [currency]);

  useEffect(() => { document.title = `Savings Planner · ${APP_NAME}`; }, []);
  useEffect(() => { load(); }, [load]);

  function startEdit(goal) {
    setEditing(goal.goalId);
    setForm({ name: goal.name, targetAmount: goal.targetAmount, savedAmount: goal.savedAmount, targetDate: goal.targetDate });
    setCurrency(goal.currency);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const payload = { ...form, targetAmount: Number(form.targetAmount), savedAmount: Number(form.savedAmount), currency };
      if (editing) await savingsGoalService.update(editing, payload);
      else await savingsGoalService.create(payload);
      toast.success(editing ? 'Savings goal updated.' : 'Savings goal created.');
      setEditing(''); setForm({ name: '', targetAmount: '', savedAmount: '0', targetDate: '' });
      await load();
    } catch (err) { toast.error(getErrorMessage(err, 'Could not save this goal.')); }
    finally { setBusy(false); }
  }

  async function remove(id) {
    const goal = goals.find((item) => item.goalId === id);
    if (!window.confirm(`Delete the savings goal "${goal?.name || 'this goal'}"? Its recorded progress will be removed.`)) return;
    try { await savingsGoalService.remove(id); toast.success('Savings goal deleted.'); await load(); }
    catch (err) { toast.error(getErrorMessage(err, 'Could not delete this goal.')); }
  }

  const totalRemaining = goals.reduce((sum, goal) => sum + Number(goal.remainingAmount), 0);

  return (
    <div className={`app-shell ${mobileOpen ? 'mobile-nav-open' : ''} ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar collapsed={collapsed} onToggleCollapse={() => setCollapsed((v) => !v)} showConversations={false}
        user={user} onLogout={logout} onCloseMobile={() => setMobileOpen(false)} />
      <main className="main-content savings-page">
        <header className="page-topbar"><button className="icon-btn mobile-menu-btn" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={19} /></button>
          <div><span className="page-eyebrow">Plan with purpose</span><h1>Savings Planner</h1></div>
          <label className="savings-currency">Currency<select value={currency} onChange={(e) => { setEditing(''); setCurrency(e.target.value); }}>
            {CURRENCIES.map((item) => <option key={item.code} value={item.code}>{item.code} · {item.label}</option>)}
          </select></label>
        </header>
        <section className="savings-intro card"><div className="savings-intro-icon"><PiggyBank size={24} /></div><div>
          <h2>Turn a target into a plan</h2><p>Progress is based on the amount you record as saved. Monthly capacity is an estimate from your recent income and expenses, not a bank balance.</p>
        </div></section>
        {!loading && !error && <section className={`card savings-history-note ${historyReliable ? 'is-complete' : 'is-incomplete'}`} role="status">
          <strong>{historyReliable ? 'Transaction history supports an estimate' : historyTransactionCount > 0 ? 'More transaction history is needed' : 'No recent transaction history recorded'}</strong>
          <p>{historyReliable
            ? `The monthly capacity estimate uses the previous 90 days: ${historyTransactionCount} transactions across ${historyDistinctDates} dates in ${currency}.`
            : historyTransactionCount > 0
              ? `The last 90 days contain ${historyTransactionCount} transactions across ${historyDistinctDates} dates (recorded span: ${historyDays} days). This is too sparse to estimate monthly savings capacity or a completion date. Add transactions across the period. No estimate is shown.`
              : `No ${currency} transactions are recorded in the last 90 days. Savings capacity and completion dates are unavailable; missing income or expenses are not assumed.`}</p>
          <span>Estimated monthly capacity: {monthlySavingsCapacity == null ? 'Unavailable' : formatMoney(monthlySavingsCapacity, currency)} · This is estimated cash flow, not a bank balance.</span>
        </section>}
        <section className="savings-summary"><div className="card savings-stat"><span>Goals in {currency}</span><strong>{goals.length}</strong></div><div className="card savings-stat"><span>Remaining across goals</span><strong>{formatMoney(totalRemaining, currency)}</strong></div></section>
        <section className="card savings-form-card"><div className="savings-section-title"><div><span className="page-eyebrow">Your next milestone</span><h2>{editing ? 'Edit goal' : 'Create a savings goal'}</h2></div><Target size={20} /></div>
          <form className="savings-form" onSubmit={submit}>
            <label>Goal name<input required maxLength="120" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Emergency fund" /></label>
            <label>Target amount<input required type="number" min="0.01" step="0.01" value={form.targetAmount} onChange={(e) => setForm({ ...form, targetAmount: e.target.value })} /></label>
            <label>Already saved<input required type="number" min="0" step="0.01" value={form.savedAmount} onChange={(e) => setForm({ ...form, savedAmount: e.target.value })} /></label>
            <label>Target date<input required type="date" min={today()} value={form.targetDate} onChange={(e) => setForm({ ...form, targetDate: e.target.value })} /></label>
            <div className="savings-form-actions"><button className="btn btn-primary" disabled={busy}>{editing ? 'Save changes' : <><Plus size={16} /> Add goal</>}</button>{editing && <button type="button" className="btn btn-ghost" onClick={() => { setEditing(''); setForm({ name: '', targetAmount: '', savedAmount: '0', targetDate: '' }); }}>Cancel</button>}</div>
          </form>
        </section>
        <section className="savings-goals-section"><div className="savings-section-title"><div><span className="page-eyebrow">Steady progress</span><h2>Your goals</h2></div></div>
          {loading ? <div className="card savings-empty">Loading your savings goals…</div> : error ? <div className="card savings-empty is-error">{error}<button className="btn btn-ghost" onClick={load}>Try again</button></div> : goals.length === 0 ? <div className="card savings-empty">No goals in {currency} yet. Add one above to get started.</div> :
            <div className="savings-goal-grid">{goals.map((goal) => <article className="card savings-goal" key={goal.goalId}>
              <div className="savings-goal-head"><div><h3>{goal.name}</h3><span className={`savings-status status-${goal.status.toLowerCase()}`}>{goal.status === 'INSUFFICIENT_HISTORY' ? 'INSUFFICIENT HISTORY' : goal.status.replace('_', ' ')}</span></div><button className="icon-btn" aria-label={`Delete ${goal.name}`} onClick={() => remove(goal.goalId)}><Trash2 size={17} /></button></div>
              <div className="savings-amounts"><strong>{formatMoney(goal.savedAmount, goal.currency)}</strong><span>of {formatMoney(goal.targetAmount, goal.currency)}</span></div>
              <div className="savings-progress" role="progressbar" aria-valuenow={Number(goal.progressPercent)} aria-valuemin="0" aria-valuemax="100"><span style={{ width: `${Math.min(100, Number(goal.progressPercent))}%` }} /></div>
              <div className="savings-goal-meta"><span>{formatMoney(goal.remainingAmount, goal.currency)} remaining</span><button className="btn btn-ghost btn-sm" onClick={() => startEdit(goal)}>Edit</button></div>
              <div className="savings-goal-details"><div><span>Monthly target</span><strong>{formatMoney(goal.monthlyTarget, goal.currency)}</strong></div><div><span>Estimated finish</span><strong>{goal.estimatedCompletionDate || 'Not available'}</strong></div><div><span>Target date</span><strong>{goal.targetDate}</strong></div></div>
            </article>)}</div>}
        </section>
      </main>
    </div>
  );
}
