import { useCallback, useEffect, useState } from 'react';
import {
  LineChart as LineIcon,
  Menu,
  Pencil,
  PieChart as PieIcon,
  Plus,
  TrendingDown,
  TrendingUp,
  Trash2,
  Wallet,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

import Sidebar from '../components/Sidebar';
import Modal from '../components/Modal';
import { Spinner } from '../components/LoadingIndicator';
import { useAuth } from '../context/AuthContext';
import { useFinancialProfile } from '../context/FinancialProfileContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import investmentService from '../services/investmentService';
import { APP_NAME, CURRENCIES, DEFAULT_CURRENCY } from '../utils/constants';
import { formatCount, formatMoney, todayIsoDate } from '../utils/money';

const ASSET_TYPES = [
  'IN_STOCK',
  'US_STOCK',
  'MUTUAL_FUND',
  'ETF',
  'FIXED_DEPOSIT',
  'GOLD',
  'OTHER',
];
const MOVEMENT_TYPES = [
  'BUY',
  'SELL',
  'DIVIDEND',
  'INTEREST',
  'FEE',
  'CONTRIBUTION',
  'WITHDRAWAL',
];

const PALETTE = [
  '#7c6cf5',
  '#3ddc84',
  '#f87171',
  '#38bdf8',
  '#fbbf24',
  '#f472b6',
  '#34d399',
  '#a78bfa',
];

const cx = (...parts) => parts.filter(Boolean).join(' ');

function titleCase(value) {
  if (!value) return '';
  return String(value)
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function buildInvestmentForm(investment, defaultCurrency) {
  if (investment) {
    return {
      name: investment.name || '',
      assetType: investment.assetType || 'IN_STOCK',
      platform: investment.platform || '',
      symbol: investment.symbol || '',
      currency: investment.currency || defaultCurrency,
      notes: investment.notes || '',
    };
  }
  return {
    name: '',
    assetType: 'IN_STOCK',
    platform: '',
    symbol: '',
    currency: defaultCurrency || DEFAULT_CURRENCY,
    notes: '',
  };
}

function InvestmentForm({ open, investment, defaultCurrency, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(() =>
    buildInvestmentForm(investment, defaultCurrency)
  );
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(buildInvestmentForm(investment, defaultCurrency));
      setErrors({});
      setSubmitting(false);
    }
  }, [open, investment, defaultCurrency]);

  function setField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.name.trim()) {
      setErrors({ name: 'Holding name is required.' });
      return;
    }
    const payload = {
      name: form.name.trim(),
      assetType: form.assetType,
      platform: form.platform.trim() || null,
      symbol: form.symbol.trim() || null,
      currency: form.currency,
      notes: form.notes.trim() || null,
    };
    setSubmitting(true);
    try {
      if (investment) {
        await investmentService.update(investment.investmentId, payload);
        toast.success('Holding updated.');
      } else {
        await investmentService.create(payload);
        toast.success('Holding added.');
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not save the holding.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      title={investment ? 'Edit holding' : 'Add investment'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="tx-form-grid">
          <div className={cx('field', errors.name && 'has-error')}>
            <label htmlFor="iv-name">Name</label>
            <input
              id="iv-name"
              value={form.name}
              onChange={(event) => setField('name', event.target.value)}
              placeholder="e.g. Reliance Industries"
            />
            {errors.name ? <span className="field-error">{errors.name}</span> : null}
          </div>

          <div className="field">
            <label htmlFor="iv-asset">Asset type</label>
            <select
              id="iv-asset"
              value={form.assetType}
              onChange={(event) => setField('assetType', event.target.value)}
            >
              {ASSET_TYPES.map((option) => (
                <option key={option} value={option}>
                  {titleCase(option)}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="iv-platform">Platform</label>
            <input
              id="iv-platform"
              value={form.platform}
              onChange={(event) => setField('platform', event.target.value)}
              placeholder="e.g. Groww"
            />
          </div>

          <div className="field">
            <label htmlFor="iv-symbol">Symbol</label>
            <input
              id="iv-symbol"
              value={form.symbol}
              onChange={(event) => setField('symbol', event.target.value)}
              placeholder="e.g. RELIANCE"
            />
          </div>

          <div className="field">
            <label htmlFor="iv-currency">Currency</label>
            <select
              id="iv-currency"
              value={form.currency}
              onChange={(event) => setField('currency', event.target.value)}
            >
              {CURRENCIES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.code} — {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field tx-field-wide">
            <label htmlFor="iv-notes">Notes</label>
            <input
              id="iv-notes"
              value={form.notes}
              onChange={(event) => setField('notes', event.target.value)}
              placeholder="Optional"
            />
          </div>
        </div>

        <div className="modal-foot" style={{ marginTop: 16 }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? <Spinner size={16} /> : null}
            {investment ? 'Save changes' : 'Add investment'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function InvestmentDetail({ investment, onClose, onChanged }) {
  const toast = useToast();
  const currency = investment.currency || DEFAULT_CURRENCY;

  const [transactions, setTransactions] = useState([]);
  const [valuations, setValuations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [moveForm, setMoveForm] = useState({
    transactionType: 'BUY',
    quantity: '',
    price: '',
    amount: '',
    fees: '',
    transactionDate: todayIsoDate(),
    notes: '',
  });
  const [valForm, setValForm] = useState({
    price: '',
    value: '',
    valuationDate: todayIsoDate(),
    notes: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [txs, vals] = await Promise.all([
        investmentService.listTransactions(investment.investmentId),
        investmentService.listValuations(investment.investmentId),
      ]);
      setTransactions(txs || []);
      setValuations(vals || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not load the holding history.'));
    } finally {
      setLoading(false);
    }
  }, [investment.investmentId, toast]);

  useEffect(() => {
    load();
  }, [load]);

  function num(value) {
    return value === '' ? null : Number(value);
  }

  async function addMovement(event) {
    event.preventDefault();
    if (num(moveForm.quantity) == null && num(moveForm.amount) == null) {
      toast.error('Provide a quantity and/or an amount.');
      return;
    }
    setBusy(true);
    try {
      await investmentService.addTransaction(investment.investmentId, {
        transactionType: moveForm.transactionType,
        quantity: num(moveForm.quantity),
        price: num(moveForm.price),
        amount: num(moveForm.amount),
        fees: num(moveForm.fees),
        currency,
        transactionDate: moveForm.transactionDate,
        notes: moveForm.notes.trim() || null,
      });
      toast.success('Movement recorded.');
      setMoveForm((prev) => ({
        ...prev,
        quantity: '',
        price: '',
        amount: '',
        fees: '',
        notes: '',
      }));
      await load();
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not record the movement.'));
    } finally {
      setBusy(false);
    }
  }

  async function deleteMovement(transactionId) {
    setBusy(true);
    try {
      await investmentService.removeTransaction(investment.investmentId, transactionId);
      toast.success('Movement deleted.');
      await load();
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete the movement.'));
    } finally {
      setBusy(false);
    }
  }

  async function addValuation(event) {
    event.preventDefault();
    if (num(valForm.price) == null && num(valForm.value) == null) {
      toast.error('Provide a unit price and/or a total value.');
      return;
    }
    setBusy(true);
    try {
      await investmentService.addValuation(investment.investmentId, {
        price: num(valForm.price),
        value: num(valForm.value),
        valuationDate: valForm.valuationDate,
        notes: valForm.notes.trim() || null,
      });
      toast.success('Valuation recorded.');
      setValForm((prev) => ({ ...prev, price: '', value: '', notes: '' }));
      await load();
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not record the valuation.'));
    } finally {
      setBusy(false);
    }
  }

  async function deleteValuation(valuationId) {
    setBusy(true);
    try {
      await investmentService.removeValuation(investment.investmentId, valuationId);
      toast.success('Valuation deleted.');
      await load();
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete the valuation.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={Boolean(investment)} title={investment.name} onClose={onClose}>
      {loading ? (
        <div className="p5-list">
          {Array.from({ length: 4 }).map((_, index) => (
            // eslint-disable-next-line react/no-array-index-key
            <div key={index} className="skeleton p5-skeleton-row" />
          ))}
        </div>
      ) : (
        <>
          <div className="p5-panel">
            <div className="p5-panel-head">
              <h3>Record a movement</h3>
            </div>
            <form className="p5-inline-form" onSubmit={addMovement}>
              <div className="field">
                <label htmlFor="ivm-type">Type</label>
                <select
                  id="ivm-type"
                  value={moveForm.transactionType}
                  onChange={(event) =>
                    setMoveForm((prev) => ({ ...prev, transactionType: event.target.value }))
                  }
                >
                  {MOVEMENT_TYPES.map((option) => (
                    <option key={option} value={option}>
                      {titleCase(option)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="ivm-qty">Quantity</label>
                <input
                  id="ivm-qty"
                  type="number"
                  step="any"
                  value={moveForm.quantity}
                  onChange={(event) =>
                    setMoveForm((prev) => ({ ...prev, quantity: event.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="ivm-price">Price</label>
                <input
                  id="ivm-price"
                  type="number"
                  step="0.01"
                  value={moveForm.price}
                  onChange={(event) =>
                    setMoveForm((prev) => ({ ...prev, price: event.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="ivm-amount">Amount</label>
                <input
                  id="ivm-amount"
                  type="number"
                  step="0.01"
                  value={moveForm.amount}
                  onChange={(event) =>
                    setMoveForm((prev) => ({ ...prev, amount: event.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="ivm-date">Date</label>
                <input
                  id="ivm-date"
                  type="date"
                  value={moveForm.transactionDate}
                  onChange={(event) =>
                    setMoveForm((prev) => ({ ...prev, transactionDate: event.target.value }))
                  }
                />
              </div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                <Plus size={15} />
                Add
              </button>
            </form>
          </div>

          <div className="p5-panel">
            <div className="p5-panel-head">
              <h3>Movements</h3>
            </div>
            {transactions.length === 0 ? (
              <p className="p5-muted">No movements recorded yet.</p>
            ) : (
              <ul className="p5-list">
                {transactions.map((tx) => (
                  <li key={tx.investmentTransactionId} className="p5-list-row">
                    <span className="p5-list-main">
                      <span className="p5-list-title">
                        {titleCase(tx.transactionType)}
                        {tx.quantity != null ? ` · ${tx.quantity} units` : ''}
                      </span>
                      <span className="p5-list-sub">{tx.transactionDate}</span>
                    </span>
                    <span className="p5-list-amount">
                      {formatMoney(tx.amount, tx.currency || currency)}
                    </span>
                    <button
                      type="button"
                      className="icon-btn icon-btn-xs tx-delete-btn"
                      onClick={() => deleteMovement(tx.investmentTransactionId)}
                      disabled={busy}
                      aria-label="Delete movement"
                    >
                      <Trash2 size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="p5-panel">
            <div className="p5-panel-head">
              <h3>Valuations</h3>
            </div>
            {valuations.length === 0 ? (
              <p className="p5-muted">No valuations recorded yet.</p>
            ) : (
              <ul className="p5-list">
                {valuations.map((valuation) => (
                  <li key={valuation.valuationId} className="p5-list-row">
                    <span className="p5-list-main">
                      <span className="p5-list-title">
                        {valuation.price != null
                          ? `${formatMoney(valuation.price, currency)} / unit`
                          : 'Valuation'}
                      </span>
                      <span className="p5-list-sub">
                        {valuation.valuationDate}
                        {valuation.source ? ` · ${valuation.source}` : ''}
                      </span>
                    </span>
                    <span className="p5-list-amount">
                      {formatMoney(valuation.value, currency)}
                    </span>
                    <button
                      type="button"
                      className="icon-btn icon-btn-xs tx-delete-btn"
                      onClick={() => deleteValuation(valuation.valuationId)}
                      disabled={busy}
                      aria-label="Delete valuation"
                    >
                      <Trash2 size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <form className="p5-inline-form" style={{ marginTop: 12 }} onSubmit={addValuation}>
              <div className="field">
                <label htmlFor="ivv-price">Unit price</label>
                <input
                  id="ivv-price"
                  type="number"
                  step="0.01"
                  value={valForm.price}
                  onChange={(event) =>
                    setValForm((prev) => ({ ...prev, price: event.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="ivv-value">Total value</label>
                <input
                  id="ivv-value"
                  type="number"
                  step="0.01"
                  value={valForm.value}
                  onChange={(event) =>
                    setValForm((prev) => ({ ...prev, value: event.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="ivv-date">Date</label>
                <input
                  id="ivv-date"
                  type="date"
                  value={valForm.valuationDate}
                  onChange={(event) =>
                    setValForm((prev) => ({ ...prev, valuationDate: event.target.value }))
                  }
                />
              </div>
              <button type="submit" className="btn btn-ghost btn-sm" disabled={busy}>
                Add valuation
              </button>
            </form>
          </div>
        </>
      )}
    </Modal>
  );
}

export default function Investments() {
  const { user, logout } = useAuth();
  const { currency } = useFinancialProfile();
  const toast = useToast();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const [overview, setOverview] = useState(null);
  const [investments, setInvestments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detail, setDetail] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    document.title = `Investments · ${APP_NAME}`;
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [overviewData, holdingsData] = await Promise.all([
        investmentService.getOverview(),
        investmentService.list(),
      ]);
      setOverview(overviewData);
      setInvestments(holdingsData || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load your investments.'));
      setOverview(null);
      setInvestments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDelete(investment) {
    const confirmed = window.confirm(
      `Delete "${investment.name}" and all its history? This cannot be undone.`
    );
    if (!confirmed) return;
    setDeletingId(investment.investmentId);
    try {
      await investmentService.remove(investment.investmentId);
      toast.success('Holding deleted.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete the holding.'));
    } finally {
      setDeletingId(null);
    }
  }

  const currencyCode = overview?.currency || currency || DEFAULT_CURRENCY;
  const allocations = overview?.allocations || [];
  const totalValue = Number(overview?.totalCurrentValue) || 0;

  const pieData = allocations.map((item, index) => ({
    name: titleCase(item.assetType),
    value: Number(item.currentValue) || 0,
    share: Number(item.valuePercent) || 0,
    color: PALETTE[index % PALETTE.length],
  }));

  const unrealized = Number(overview?.totalUnrealizedPnl) || 0;
  const realized = Number(overview?.totalRealizedPnl) || 0;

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
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <Plus size={16} />
              <span className="tx-add-label">Add investment</span>
            </button>
          </div>
        </header>

        <div className="home-scroll">
          <div className="home-inner">
            <div className="home-greeting">
              <div>
                <h1>Investments</h1>
                <p>Portfolio value, returns and allocation{` · ${currencyCode}`}</p>
              </div>
            </div>

            <section className="p5-stats">
              <article className="card p5-stat">
                <div className="card-head">
                  <span className="card-icon">
                    <Wallet size={18} />
                  </span>
                  <span className="card-title">Invested</span>
                </div>
                <p className="p5-stat-value">
                  {formatMoney(overview?.totalInvested ?? 0, currencyCode)}
                </p>
                <span className="p5-stat-sub">
                  {formatCount(overview?.investmentCount ?? 0)} holdings
                </span>
              </article>

              <article className="card p5-stat">
                <div className="card-head">
                  <span className="card-icon">
                    <LineIcon size={18} />
                  </span>
                  <span className="card-title">Current value</span>
                </div>
                <p className="p5-stat-value">
                  {formatMoney(totalValue, currencyCode)}
                </p>
              </article>

              <article className="card p5-stat">
                <div className="card-head">
                  <span className="card-icon">
                    {unrealized < 0 ? <TrendingDown size={18} /> : <TrendingUp size={18} />}
                  </span>
                  <span className="card-title">Unrealised P&amp;L</span>
                </div>
                <p className={cx('p5-stat-value', unrealized < 0 ? 'is-negative' : 'is-positive')}>
                  {formatMoney(unrealized, currencyCode)}
                </p>
                <span className="p5-stat-sub">
                  {Number(overview?.totalUnrealizedPnlPercent ?? 0).toFixed(2)}%
                </span>
              </article>

              <article className="card p5-stat">
                <div className="card-head">
                  <span className="card-icon">
                    <TrendingUp size={18} />
                  </span>
                  <span className="card-title">Realised P&amp;L</span>
                </div>
                <p className={cx('p5-stat-value', realized < 0 ? 'is-negative' : 'is-positive')}>
                  {formatMoney(realized, currencyCode)}
                </p>
              </article>
            </section>

            <section className="card p5-section">
              {loading ? (
                <div className="p5-list" style={{ padding: 8 }}>
                  {Array.from({ length: 4 }).map((_, index) => (
                    // eslint-disable-next-line react/no-array-index-key
                    <div key={index} className="skeleton p5-skeleton-row" />
                  ))}
                </div>
              ) : error ? (
                <div className="state-block">
                  <span className="state-icon">
                    <LineIcon size={22} />
                  </span>
                  <h3>Could not load investments</h3>
                  <p>{error}</p>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={load}>
                    Retry
                  </button>
                </div>
              ) : investments.length === 0 ? (
                <div className="state-block">
                  <span className="state-icon">
                    <LineIcon size={22} />
                  </span>
                  <h3>No holdings yet</h3>
                  <p>Add your first holding to start tracking your portfolio.</p>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      setEditing(null);
                      setFormOpen(true);
                    }}
                  >
                    <Plus size={15} />
                    Add investment
                  </button>
                </div>
              ) : (
                <div
                  className="p5-table"
                  style={{
                    '--p5-cols': 'minmax(0, 1.6fr) 1fr 1fr 1.2fr 132px',
                  }}
                >
                  <div className="p5-table-head">
                    <span>Holding</span>
                    <span>Invested</span>
                    <span>Current value</span>
                    <span>P&amp;L</span>
                    <span className="p5-col-actions">Actions</span>
                  </div>

                  {investments.map((investment) => {
                    const pnl = Number(investment.unrealizedPnl) || 0;
                    const pnlPct = investment.unrealizedPnlPercent;
                    return (
                      <div className="p5-row" key={investment.investmentId}>
                        <span className="p5-cell p5-cell-title">
                          {investment.name}
                          <span className="p5-cell-sub">
                            {titleCase(investment.assetType)}
                            {investment.symbol ? ` · ${investment.symbol}` : ''}
                            {investment.platform ? ` · ${investment.platform}` : ''}
                          </span>
                        </span>
                        <span className="p5-cell p5-cell-muted">
                          {formatMoney(investment.investedAmount, investment.currency || currencyCode)}
                        </span>
                        <span className="p5-cell">
                          {formatMoney(investment.currentValue, investment.currency || currencyCode)}
                        </span>
                        <span className={cx('p5-cell p5-col-amount', pnl < 0 ? 'is-negative' : 'is-positive')}>
                          {formatMoney(pnl, investment.currency || currencyCode)}
                          {pnlPct != null ? (
                            <span className="p5-cell-sub">
                              {Number(pnlPct).toFixed(2)}%
                            </span>
                          ) : null}
                        </span>
                        <span className="p5-cell p5-col-actions p5-actions">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => setDetail(investment)}
                          >
                            Manage
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn-xs"
                            onClick={() => {
                              setEditing(investment);
                              setFormOpen(true);
                            }}
                            aria-label={`Edit ${investment.name}`}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn-xs tx-delete-btn"
                            onClick={() => handleDelete(investment)}
                            disabled={deletingId === investment.investmentId}
                            aria-label={`Delete ${investment.name}`}
                          >
                            {deletingId === investment.investmentId ? (
                              <Spinner size={14} />
                            ) : (
                              <Trash2 size={15} />
                            )}
                          </button>
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {!loading && !error && pieData.length > 0 ? (
              <section className="card p5-section">
                <div className="card-head">
                  <span className="card-icon">
                    <PieIcon size={18} />
                  </span>
                  <span className="card-title">Allocation by asset class</span>
                </div>
                <div className="p5-allocation" style={{ marginTop: 12 }}>
                  <div className="p5-pie-wrap">
                    <div className="p5-pie-chart">
                      <ResponsiveContainer width="100%" height={240}>
                        <PieChart>
                          <Pie
                            data={pieData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={54}
                            outerRadius={92}
                            paddingAngle={2}
                          >
                            {pieData.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(value, name) => [
                              formatMoney(value, currencyCode),
                              name,
                            ]}
                            contentStyle={{
                              background: 'rgba(18, 21, 29, 0.96)',
                              border: '1px solid rgba(255,255,255,0.14)',
                              borderRadius: 12,
                              color: '#f3f5f9',
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>

                    <ul className="p5-legend">
                      {pieData.map((item) => (
                        <li key={item.name} className="p5-legend-row">
                          <span
                            className="p5-legend-dot"
                            style={{ background: item.color }}
                            aria-hidden="true"
                          />
                          <span className="p5-legend-name">{item.name}</span>
                          <span className="p5-legend-share">{item.share.toFixed(2)}%</span>
                          <span className="p5-legend-value">
                            {formatMoney(item.value, currencyCode)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>
            ) : null}
          </div>
        </div>
      </main>

      <InvestmentForm
        open={formOpen}
        investment={editing}
        defaultCurrency={currency}
        onClose={() => setFormOpen(false)}
        onSaved={load}
      />

      {detail ? (
        <InvestmentDetail
          investment={detail}
          onClose={() => setDetail(null)}
          onChanged={load}
        />
      ) : null}
    </div>
  );
}
