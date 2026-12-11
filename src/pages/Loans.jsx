import { useCallback, useEffect, useState } from 'react';
import {
  Banknote,
  CalendarClock,
  Landmark,
  Menu,
  Pencil,
  Percent,
  Plus,
  Trash2,
} from 'lucide-react';

import Sidebar from '../components/Sidebar';
import Modal from '../components/Modal';
import { Spinner } from '../components/LoadingIndicator';
import { useAuth } from '../context/AuthContext';
import { useFinancialProfile } from '../context/FinancialProfileContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import loanService from '../services/loanService';
import {
  APP_NAME,
  CURRENCIES,
  DEFAULT_CURRENCY,
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
} from '../utils/constants';
import { formatCount, formatMoney, todayIsoDate } from '../utils/money';

const LOAN_TYPES = ['PERSONAL', 'HOME', 'VEHICLE', 'EDUCATION', 'BUSINESS', 'OTHER'];
const INTEREST_TYPES = ['REDUCING', 'FLAT'];
const LOAN_STATUSES = ['ACTIVE', 'CLOSED', 'FORECLOSED'];
const PAYMENT_TYPES = ['EMI', 'PREPAYMENT', 'FORECLOSURE'];

const cx = (...parts) => parts.filter(Boolean).join(' ');

function titleCase(value) {
  if (!value) return '';
  return String(value)
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function loanTone(status) {
  switch (status) {
    case 'ACTIVE':
      return 'is-ok';
    case 'FORECLOSED':
      return 'is-warn';
    default:
      return 'is-muted';
  }
}

function installmentTone(status) {
  switch (status) {
    case 'PAID':
      return 'is-ok';
    case 'PARTIALLY_PAID':
      return 'is-info';
    case 'OVERDUE':
    case 'MISSED':
      return 'is-danger';
    default:
      return 'is-muted';
  }
}

function buildLoanForm(loan, defaultCurrency) {
  if (loan) {
    return {
      loanName: loan.loanName || '',
      lender: loan.lender || '',
      loanType: loan.loanType || 'PERSONAL',
      principalAmount: String(loan.principalAmount ?? ''),
      interestRate: String(loan.interestRate ?? ''),
      interestType: loan.interestType || 'REDUCING',
      startDate: loan.startDate || todayIsoDate(),
      tenureMonths: String(loan.tenureMonths ?? ''),
      emiAmount: loan.emiAmount == null ? '' : String(loan.emiAmount),
      emiDueDay: String(loan.emiDueDay ?? 1),
      currency: loan.currency || defaultCurrency,
      notes: loan.notes || '',
    };
  }
  return {
    loanName: '',
    lender: '',
    loanType: 'PERSONAL',
    principalAmount: '',
    interestRate: '',
    interestType: 'REDUCING',
    startDate: todayIsoDate(),
    tenureMonths: '',
    emiAmount: '',
    emiDueDay: '1',
    currency: defaultCurrency || DEFAULT_CURRENCY,
    notes: '',
  };
}

function LoanForm({ open, loan, defaultCurrency, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(() => buildLoanForm(loan, defaultCurrency));
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(buildLoanForm(loan, defaultCurrency));
      setErrors({});
      setSubmitting(false);
    }
  }, [open, loan, defaultCurrency]);

  function setField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  }

  function validate() {
    const next = {};
    if (!form.loanName.trim()) next.loanName = 'Loan name is required.';
    const principal = Number(form.principalAmount);
    if (form.principalAmount === '' || Number.isNaN(principal) || principal <= 0) {
      next.principalAmount = 'Enter a principal greater than zero.';
    }
    const rate = Number(form.interestRate);
    if (Number.isNaN(rate) || rate < 0) {
      next.interestRate = 'Enter a valid interest rate.';
    }
    const tenure = Number(form.tenureMonths);
    if (!Number.isInteger(tenure) || tenure <= 0) {
      next.tenureMonths = 'Enter the tenure in whole months.';
    }
    if (form.emiAmount !== '') {
      const emi = Number(form.emiAmount);
      if (Number.isNaN(emi) || emi <= 0) {
        next.emiAmount = 'EMI must be greater than zero.';
      }
    }
    const dueDay = Number(form.emiDueDay);
    if (!(dueDay >= 1 && dueDay <= 28)) {
      next.emiDueDay = 'Due day must be between 1 and 28.';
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
      loanName: form.loanName.trim(),
      lender: form.lender.trim() || null,
      loanType: form.loanType,
      principalAmount: Number(form.principalAmount),
      interestRate: Number(form.interestRate),
      interestType: form.interestType,
      startDate: form.startDate,
      tenureMonths: Number(form.tenureMonths),
      emiAmount: form.emiAmount === '' ? null : Number(form.emiAmount),
      emiDueDay: Number(form.emiDueDay),
      currency: form.currency,
      notes: form.notes.trim() || null,
    };

    setSubmitting(true);
    try {
      if (loan) {
        await loanService.update(loan.loanId, payload);
        toast.success('Loan updated.');
      } else {
        await loanService.create(payload);
        toast.success('Loan added.');
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not save the loan.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} title={loan ? 'Edit loan' : 'Add loan'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="tx-form-grid">
          <div className={cx('field', errors.loanName && 'has-error')}>
            <label htmlFor="ln-name">Loan name</label>
            <input
              id="ln-name"
              value={form.loanName}
              onChange={(event) => setField('loanName', event.target.value)}
              placeholder="e.g. Home loan"
            />
            {errors.loanName ? (
              <span className="field-error">{errors.loanName}</span>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="ln-lender">Lender</label>
            <input
              id="ln-lender"
              value={form.lender}
              onChange={(event) => setField('lender', event.target.value)}
              placeholder="e.g. SBI"
            />
          </div>

          <div className="field">
            <label htmlFor="ln-type">Loan type</label>
            <select
              id="ln-type"
              value={form.loanType}
              onChange={(event) => setField('loanType', event.target.value)}
            >
              {LOAN_TYPES.map((option) => (
                <option key={option} value={option}>
                  {titleCase(option)}
                </option>
              ))}
            </select>
          </div>

          <div className={cx('field', errors.principalAmount && 'has-error')}>
            <label htmlFor="ln-principal">Principal amount</label>
            <input
              id="ln-principal"
              type="number"
              min="0"
              step="0.01"
              value={form.principalAmount}
              onChange={(event) => setField('principalAmount', event.target.value)}
            />
            {errors.principalAmount ? (
              <span className="field-error">{errors.principalAmount}</span>
            ) : null}
          </div>

          <div className={cx('field', errors.interestRate && 'has-error')}>
            <label htmlFor="ln-rate">Interest rate (% p.a.)</label>
            <input
              id="ln-rate"
              type="number"
              min="0"
              step="0.01"
              value={form.interestRate}
              onChange={(event) => setField('interestRate', event.target.value)}
            />
            {errors.interestRate ? (
              <span className="field-error">{errors.interestRate}</span>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="ln-interest-type">Interest type</label>
            <select
              id="ln-interest-type"
              value={form.interestType}
              onChange={(event) => setField('interestType', event.target.value)}
            >
              {INTEREST_TYPES.map((option) => (
                <option key={option} value={option}>
                  {titleCase(option)}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="ln-start">Start date</label>
            <input
              id="ln-start"
              type="date"
              value={form.startDate}
              onChange={(event) => setField('startDate', event.target.value)}
            />
          </div>

          <div className={cx('field', errors.tenureMonths && 'has-error')}>
            <label htmlFor="ln-tenure">Tenure (months)</label>
            <input
              id="ln-tenure"
              type="number"
              min="1"
              step="1"
              value={form.tenureMonths}
              onChange={(event) => setField('tenureMonths', event.target.value)}
            />
            {errors.tenureMonths ? (
              <span className="field-error">{errors.tenureMonths}</span>
            ) : null}
          </div>

          <div className={cx('field', errors.emiAmount && 'has-error')}>
            <label htmlFor="ln-emi">EMI amount (optional)</label>
            <input
              id="ln-emi"
              type="number"
              min="0"
              step="0.01"
              value={form.emiAmount}
              onChange={(event) => setField('emiAmount', event.target.value)}
              placeholder="Computed if left blank"
            />
            {errors.emiAmount ? (
              <span className="field-error">{errors.emiAmount}</span>
            ) : null}
          </div>

          <div className={cx('field', errors.emiDueDay && 'has-error')}>
            <label htmlFor="ln-due">EMI due day (1–28)</label>
            <input
              id="ln-due"
              type="number"
              min="1"
              max="28"
              value={form.emiDueDay}
              onChange={(event) => setField('emiDueDay', event.target.value)}
            />
            {errors.emiDueDay ? (
              <span className="field-error">{errors.emiDueDay}</span>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="ln-currency">Currency</label>
            <select
              id="ln-currency"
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
            <label htmlFor="ln-notes">Notes</label>
            <input
              id="ln-notes"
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
            {loan ? 'Save changes' : 'Add loan'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function LoanDetail({ loan, onClose, onChanged }) {
  const toast = useToast();
  const currency = loan.currency || DEFAULT_CURRENCY;

  const [schedule, setSchedule] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    installmentId: '',
    paymentType: 'EMI',
    amount: '',
    paymentDate: todayIsoDate(),
    paymentMethod: 'UPI',
    reference: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [scheduleData, paymentsData] = await Promise.all([
        loanService.getSchedule(loan.loanId),
        loanService.listPayments(loan.loanId),
      ]);
      setSchedule(scheduleData || []);
      setPayments(paymentsData || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not load the loan schedule.'));
    } finally {
      setLoading(false);
    }
  }, [loan.loanId, toast]);

  useEffect(() => {
    load();
  }, [load]);

  async function addPayment(event) {
    event.preventDefault();
    const amount = Number(form.amount);
    if (!(amount > 0)) {
      toast.error('Enter an amount greater than zero.');
      return;
    }
    setBusy(true);
    try {
      await loanService.addPayment(loan.loanId, {
        installmentId: form.installmentId || null,
        paymentType: form.paymentType,
        amount,
        paymentDate: form.paymentDate,
        paymentMethod: form.paymentMethod,
        reference: form.reference.trim() || null,
      });
      toast.success('Payment recorded.');
      setForm((prev) => ({ ...prev, amount: '', reference: '', installmentId: '' }));
      await load();
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not record the payment.'));
    } finally {
      setBusy(false);
    }
  }

  async function deletePayment(paymentId) {
    setBusy(true);
    try {
      await loanService.removePayment(loan.loanId, paymentId);
      toast.success('Payment deleted.');
      await load();
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete the payment.'));
    } finally {
      setBusy(false);
    }
  }

  const pendingInstallments = schedule.filter((item) => item.status !== 'PAID');

  return (
    <Modal open={Boolean(loan)} title={loan.loanName} onClose={onClose}>
      {loading ? (
        <div className="p5-list">
          {Array.from({ length: 5 }).map((_, index) => (
            // eslint-disable-next-line react/no-array-index-key
            <div key={index} className="skeleton p5-skeleton-row" />
          ))}
        </div>
      ) : (
        <>
          <div className="p5-panel">
            <div className="p5-panel-head">
              <h3>Record a payment</h3>
            </div>
            <form className="p5-inline-form" onSubmit={addPayment}>
              <div className="field">
                <label htmlFor="lp-type">Type</label>
                <select
                  id="lp-type"
                  value={form.paymentType}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, paymentType: event.target.value }))
                  }
                >
                  {PAYMENT_TYPES.map((option) => (
                    <option key={option} value={option}>
                      {titleCase(option)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="lp-installment">Installment (optional)</label>
                <select
                  id="lp-installment"
                  value={form.installmentId}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, installmentId: event.target.value }))
                  }
                >
                  <option value="">None</option>
                  {pendingInstallments.map((item) => (
                    <option key={item.installmentId} value={item.installmentId}>
                      #{item.installmentNumber} · {item.dueDate} ·{' '}
                      {formatMoney(item.totalAmount, currency)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="lp-amount">Amount</label>
                <input
                  id="lp-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.amount}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, amount: event.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="lp-date">Date</label>
                <input
                  id="lp-date"
                  type="date"
                  value={form.paymentDate}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, paymentDate: event.target.value }))
                  }
                />
              </div>
              <div className="field">
                <label htmlFor="lp-method">Method</label>
                <select
                  id="lp-method"
                  value={form.paymentMethod}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, paymentMethod: event.target.value }))
                  }
                >
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method.code} value={method.code}>
                      {method.label}
                    </option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                <Plus size={15} />
                Add
              </button>
            </form>
          </div>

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
                        {titleCase(payment.paymentType)} ·{' '}
                        {PAYMENT_METHOD_LABELS[payment.paymentMethod] ||
                          payment.paymentMethod}
                      </span>
                      <span className="p5-list-sub">
                        {payment.paymentDate}
                        {payment.reference ? ` · ${payment.reference}` : ''}
                      </span>
                    </span>
                    <span className="p5-list-amount">
                      {formatMoney(payment.amount, payment.currency || currency)}
                    </span>
                    <button
                      type="button"
                      className="icon-btn icon-btn-xs tx-delete-btn"
                      onClick={() => deletePayment(payment.paymentId)}
                      disabled={busy}
                      aria-label="Delete payment"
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
              <h3>Amortization schedule</h3>
            </div>
            {schedule.length === 0 ? (
              <p className="p5-muted">No schedule found.</p>
            ) : (
              <ul className="p5-list">
                {schedule.map((item) => (
                  <li key={item.installmentId} className="p5-list-row">
                    <span className="p5-list-main">
                      <span className="p5-list-title">
                        #{item.installmentNumber} · {item.dueDate}
                      </span>
                      <span className="p5-list-sub">
                        Principal {formatMoney(item.principalComponent, currency)} · Interest{' '}
                        {formatMoney(item.interestComponent, currency)}
                      </span>
                    </span>
                    <span className={cx('p5-badge', installmentTone(item.status))}>
                      {titleCase(item.status)}
                    </span>
                    <span className="p5-list-amount">
                      {formatMoney(item.totalAmount, currency)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}

export default function Loans() {
  const { user, logout } = useAuth();
  const { currency } = useFinancialProfile();
  const toast = useToast();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const [overview, setOverview] = useState(null);
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detail, setDetail] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    document.title = `Loans · ${APP_NAME}`;
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [overviewData, loansData] = await Promise.all([
        loanService.getOverview(),
        loanService.list(),
      ]);
      setOverview(overviewData);
      setLoans(loansData || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load your loans.'));
      setOverview(null);
      setLoans([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleDelete(loan) {
    const confirmed = window.confirm(
      `Delete "${loan.loanName}" and its schedule and payments? This cannot be undone.`
    );
    if (!confirmed) return;
    setDeletingId(loan.loanId);
    try {
      await loanService.remove(loan.loanId);
      toast.success('Loan deleted.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete the loan.'));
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
              <span className="tx-add-label">Add loan</span>
            </button>
          </div>
        </header>

        <div className="home-scroll">
          <div className="home-inner">
            <div className="home-greeting">
              <div>
                <h1>Loans</h1>
                <p>Outstanding balances, EMIs and repayment progress{` · ${currencyCode}`}</p>
              </div>
            </div>

            <section className="p5-stats">
              <article className="card p5-stat">
                <div className="card-head">
                  <span className="card-icon">
                    <Landmark size={18} />
                  </span>
                  <span className="card-title">Total borrowed</span>
                </div>
                <p className="p5-stat-value">
                  {formatMoney(overview?.totalPrincipalBorrowed ?? 0, currencyCode)}
                </p>
                <span className="p5-stat-sub">
                  {formatCount(overview?.activeLoanCount ?? 0)} active ·{' '}
                  {formatCount(overview?.closedLoanCount ?? 0)} closed
                </span>
              </article>

              <article className="card p5-stat">
                <div className="card-head">
                  <span className="card-icon">
                    <Banknote size={18} />
                  </span>
                  <span className="card-title">Outstanding principal</span>
                </div>
                <p className="p5-stat-value is-negative">
                  {formatMoney(overview?.totalOutstanding ?? 0, currencyCode)}
                </p>
              </article>

              <article className="card p5-stat">
                <div className="card-head">
                  <span className="card-icon">
                    <CalendarClock size={18} />
                  </span>
                  <span className="card-title">Monthly EMI</span>
                </div>
                <p className="p5-stat-value">
                  {formatMoney(overview?.monthlyEmi ?? 0, currencyCode)}
                </p>
                <span className="p5-stat-sub">
                  {formatCount(overview?.upcomingInstallmentCount ?? 0)} upcoming ·{' '}
                  {formatCount(overview?.overdueInstallmentCount ?? 0)} overdue
                </span>
              </article>

              <article className="card p5-stat">
                <div className="card-head">
                  <span className="card-icon">
                    <Percent size={18} />
                  </span>
                  <span className="card-title">Interest paid</span>
                </div>
                <p className="p5-stat-value">
                  {formatMoney(overview?.totalInterestPaid ?? 0, currencyCode)}
                </p>
                <span className="p5-stat-sub">
                  Principal repaid{' '}
                  {formatMoney(overview?.totalPrincipalPaid ?? 0, currencyCode)}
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
                    <Landmark size={22} />
                  </span>
                  <h3>Could not load loans</h3>
                  <p>{error}</p>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={load}>
                    Retry
                  </button>
                </div>
              ) : loans.length === 0 ? (
                <div className="state-block">
                  <span className="state-icon">
                    <Landmark size={22} />
                  </span>
                  <h3>No loans yet</h3>
                  <p>Add a loan to generate its amortization schedule.</p>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      setEditing(null);
                      setFormOpen(true);
                    }}
                  >
                    <Plus size={15} />
                    Add loan
                  </button>
                </div>
              ) : (
                <div
                  className="p5-table"
                  style={{
                    '--p5-cols': 'minmax(0, 1.6fr) 1fr 1fr 1.4fr 96px 132px',
                  }}
                >
                  <div className="p5-table-head">
                    <span>Loan</span>
                    <span>Principal</span>
                    <span>Outstanding</span>
                    <span>Progress</span>
                    <span>Status</span>
                    <span className="p5-col-actions">Actions</span>
                  </div>

                  {loans.map((loan) => {
                    const progress = Math.max(
                      0,
                      Math.min(100, Number(loan.progressPercent) || 0)
                    );
                    return (
                      <div className="p5-row" key={loan.loanId}>
                        <span className="p5-cell p5-cell-title">
                          {loan.loanName}
                          <span className="p5-cell-sub">
                            {loan.lender || '—'} · {titleCase(loan.loanType)} · EMI{' '}
                            {formatMoney(loan.emiAmount, loan.currency || currencyCode)}
                          </span>
                        </span>
                        <span className="p5-cell p5-cell-muted">
                          {formatMoney(loan.principalAmount, loan.currency || currencyCode)}
                        </span>
                        <span className="p5-cell p5-col-amount">
                          {formatMoney(loan.outstandingPrincipal, loan.currency || currencyCode)}
                        </span>
                        <span className="p5-cell">
                          <div className="p5-progress-wrap">
                            <div className="p5-progress">
                              <div
                                className="p5-progress-bar"
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                            <span className="p5-progress-label">
                              {progress.toFixed(1)}% repaid
                            </span>
                          </div>
                        </span>
                        <span className="p5-cell">
                          <span className={cx('p5-badge', loanTone(loan.status))}>
                            {titleCase(loan.status)}
                          </span>
                        </span>
                        <span className="p5-cell p5-col-actions p5-actions">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => setDetail(loan)}
                          >
                            Manage
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn-xs"
                            onClick={() => {
                              setEditing(loan);
                              setFormOpen(true);
                            }}
                            aria-label={`Edit ${loan.loanName}`}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn-xs tx-delete-btn"
                            onClick={() => handleDelete(loan)}
                            disabled={deletingId === loan.loanId}
                            aria-label={`Delete ${loan.loanName}`}
                          >
                            {deletingId === loan.loanId ? (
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
          </div>
        </div>
      </main>

      <LoanForm
        open={formOpen}
        loan={editing}
        defaultCurrency={currency}
        onClose={() => setFormOpen(false)}
        onSaved={load}
      />

      {detail ? (
        <LoanDetail loan={detail} onClose={() => setDetail(null)} onChanged={load} />
      ) : null}
    </div>
  );
}
