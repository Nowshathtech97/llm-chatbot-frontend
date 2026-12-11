import { useCallback, useEffect, useState } from 'react';
import {
  CreditCard as CreditCardIcon,
  Gauge,
  Menu,
  Pencil,
  Plus,
  Trash2,
  Wallet,
} from 'lucide-react';

import Sidebar from '../components/Sidebar';
import Modal from '../components/Modal';
import { Spinner } from '../components/LoadingIndicator';
import { useAuth } from '../context/AuthContext';
import { useFinancialProfile } from '../context/FinancialProfileContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import creditCardService from '../services/creditCardService';
import {
  APP_NAME,
  CURRENCIES,
  DEFAULT_CURRENCY,
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
} from '../utils/constants';
import { formatCount, formatMoney, todayIsoDate } from '../utils/money';

const NETWORKS = ['VISA', 'MASTERCARD', 'RUPAY', 'AMEX', 'OTHER'];
const CARD_STATUSES = ['ACTIVE', 'INACTIVE'];
const CARD_TYPES = ['PURCHASE', 'REFUND', 'FEE', 'INTEREST', 'ADJUSTMENT'];

const cx = (...parts) => parts.filter(Boolean).join(' ');

function titleCase(value) {
  if (!value) return '';
  return String(value)
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function cardStatusTone(status) {
  return status === 'ACTIVE' ? 'is-ok' : 'is-muted';
}

function statementTone(status) {
  switch (status) {
    case 'FULLY_PAID':
    case 'PAID':
      return 'is-ok';
    case 'PARTIALLY_PAID':
      return 'is-info';
    case 'OVERDUE':
      return 'is-danger';
    default:
      return 'is-warn';
  }
}

function utilTone(percent) {
  const value = Number(percent) || 0;
  if (value >= 80) return 'is-danger';
  if (value >= 50) return 'is-warn';
  return '';
}

function UtilBar({ percent, label }) {
  const value = Math.max(0, Math.min(100, Number(percent) || 0));
  return (
    <div className="p5-progress-wrap">
      <div className="p5-progress">
        <div
          className={cx('p5-progress-bar', utilTone(value))}
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="p5-progress-label">
        {value.toFixed(1)}%{label ? ` · ${label}` : ''}
      </span>
    </div>
  );
}

function buildCardForm(card, defaultCurrency) {
  if (card) {
    return {
      cardName: card.cardName || '',
      bankName: card.bankName || '',
      nickname: card.nickname || '',
      last4: card.last4 || '',
      network: card.network || 'VISA',
      creditLimit: String(card.creditLimit ?? ''),
      billingDay: String(card.billingDay ?? 1),
      paymentDueDay: String(card.paymentDueDay ?? 1),
      minDuePercent: String(card.minDuePercent ?? 5),
      currency: card.currency || defaultCurrency,
      status: card.status || 'ACTIVE',
      notes: card.notes || '',
    };
  }
  return {
    cardName: '',
    bankName: '',
    nickname: '',
    last4: '',
    network: 'VISA',
    creditLimit: '',
    billingDay: '1',
    paymentDueDay: '1',
    minDuePercent: '5',
    currency: defaultCurrency || DEFAULT_CURRENCY,
    status: 'ACTIVE',
    notes: '',
  };
}

function CardForm({ open, card, defaultCurrency, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(() => buildCardForm(card, defaultCurrency));
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(buildCardForm(card, defaultCurrency));
      setErrors({});
      setSubmitting(false);
    }
  }, [open, card, defaultCurrency]);

  function setField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  }

  function validate() {
    const next = {};
    if (!form.cardName.trim()) next.cardName = 'Card name is required.';

    const limit = Number(form.creditLimit);
    if (form.creditLimit === '' || Number.isNaN(limit) || limit <= 0) {
      next.creditLimit = 'Enter a credit limit greater than zero.';
    }
    if (form.last4 && !/^\d{4}$/.test(form.last4)) {
      next.last4 = 'Last 4 digits must be exactly 4 numbers.';
    }
    const billing = Number(form.billingDay);
    if (!(billing >= 1 && billing <= 28)) {
      next.billingDay = 'Billing day must be between 1 and 28.';
    }
    const due = Number(form.paymentDueDay);
    if (!(due >= 1 && due <= 28)) {
      next.paymentDueDay = 'Due day must be between 1 and 28.';
    }
    const minPct = Number(form.minDuePercent);
    if (Number.isNaN(minPct) || minPct < 0 || minPct > 100) {
      next.minDuePercent = 'Minimum due must be between 0 and 100.';
    }
    return next;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const payload = {
      cardName: form.cardName.trim(),
      bankName: form.bankName.trim() || null,
      nickname: form.nickname.trim() || null,
      last4: form.last4 || null,
      network: form.network,
      creditLimit: Number(form.creditLimit),
      billingDay: Number(form.billingDay),
      paymentDueDay: Number(form.paymentDueDay),
      minDuePercent: Number(form.minDuePercent),
      currency: form.currency,
      status: form.status,
      notes: form.notes.trim() || null,
    };

    setSubmitting(true);
    try {
      if (card) {
        await creditCardService.updateCard(card.cardId, payload);
        toast.success('Card updated.');
      } else {
        await creditCardService.createCard(payload);
        toast.success('Card added.');
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not save the card.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      title={card ? 'Edit card' : 'Add credit card'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="tx-form-grid">
          <div className={cx('field', errors.cardName && 'has-error')}>
            <label htmlFor="cc-name">Card name</label>
            <input
              id="cc-name"
              value={form.cardName}
              onChange={(event) => setField('cardName', event.target.value)}
              placeholder="e.g. HDFC Regalia"
            />
            {errors.cardName ? (
              <span className="field-error">{errors.cardName}</span>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="cc-bank">Bank</label>
            <input
              id="cc-bank"
              value={form.bankName}
              onChange={(event) => setField('bankName', event.target.value)}
              placeholder="e.g. HDFC Bank"
            />
          </div>

          <div className="field">
            <label htmlFor="cc-nickname">Nickname</label>
            <input
              id="cc-nickname"
              value={form.nickname}
              onChange={(event) => setField('nickname', event.target.value)}
              placeholder="Optional"
            />
          </div>

          <div className={cx('field', errors.last4 && 'has-error')}>
            <label htmlFor="cc-last4">Last 4 digits</label>
            <input
              id="cc-last4"
              value={form.last4}
              inputMode="numeric"
              maxLength={4}
              onChange={(event) => setField('last4', event.target.value)}
              placeholder="1234"
            />
            {errors.last4 ? (
              <span className="field-error">{errors.last4}</span>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="cc-network">Network</label>
            <select
              id="cc-network"
              value={form.network}
              onChange={(event) => setField('network', event.target.value)}
            >
              {NETWORKS.map((option) => (
                <option key={option} value={option}>
                  {titleCase(option)}
                </option>
              ))}
            </select>
          </div>

          <div className={cx('field', errors.creditLimit && 'has-error')}>
            <label htmlFor="cc-limit">Credit limit</label>
            <input
              id="cc-limit"
              type="number"
              min="0"
              step="0.01"
              value={form.creditLimit}
              onChange={(event) => setField('creditLimit', event.target.value)}
              placeholder="0.00"
            />
            {errors.creditLimit ? (
              <span className="field-error">{errors.creditLimit}</span>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="cc-currency">Currency</label>
            <select
              id="cc-currency"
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

          <div className={cx('field', errors.billingDay && 'has-error')}>
            <label htmlFor="cc-billing">Billing day (1–28)</label>
            <input
              id="cc-billing"
              type="number"
              min="1"
              max="28"
              value={form.billingDay}
              onChange={(event) => setField('billingDay', event.target.value)}
            />
            {errors.billingDay ? (
              <span className="field-error">{errors.billingDay}</span>
            ) : null}
          </div>

          <div className={cx('field', errors.paymentDueDay && 'has-error')}>
            <label htmlFor="cc-due">Payment due day (1–28)</label>
            <input
              id="cc-due"
              type="number"
              min="1"
              max="28"
              value={form.paymentDueDay}
              onChange={(event) => setField('paymentDueDay', event.target.value)}
            />
            {errors.paymentDueDay ? (
              <span className="field-error">{errors.paymentDueDay}</span>
            ) : null}
          </div>

          <div className={cx('field', errors.minDuePercent && 'has-error')}>
            <label htmlFor="cc-min">Minimum due %</label>
            <input
              id="cc-min"
              type="number"
              min="0"
              max="100"
              step="0.1"
              value={form.minDuePercent}
              onChange={(event) => setField('minDuePercent', event.target.value)}
            />
            {errors.minDuePercent ? (
              <span className="field-error">{errors.minDuePercent}</span>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="cc-status">Status</label>
            <select
              id="cc-status"
              value={form.status}
              onChange={(event) => setField('status', event.target.value)}
            >
              {CARD_STATUSES.map((option) => (
                <option key={option} value={option}>
                  {titleCase(option)}
                </option>
              ))}
            </select>
          </div>

          <div className="field tx-field-wide">
            <label htmlFor="cc-notes">Notes</label>
            <input
              id="cc-notes"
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
            {card ? 'Save changes' : 'Add card'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function CardDetail({ card, onClose, onChanged }) {
  const toast = useToast();
  const currency = card.currency || DEFAULT_CURRENCY;

  const [transactions, setTransactions] = useState([]);
  const [statements, setStatements] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  const [txForm, setTxForm] = useState({
    transactionType: 'PURCHASE',
    description: '',
    amount: '',
    category: '',
    transactionDate: todayIsoDate(),
    notes: '',
  });
  const [payForm, setPayForm] = useState({
    amount: '',
    paymentDate: todayIsoDate(),
    paymentMethod: 'UPI',
    statementId: '',
    reference: '',
  });
  const [stmtForm, setStmtForm] = useState({
    periodStart: todayIsoDate(),
    periodEnd: todayIsoDate(),
    statementDate: todayIsoDate(),
    dueDate: todayIsoDate(),
  });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [txs, stmts, pays] = await Promise.all([
        creditCardService.listTransactions(card.cardId),
        creditCardService.listStatements(card.cardId),
        creditCardService.listPayments(card.cardId),
      ]);
      setTransactions(txs || []);
      setStatements(stmts || []);
      setPayments(pays || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not load card activity.'));
    } finally {
      setLoading(false);
    }
  }, [card.cardId, toast]);

  useEffect(() => {
    load();
  }, [load]);

  async function addTransaction(event) {
    event.preventDefault();
    const amount = Number(txForm.amount);
    if (!txForm.description.trim() || !(amount > 0)) {
      toast.error('Enter a description and an amount greater than zero.');
      return;
    }
    setBusy(true);
    try {
      await creditCardService.addTransaction(card.cardId, {
        transactionType: txForm.transactionType,
        description: txForm.description.trim(),
        amount,
        currency,
        category: txForm.category.trim() || null,
        transactionDate: txForm.transactionDate,
        notes: txForm.notes.trim() || null,
      });
      toast.success('Activity recorded.');
      setTxForm((prev) => ({ ...prev, description: '', amount: '', category: '' }));
      await load();
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not record activity.'));
    } finally {
      setBusy(false);
    }
  }

  async function deleteTransaction(transactionId) {
    setBusy(true);
    try {
      await creditCardService.removeTransaction(card.cardId, transactionId);
      toast.success('Activity deleted.');
      await load();
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete activity.'));
    } finally {
      setBusy(false);
    }
  }

  async function addPayment(event) {
    event.preventDefault();
    const amount = Number(payForm.amount);
    if (!(amount > 0)) {
      toast.error('Enter an amount greater than zero.');
      return;
    }
    setBusy(true);
    try {
      await creditCardService.addPayment(card.cardId, {
        amount,
        paymentDate: payForm.paymentDate,
        paymentMethod: payForm.paymentMethod,
        statementId: payForm.statementId || null,
        reference: payForm.reference.trim() || null,
      });
      toast.success('Payment recorded.');
      setPayForm((prev) => ({ ...prev, amount: '', reference: '', statementId: '' }));
      await load();
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not record the payment.'));
    } finally {
      setBusy(false);
    }
  }

  async function generateStatement(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await creditCardService.addStatement(card.cardId, {
        periodStart: stmtForm.periodStart,
        periodEnd: stmtForm.periodEnd,
        statementDate: stmtForm.statementDate,
        dueDate: stmtForm.dueDate,
      });
      toast.success('Statement generated.');
      await load();
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not generate the statement.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={Boolean(card)}
      title={`${card.cardName}${card.last4 ? ` ····${card.last4}` : ''}`}
      onClose={onClose}
    >
      {loading ? (
        <div className="p5-list">
          {Array.from({ length: 4 }).map((_, index) => (
            // eslint-disable-next-line react/no-array-index-key
            <div key={index} className="skeleton p5-skeleton-row" />
          ))}
        </div>
      ) : (
        <>
          {/* Record activity */}
          <form className="p5-panel" onSubmit={addTransaction}>
            <div className="p5-panel-head">
              <h3>Record activity</h3>
            </div>
            <div className="p5-inline-form">
              <div className="field">
                <label htmlFor="cct-type">Type</label>
                <select
                  id="cct-type"
                  value={txForm.transactionType}
                  onChange={(event) =>
                    setTxForm((prev) => ({ ...prev, transactionType: event.target.value }))
                  }
                >
                  {CARD_TYPES.map((option) => (
                    <option key={option} value={option}>
                      {titleCase(option)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="cct-desc">Description</label>
                <input
                  id="cct-desc"
                  value={txForm.description}
                  onChange={(event) =>
                    setTxForm((prev) => ({ ...prev, description: event.target.value }))
                  }
                  placeholder="Merchant or note"
                />
              </div>
              <div className="field">
                <label htmlFor="cct-amount">Amount</label>
                <input
                  id="cct-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={txForm.amount}
                  onChange={(event) =>
                    setTxForm((prev) => ({ ...prev, amount: event.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="cct-date">Date</label>
                <input
                  id="cct-date"
                  type="date"
                  value={txForm.transactionDate}
                  onChange={(event) =>
                    setTxForm((prev) => ({ ...prev, transactionDate: event.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="cct-cat">Category</label>
                <input
                  id="cct-cat"
                  value={txForm.category}
                  onChange={(event) =>
                    setTxForm((prev) => ({ ...prev, category: event.target.value }))
                  }
                  placeholder="Optional"
                />
              </div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                <Plus size={15} />
                Add
              </button>
            </div>
          </form>

          {/* Activity list */}
          <div className="p5-panel">
            <div className="p5-panel-head">
              <h3>Activity</h3>
            </div>
            {transactions.length === 0 ? (
              <p className="p5-muted">No activity recorded yet.</p>
            ) : (
              <ul className="p5-list">
                {transactions.map((tx) => (
                  <li key={tx.ccTransactionId} className="p5-list-row">
                    <span className="p5-list-main">
                      <span className="p5-list-title">{tx.description || titleCase(tx.transactionType)}</span>
                      <span className="p5-list-sub">
                        {tx.transactionDate} · {titleCase(tx.transactionType)}
                        {tx.category ? ` · ${tx.category}` : ''}
                      </span>
                    </span>
                    <span className="p5-list-amount">
                      {formatMoney(tx.amount, tx.currency || currency)}
                    </span>
                    <button
                      type="button"
                      className="icon-btn icon-btn-xs tx-delete-btn"
                      onClick={() => deleteTransaction(tx.ccTransactionId)}
                      disabled={busy}
                      aria-label="Delete activity"
                    >
                      <Trash2 size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Statements */}
          <div className="p5-panel">
            <div className="p5-panel-head">
              <h3>Statements</h3>
            </div>
            {statements.length === 0 ? (
              <p className="p5-muted">No statements yet.</p>
            ) : (
              <ul className="p5-list">
                {statements.map((stmt) => (
                  <li key={stmt.statementId} className="p5-list-row">
                    <span className="p5-list-main">
                      <span className="p5-list-title">
                        {stmt.periodStart} → {stmt.periodEnd}
                      </span>
                      <span className="p5-list-sub">
                        Due {stmt.dueDate} · Min {formatMoney(stmt.minimumDue, stmt.currency || currency)}
                      </span>
                    </span>
                    <span className={cx('p5-badge', statementTone(stmt.status))}>
                      {titleCase(stmt.status)}
                    </span>
                    <span className="p5-list-amount">
                      {formatMoney(stmt.closingBalance, stmt.currency || currency)}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <form className="p5-inline-form" style={{ marginTop: 12 }} onSubmit={generateStatement}>
              <div className="field">
                <label htmlFor="cs-start">Period start</label>
                <input
                  id="cs-start"
                  type="date"
                  value={stmtForm.periodStart}
                  onChange={(event) =>
                    setStmtForm((prev) => ({ ...prev, periodStart: event.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="cs-end">Period end</label>
                <input
                  id="cs-end"
                  type="date"
                  value={stmtForm.periodEnd}
                  onChange={(event) =>
                    setStmtForm((prev) => ({ ...prev, periodEnd: event.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="cs-date">Statement date</label>
                <input
                  id="cs-date"
                  type="date"
                  value={stmtForm.statementDate}
                  onChange={(event) =>
                    setStmtForm((prev) => ({ ...prev, statementDate: event.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="cs-due">Due date</label>
                <input
                  id="cs-due"
                  type="date"
                  value={stmtForm.dueDate}
                  onChange={(event) =>
                    setStmtForm((prev) => ({ ...prev, dueDate: event.target.value }))
                  }
                />
              </div>
              <button type="submit" className="btn btn-ghost btn-sm" disabled={busy}>
                Generate
              </button>
            </form>
          </div>

          {/* Payments */}
          <div className="p5-panel">
            <div className="p5-panel-head">
              <h3>Payments</h3>
            </div>
            {payments.length === 0 ? (
              <p className="p5-muted">No payments recorded yet.</p>
            ) : (
              <ul className="p5-list">
                {payments.map((payment) => (
                  <li key={payment.paymentId} className="p5-list-row">
                    <span className="p5-list-main">
                      <span className="p5-list-title">
                        {PAYMENT_METHOD_LABELS[payment.paymentMethod] || payment.paymentMethod}
                      </span>
                      <span className="p5-list-sub">
                        {payment.paymentDate}
                        {payment.reference ? ` · ${payment.reference}` : ''}
                      </span>
                    </span>
                    <span className="p5-list-amount">
                      {formatMoney(payment.amount, payment.currency || currency)}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <form className="p5-inline-form" style={{ marginTop: 12 }} onSubmit={addPayment}>
              <div className="field">
                <label htmlFor="cp-amount">Amount</label>
                <input
                  id="cp-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={payForm.amount}
                  onChange={(event) =>
                    setPayForm((prev) => ({ ...prev, amount: event.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="cp-date">Date</label>
                <input
                  id="cp-date"
                  type="date"
                  value={payForm.paymentDate}
                  onChange={(event) =>
                    setPayForm((prev) => ({ ...prev, paymentDate: event.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="cp-method">Method</label>
                <select
                  id="cp-method"
                  value={payForm.paymentMethod}
                  onChange={(event) =>
                    setPayForm((prev) => ({ ...prev, paymentMethod: event.target.value }))
                  }
                >
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method.code} value={method.code}>
                      {method.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="cp-stmt">Statement (optional)</label>
                <select
                  id="cp-stmt"
                  value={payForm.statementId}
                  onChange={(event) =>
                    setPayForm((prev) => ({ ...prev, statementId: event.target.value }))
                  }
                >
                  <option value="">None</option>
                  {statements.map((stmt) => (
                    <option key={stmt.statementId} value={stmt.statementId}>
                      {stmt.periodStart} → {stmt.periodEnd}
                    </option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                Pay
              </button>
            </form>
          </div>
        </>
      )}
    </Modal>
  );
}

export default function CreditCards() {
  const { user, logout } = useAuth();
  const { currency } = useFinancialProfile();
  const toast = useToast();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const [overview, setOverview] = useState(null);
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detail, setDetail] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    document.title = `Credit Cards · ${APP_NAME}`;
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [overviewData, cardsData] = await Promise.all([
        creditCardService.getOverview(),
        creditCardService.listCards(),
      ]);
      setOverview(overviewData);
      setCards(cardsData || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load your credit cards.'));
      setOverview(null);
      setCards([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDelete(card) {
    const confirmed = window.confirm(
      `Delete "${card.cardName}" and all its activity? This cannot be undone.`
    );
    if (!confirmed) return;
    setDeletingId(card.cardId);
    try {
      await creditCardService.removeCard(card.cardId);
      toast.success('Card deleted.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete the card.'));
    } finally {
      setDeletingId(null);
    }
  }

  const currencyCode = overview?.currency || currency || DEFAULT_CURRENCY;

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
              <span className="tx-add-label">Add card</span>
            </button>
          </div>
        </header>

        <div className="home-scroll">
          <div className="home-inner">
            <div className="home-greeting">
              <div>
                <h1>Credit Cards</h1>
                <p>Balances, utilisation and statements{` · ${currencyCode}`}</p>
              </div>
            </div>

            <section className="p5-stats">
              <article className="card p5-stat">
                <div className="card-head">
                  <span className="card-icon">
                    <CreditCardIcon size={18} />
                  </span>
                  <span className="card-title">Total credit limit</span>
                </div>
                <p className="p5-stat-value">
                  {formatMoney(overview?.totalCreditLimit ?? 0, currencyCode)}
                </p>
              </article>

              <article className="card p5-stat">
                <div className="card-head">
                  <span className="card-icon">
                    <Wallet size={18} />
                  </span>
                  <span className="card-title">Total outstanding</span>
                </div>
                <p className="p5-stat-value is-negative">
                  {formatMoney(overview?.totalOutstanding ?? 0, currencyCode)}
                </p>
              </article>

              <article className="card p5-stat">
                <div className="card-head">
                  <span className="card-icon">
                    <Gauge size={18} />
                  </span>
                  <span className="card-title">Available credit</span>
                </div>
                <p className="p5-stat-value">
                  {formatMoney(overview?.totalAvailableCredit ?? 0, currencyCode)}
                </p>
                <span className="p5-stat-sub">
                  {formatCount(overview?.activeCardCount ?? 0)} of{' '}
                  {formatCount(overview?.cardCount ?? 0)} cards active
                </span>
                <UtilBar
                  percent={overview?.overallUtilizationPercent ?? 0}
                  label="utilised"
                />
              </article>

              <article className="card p5-stat">
                <div className="card-head">
                  <span className="card-icon">
                    <Wallet size={18} />
                  </span>
                  <span className="card-title">Minimum due</span>
                </div>
                <p className="p5-stat-value">
                  {formatMoney(overview?.totalMinimumDue ?? 0, currencyCode)}
                </p>
                <span className="p5-stat-sub">
                  {formatCount(overview?.upcomingBillCount ?? 0)} upcoming ·{' '}
                  {formatCount(overview?.overdueBillCount ?? 0)} overdue
                </span>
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
                    <CreditCardIcon size={22} />
                  </span>
                  <h3>Could not load cards</h3>
                  <p>{error}</p>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={load}>
                    Retry
                  </button>
                </div>
              ) : cards.length === 0 ? (
                <div className="state-block">
                  <span className="state-icon">
                    <CreditCardIcon size={22} />
                  </span>
                  <h3>No cards yet</h3>
                  <p>Add your first credit card to track balances and statements.</p>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      setEditing(null);
                      setFormOpen(true);
                    }}
                  >
                    <Plus size={15} />
                    Add card
                  </button>
                </div>
              ) : (
                <div
                  className="p5-table"
                  style={{
                    '--p5-cols':
                      'minmax(0, 1.6fr) 1fr 1fr 1.4fr 96px 132px',
                  }}
                >
                  <div className="p5-table-head">
                    <span>Card</span>
                    <span>Limit</span>
                    <span>Outstanding</span>
                    <span>Utilisation</span>
                    <span>Status</span>
                    <span className="p5-col-actions">Actions</span>
                  </div>

                  {cards.map((card) => (
                    <div className="p5-row" key={card.cardId}>
                      <span className="p5-cell p5-cell-title">
                        {card.cardName}
                        <span className="p5-cell-sub">
                          {card.bankName || '—'}
                          {card.last4 ? ` · ····${card.last4}` : ''}
                          {card.network ? ` · ${titleCase(card.network)}` : ''}
                        </span>
                      </span>
                      <span className="p5-cell p5-cell-muted">
                        {formatMoney(card.creditLimit, card.currency || currencyCode)}
                      </span>
                      <span className="p5-cell p5-col-amount">
                        {formatMoney(card.outstanding, card.currency || currencyCode)}
                      </span>
                      <span className="p5-cell">
                        <UtilBar percent={card.utilizationPercent} />
                      </span>
                      <span className="p5-cell">
                        <span className={cx('p5-badge', cardStatusTone(card.status))}>
                          {titleCase(card.status)}
                        </span>
                      </span>
                      <span className="p5-cell p5-col-actions p5-actions">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setDetail(card)}
                        >
                          Manage
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn-xs"
                          onClick={() => {
                            setEditing(card);
                            setFormOpen(true);
                          }}
                          aria-label={`Edit ${card.cardName}`}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn-xs tx-delete-btn"
                          onClick={() => handleDelete(card)}
                          disabled={deletingId === card.cardId}
                          aria-label={`Delete ${card.cardName}`}
                        >
                          {deletingId === card.cardId ? (
                            <Spinner size={14} />
                          ) : (
                            <Trash2 size={15} />
                          )}
                        </button>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>

      <CardForm
        open={formOpen}
        card={editing}
        defaultCurrency={currency}
        onClose={() => setFormOpen(false)}
        onSaved={load}
      />

      {detail ? (
        <CardDetail
          card={detail}
          onClose={() => setDetail(null)}
          onChanged={load}
        />
      ) : null}
    </div>
  );
}
