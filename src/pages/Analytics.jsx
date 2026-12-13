import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Calendar,
  ChevronRight,
  Download,
  Menu,
  Minus,
  PieChart as PieIcon,
  Receipt,
  RefreshCw,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';
import { useFinancialProfile } from '../context/FinancialProfileContext';
import { getErrorMessage } from '../services/api';
import analyticsService from '../services/analyticsService';
import {
  ACCOUNT_TYPES,
  ACCOUNT_TYPE_META,
  APP_NAME,
  CURRENCIES,
  DEFAULT_CURRENCY,
  PAYMENT_METHOD_LABELS,
  TRANSACTION_TYPES,
} from '../utils/constants';
import { formatCount, formatMoney } from '../utils/money';

// Fixed series colours. SVG presentation attributes cannot resolve CSS custom
// properties, so the chart palette is declared as literal values here.
const COLORS = {
  income: '#3ddc84',
  expense: '#f87171',
  net: '#7c6cf5',
  grid: 'rgba(128, 138, 158, 0.2)',
  axis: '#6a7284',
};

const CATEGORY_PALETTE = [
  '#7c6cf5',
  '#3ddc84',
  '#f87171',
  '#38bdf8',
  '#fbbf24',
  '#f472b6',
  '#34d399',
  '#a78bfa',
  '#fb923c',
  '#60a5fa',
];

const RANGE_PRESETS = [
  { value: 'this_week', label: 'This week' },
  { value: 'this_month', label: 'This month' },
  { value: 'this_year', label: 'This year' },
  { value: 'last_3m', label: 'Last 3 months' },
  { value: 'last_6m', label: 'Last 6 months' },
  { value: 'last_12m', label: 'Last 12 months' },
  { value: 'custom', label: 'Custom range' },
];

const PRESET_MONTHS = { this_month: 1, last_3m: 3, last_6m: 6, last_12m: 12 };

// Local yyyy-MM-dd (what a date input and the backend expect).
function isoDate(date) {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
}

// Human-readable label for an ISO date, e.g. "03 Feb 2026".
function prettyDate(iso) {
  if (!iso) return '';
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) return iso;
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

// Resolve the preset into the { startDate, endDate } sent to the backend.
function resolveRange(preset, customStart, customEnd) {
  if (preset === 'custom') {
    if (!customStart || !customEnd) return null;
    return { startDate: customStart, endDate: customEnd };
  }

  const today = new Date();
  if (preset === 'this_week') {
    const start = new Date(today);
    start.setDate(today.getDate() - ((today.getDay() + 6) % 7));
    return { startDate: isoDate(start), endDate: isoDate(today) };
  }
  if (preset === 'this_year') return { startDate: `${today.getFullYear()}-01-01`, endDate: isoDate(today) };

  const months = PRESET_MONTHS[preset] ?? 6;
  const start = new Date(today.getFullYear(), today.getMonth() - (months - 1), 1);
  return { startDate: isoDate(start), endDate: isoDate(today) };
}

function currencyLabel(code) {
  const match = CURRENCIES.find((item) => item.code === code);
  return match ? `${code} — ${match.label}` : code || DEFAULT_CURRENCY;
}

// Month-over-month change pill. `invert` marks a metric where a fall is good.
function ChangePill({ change, percent, invert = false }) {
  if (change === null || change === undefined) return null;

  const value = Number(change);
  if (!Number.isFinite(value)) return null;

  const isUp = value > 0;
  const isDown = value < 0;
  const good = invert ? isDown : isUp;
  const bad = invert ? isUp : isDown;
  const tone = good ? 'is-good' : bad ? 'is-bad' : 'is-flat';

  const pct = percent === null || percent === undefined ? null : Number(percent);

  return (
    <span className={`kpi-change ${tone}`}>
      {isUp ? (
        <TrendingUp size={14} />
      ) : isDown ? (
        <TrendingDown size={14} />
      ) : (
        <Minus size={14} />
      )}
      <span className="kpi-change-value">
        {pct !== null && Number.isFinite(pct) ? `${Math.abs(pct).toFixed(2)}%` : '—'}
      </span>
      <span className="kpi-change-note">vs last month</span>
    </span>
  );
}

function KpiCard({ icon: Icon, title, value, currency, change, percent, invert, tone }) {
  return (
    <article className="card kpi-card">
      <div className="card-head">
        <span className="card-icon">
          <Icon size={18} />
        </span>
        <span className="card-title">{title}</span>
      </div>
      <p className={`kpi-value ${tone || ''}`}>
        {currency ? formatMoney(value, currency) : formatCount(value)}
      </p>
      {percent !== undefined || change !== undefined ? (
        <ChangePill change={change} percent={percent} invert={invert} />
      ) : null}
    </article>
  );
}

export default function Analytics() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { accountType: profileAccountType, currency: profileCurrency } = useFinancialProfile();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const [preset, setPreset] = useState('last_6m');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [currency, setCurrency] = useState(profileCurrency || DEFAULT_CURRENCY);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [rangeError, setRangeError] = useState(null);

  useEffect(() => {
    document.title = `Analytics · ${APP_NAME}`;
  }, []);

  // Adopt the profile currency until the user picks another one.
  useEffect(() => {
    if (profileCurrency) setCurrency(profileCurrency);
  }, [profileCurrency]);

  const range = useMemo(
    () => resolveRange(preset, customStart, customEnd),
    [preset, customStart, customEnd]
  );

  const loadOverview = useCallback(async () => {
    if (!range) {
      setRangeError('Choose both a start and an end date for the custom range.');
      return;
    }
    if (range.startDate > range.endDate) {
      setRangeError('The start date must be on or before the end date.');
      return;
    }

    setRangeError(null);
    setLoading(true);
    setError(null);

    try {
      const result = await analyticsService.overview({
        currency,
        startDate: range.startDate,
        endDate: range.endDate,
        recentLimit: 8,
      });
      setData(result);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load your analytics.'));
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [currency, range]);

  const downloadReport = async () => {
    if (!range || range.startDate > range.endDate) return;
    try {
      const file = await analyticsService.exportCsv({ currency, ...range });
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      link.download = `cashflow-report-${range.startDate}-to-${range.endDate}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (exportError) {
      setError(getErrorMessage(exportError, 'Could not export this report.'));
    }
  };

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const accountType = data?.accountType || profileAccountType;
  const accountMeta = accountType ? ACCOUNT_TYPE_META[accountType] : null;
  const isBusiness = accountType === ACCOUNT_TYPES.BUSINESS;

  const incomeLabel = isBusiness ? 'Revenue' : 'Income';

  const activeCurrency = data?.currency || currency;
  const totals = data?.totals || null;
  const currentMonth = data?.currentMonth || null;
  const previousMonth = data?.previousMonth || null;
  const comparison = data?.comparison || null;
  const monthlySeries = data?.monthlySeries || [];
  const expenseByCategory = data?.expenseByCategory || [];
  const incomeByCategory = data?.incomeByCategory || [];
  const recentTransactions = data?.recentTransactions || [];
  const availableCurrencies = data?.availableCurrencies || [];
  const modules = data?.moduleReports;

  // Module balances can exist without a transaction in that currency, so all
  // supported currencies must remain selectable in report filters.
  const currencyOptions = CURRENCIES;

  const otherCurrencies = availableCurrencies.filter(
    (item) => item.currency !== activeCurrency
  );

  const hasData =
    monthlySeries.some(
      (point) => Number(point.income) !== 0 || Number(point.expense) !== 0
    ) || recentTransactions.length > 0;

  const chartData = monthlySeries.map((point) => ({
    label: point.label,
    income: Number(point.income),
    expense: Number(point.expense),
    netCashFlow: Number(point.netCashFlow),
  }));

  const pieData = expenseByCategory.map((item, index) => ({
    name: item.category,
    value: Number(item.amount),
    share: Number(item.share),
    count: item.transactionCount,
    color: CATEGORY_PALETTE[index % CATEGORY_PALETTE.length],
  }));

  const expenseTotal = expenseByCategory.reduce(
    (sum, item) => sum + Number(item.amount),
    0
  );

  const currencyFormatter = (value) => formatMoney(value, activeCurrency);

  return (
    <div
      className={[
        'app-shell',
        collapsed ? 'sidebar-collapsed' : '',
        mobileOpen ? 'sidebar-open' : '',
      ]
        .filter(Boolean)
        .join(' ')}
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

          <div className="home-topbar-right an-topbar-right">
            <button
              type="button"
              className="icon-btn"
              onClick={loadOverview}
              aria-label="Refresh analytics"
              title="Refresh"
            >
              <RefreshCw size={17} />
            </button>
            <span className="badge up">
              <Sparkles size={13} />
              {accountMeta ? accountMeta.label : APP_NAME}
            </span>
          </div>
        </header>

        <div className="home-scroll">
          <div className="home-inner">
            <div className="home-greeting">
              <div>
                <h1>{isBusiness ? 'Business analytics' : 'Personal analytics'}</h1>
                <p>
                  {isBusiness
                    ? 'Revenue, expenses and cash flow'
                    : 'Income, expenses, savings and cash flow'}
                  {activeCurrency ? ` · ${activeCurrency}` : ''}
                </p>
              </div>
            </div>

            {/* Controls: date range + currency */}
            <section className="card an-controls">
              <div className="an-control-row">
                <div className="field">
                  <label htmlFor="an-range">Date range</label>
                  <select
                    id="an-range"
                    value={preset}
                    onChange={(event) => setPreset(event.target.value)}
                  >
                    {RANGE_PRESETS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                {preset === 'custom' ? (
                  <>
                    <div className="field">
                      <label htmlFor="an-from">From</label>
                      <input
                        id="an-from"
                        type="date"
                        value={customStart}
                        onChange={(event) => setCustomStart(event.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="an-to">To</label>
                      <input
                        id="an-to"
                        type="date"
                        value={customEnd}
                        onChange={(event) => setCustomEnd(event.target.value)}
                      />
                    </div>
                  </>
                ) : null}

                <div className="field">
                  <label htmlFor="an-currency">Currency</label>
                  <select
                    id="an-currency"
                    value={currency}
                    onChange={(event) => setCurrency(event.target.value)}
                  >
                    {(currencyOptions.length ? currencyOptions : CURRENCIES).map((item) => (
                      <option key={item.code} value={item.code}>
                        {currencyLabel(item.code)}
                      </option>
                    ))}
                  </select>
                </div>
                <button type="button" className="btn btn-secondary" onClick={downloadReport}
                  disabled={!range || loading} aria-label="Export report as CSV">
                  <Download size={16} /> Export CSV
                </button>
              </div>

              {rangeError ? (
                <p className="an-error">{rangeError}</p>
              ) : data ? (
                <p className="an-range-note">
                  <Calendar size={14} />
                  {prettyDate(data.startDate)} → {prettyDate(data.endDate)}
                  {totals
                    ? ` · ${incomeLabel} ${formatMoney(totals.totalIncome, activeCurrency)} · Expenses ${formatMoney(totals.totalExpense, activeCurrency)} · Net ${formatMoney(totals.netCashFlow, activeCurrency)}`
                    : ''}
                </p>
              ) : null}
            </section>

            {loading ? (
              <div className="an-grid">
                {Array.from({ length: 4 }).map((_, index) => (
                  // eslint-disable-next-line react/no-array-index-key
                  <div key={index} className="skeleton an-skeleton" />
                ))}
              </div>
            ) : error ? (
              <section className="card">
                <div className="state-block">
                  <span className="state-icon">
                    <BarChart3 size={22} />
                  </span>
                  <h3>Could not load analytics</h3>
                  <p>{error}</p>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={loadOverview}>
                    Retry
                  </button>
                </div>
              </section>
            ) : !hasData ? (
              <section className="card">
                <div className="state-block">
                  <span className="state-icon">
                    <BarChart3 size={22} />
                  </span>
                  <h3>No financial data yet</h3>
                  <p>
                    Add your first income or expense and {APP_NAME} will chart your
                    {' '}
                    {isBusiness ? 'revenue, expenses and cash flow' : 'income, spending and savings'}
                    {' '}
                    here.
                  </p>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => navigate('/transactions')}
                  >
                    Add transaction
                  </button>
                </div>
              </section>
            ) : (
              <>
                {/* This month vs last month */}
                <div className="an-section-head">
                  <h2 className="an-section-title">
                    {currentMonth ? currentMonth.label : 'This month'}
                    {previousMonth ? ` vs ${previousMonth.label}` : ''}
                  </h2>
                </div>

                <div className="an-grid">
                  <KpiCard
                    icon={ArrowDownLeft}
                    title={`${incomeLabel} this month`}
                    value={currentMonth ? currentMonth.income : 0}
                    currency={activeCurrency}
                    change={comparison ? comparison.incomeChange : undefined}
                    percent={comparison ? comparison.incomeChangePercent : undefined}
                    tone="is-income"
                  />
                  <KpiCard
                    icon={ArrowUpRight}
                    title="Expenses this month"
                    value={currentMonth ? currentMonth.expense : 0}
                    currency={activeCurrency}
                    change={comparison ? comparison.expenseChange : undefined}
                    percent={comparison ? comparison.expenseChangePercent : undefined}
                    invert
                    tone="is-expense"
                  />

                  {isBusiness ? (
                    <>
                      <KpiCard
                        icon={Wallet}
                        title="Net cash flow"
                        value={currentMonth ? currentMonth.netCashFlow : 0}
                        currency={activeCurrency}
                        change={comparison ? comparison.savingsChange : undefined}
                        percent={comparison ? comparison.savingsChangePercent : undefined}
                        tone={
                          Number(currentMonth?.netCashFlow) < 0 ? 'is-expense' : 'is-income'
                        }
                      />
                      <KpiCard
                        icon={Receipt}
                        title="Transactions"
                        value={currentMonth ? currentMonth.transactionCount : 0}
                        change={comparison ? comparison.transactionCountChange : undefined}
                      />
                    </>
                  ) : (
                    <>
                      <KpiCard
                        icon={Wallet}
                        title="Savings this month"
                        value={currentMonth ? currentMonth.savings : 0}
                        currency={activeCurrency}
                        change={comparison ? comparison.savingsChange : undefined}
                        percent={comparison ? comparison.savingsChangePercent : undefined}
                        tone={
                          Number(currentMonth?.savings) < 0 ? 'is-expense' : 'is-income'
                        }
                      />
                      <KpiCard
                        icon={Receipt}
                        title="Net cash flow"
                        value={currentMonth ? currentMonth.netCashFlow : 0}
                        currency={activeCurrency}
                        change={comparison ? comparison.savingsChange : undefined}
                        percent={comparison ? comparison.savingsChangePercent : undefined}
                        tone={
                          Number(currentMonth?.netCashFlow) < 0 ? 'is-expense' : 'is-income'
                        }
                      />
                    </>
                  )}
                </div>

                {totals && data?.previousPeriodTotals ? (
                  <section className="card" aria-label="Selected period comparison">
                    <div className="card-head"><span className="card-title">Selected period vs previous equal-length period</span></div>
                    <p>{incomeLabel}: {formatMoney(totals.totalIncome, activeCurrency)} vs {formatMoney(data.previousPeriodTotals.totalIncome, activeCurrency)} · Expenses: {formatMoney(totals.totalExpense, activeCurrency)} vs {formatMoney(data.previousPeriodTotals.totalExpense, activeCurrency)} · Net cash flow: {formatMoney(totals.netCashFlow, activeCurrency)} vs {formatMoney(data.previousPeriodTotals.netCashFlow, activeCurrency)}</p>
                  </section>
                ) : null}

                {!isBusiness ? (
                  <p className="an-footnote">
                    Savings and net cash flow are the same figure: {incomeLabel.toLowerCase()}
                    {' '}
                    minus expenses for the month. It is a cash flow, not a bank balance.
                  </p>
                ) : null}

                {/* Charts */}
                <div className="an-charts">
                  <section className="card an-chart-card">
                    <div className="card-head">
                      <span className="card-icon">
                        <BarChart3 size={18} />
                      </span>
                      <span className="card-title">{incomeLabel} vs expenses</span>
                    </div>
                    <div className="an-chart-wrap">
                      <ResponsiveContainer width="100%" height={280}>
                        <BarChart data={chartData} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
                          <CartesianGrid stroke={COLORS.grid} vertical={false} />
                          <XAxis
                            dataKey="label"
                            tick={{ fill: COLORS.axis, fontSize: 12 }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            tick={{ fill: COLORS.axis, fontSize: 12 }}
                            axisLine={false}
                            tickLine={false}
                            width={64}
                            tickFormatter={(value) =>
                              new Intl.NumberFormat(undefined, {
                                notation: 'compact',
                                maximumFractionDigits: 1,
                              }).format(value)
                            }
                          />
                          <Tooltip
                            formatter={currencyFormatter}
                            cursor={{ fill: 'rgba(128, 138, 158, 0.12)' }}
                            contentStyle={{
                              background: 'rgba(18, 21, 29, 0.96)',
                              border: '1px solid rgba(255,255,255,0.14)',
                              borderRadius: 12,
                              color: '#f3f5f9',
                            }}
                          />
                          <Legend wrapperStyle={{ fontSize: 13 }} />
                          <Bar
                            dataKey="income"
                            name={incomeLabel}
                            fill={COLORS.income}
                            radius={[6, 6, 0, 0]}
                            maxBarSize={38}
                          />
                          <Bar
                            dataKey="expense"
                            name="Expenses"
                            fill={COLORS.expense}
                            radius={[6, 6, 0, 0]}
                            maxBarSize={38}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </section>

                  <section className="card an-chart-card">
                    <div className="card-head">
                      <span className="card-icon">
                        <TrendingUp size={18} />
                      </span>
                      <span className="card-title">Net cash flow trend</span>
                    </div>
                    <div className="an-chart-wrap">
                      <ResponsiveContainer width="100%" height={280}>
                        <LineChart data={chartData} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
                          <CartesianGrid stroke={COLORS.grid} vertical={false} />
                          <XAxis
                            dataKey="label"
                            tick={{ fill: COLORS.axis, fontSize: 12 }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            tick={{ fill: COLORS.axis, fontSize: 12 }}
                            axisLine={false}
                            tickLine={false}
                            width={64}
                            tickFormatter={(value) =>
                              new Intl.NumberFormat(undefined, {
                                notation: 'compact',
                                maximumFractionDigits: 1,
                              }).format(value)
                            }
                          />
                          <Tooltip
                            formatter={currencyFormatter}
                            contentStyle={{
                              background: 'rgba(18, 21, 29, 0.96)',
                              border: '1px solid rgba(255,255,255,0.14)',
                              borderRadius: 12,
                              color: '#f3f5f9',
                            }}
                          />
                          <Line
                            type="monotone"
                            dataKey="netCashFlow"
                            name="Net cash flow"
                            stroke={COLORS.net}
                            strokeWidth={2.6}
                            dot={{ r: 3, fill: COLORS.net }}
                            activeDot={{ r: 5 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </section>

                  <section className="card an-chart-card an-chart-wide">
                    <div className="card-head">
                      <span className="card-icon">
                        <PieIcon size={18} />
                      </span>
                      <span className="card-title">Expenses by category</span>
                    </div>

                    {pieData.length === 0 ? (
                      <div className="state-block an-chart-empty">
                        <p>No expenses in this period.</p>
                      </div>
                    ) : (
                      <div className="an-pie-wrap">
                        <div className="an-pie-chart">
                          <ResponsiveContainer width="100%" height={260}>
                            <PieChart>
                              <Pie
                                data={pieData}
                                dataKey="value"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                innerRadius={58}
                                outerRadius={98}
                                paddingAngle={2}
                              >
                                {pieData.map((entry) => (
                                  <Cell key={entry.name} fill={entry.color} />
                                ))}
                              </Pie>
                              <Tooltip
                                formatter={(value, name) => [formatMoney(value, activeCurrency), name]}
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

                        <ul className="an-legend">
                          <li className="an-legend-total">
                            <span>Total expenses</span>
                            <strong>{formatMoney(expenseTotal, activeCurrency)}</strong>
                          </li>
                          {pieData.map((item) => (
                            <li key={item.name} className="an-legend-row">
                              <span
                                className="an-legend-dot"
                                style={{ background: item.color }}
                                aria-hidden="true"
                              />
                              <span className="an-legend-name">{item.name}</span>
                              <span className="an-legend-share">{item.share.toFixed(2)}%</span>
                              <span className="an-legend-value">
                                {formatMoney(item.value, activeCurrency)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {incomeByCategory.length > 0 ? (
                      <div className="an-income-breakdown">
                        <h3 className="an-sub-title">{incomeLabel} by category</h3>
                        <ul className="an-legend an-legend-compact">
                          {incomeByCategory.map((item, index) => (
                            <li key={item.category} className="an-legend-row">
                              <span
                                className="an-legend-dot"
                                style={{
                                  background: CATEGORY_PALETTE[index % CATEGORY_PALETTE.length],
                                }}
                                aria-hidden="true"
                              />
                              <span className="an-legend-name">{item.category}</span>
                              <span className="an-legend-share">
                                {Number(item.share).toFixed(2)}%
                              </span>
                              <span className="an-legend-value">
                                {formatMoney(item.amount, activeCurrency)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </section>
                </div>

                {modules ? (
                  <section className="an-grid">
                    <article className="card"><div className="card-head"><span className="card-title">Credit cards</span></div>
                      {modules.cards?.length ? modules.cards.map((c) => <p key={c.cardId}>{c.cardName} · spend {formatMoney(c.periodSpend,c.currency)} · refunds {formatMoney(c.periodRefunds,c.currency)} · payments {formatMoney(c.periodPayments,c.currency)} · balance {formatMoney(c.outstanding,c.currency)} · utilization {c.utilizationPercent}%</p>) : <p>No card data.</p>}
                    </article>
                    <article className="card"><div className="card-head"><span className="card-title">Loans</span></div>
                      {modules.loans?.length ? modules.loans.map((l) => <p key={l.loanId}>{l.loanName} · principal {formatMoney(l.outstandingPrincipal,l.currency)} · payments {formatMoney(l.periodPayments,l.currency)} (principal {formatMoney(l.periodPrincipal,l.currency)}, interest {formatMoney(l.periodInterest,l.currency)}) · installments left {l.remainingInstallments}</p>) : <p>No loan data.</p>}
                    </article>
                    <article className="card"><div className="card-head"><span className="card-title">Investments</span></div>
                      {modules.investments?.length ? modules.investments.map((i) => <p key={i.investmentId}>{i.name} · contributions {formatMoney(i.contributions,i.currency)} · manual value {i.currentManualValuation == null ? 'Unavailable' : formatMoney(i.currentManualValuation,i.currency)} · realized P/L {formatMoney(i.realizedProfitLoss,i.currency)} · unrealized P/L {i.unrealizedProfitLoss == null ? 'Unavailable' : formatMoney(i.unrealizedProfitLoss,i.currency)}</p>) : <p>No investment data.</p>}
                    </article>
                    {isBusiness && modules.business ? <article className="card"><div className="card-head"><span className="card-title">Business</span></div><p>Revenue {formatMoney(modules.business.revenue,activeCurrency)} · receivables {formatMoney(modules.business.receivables,activeCurrency)} · payables {formatMoney(modules.business.payables,activeCurrency)} · overdue {formatMoney(modules.business.overdueInvoices,activeCurrency)}</p><p>Paid invoices {formatMoney(modules.business.paidInvoices,activeCurrency)} · unpaid invoices {formatMoney(modules.business.unpaidInvoices,activeCurrency)}</p></article> : null}
                  </section>
                ) : null}

                {/* Recent transactions */}
                <section className="card an-recent">
                  <div className="card-head">
                    <span className="card-icon">
                      <Receipt size={18} />
                    </span>
                    <span className="card-title">Recent transactions</span>
                    <span className="card-tools">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => navigate('/transactions')}
                      >
                        View all
                        <ChevronRight size={15} />
                      </button>
                    </span>
                  </div>

                  {recentTransactions.length === 0 ? (
                    <div className="state-block an-chart-empty">
                      <p>No transactions in {activeCurrency} yet.</p>
                    </div>
                  ) : (
                    <ul className="an-recent-list">
                      {recentTransactions.map((transaction) => {
                        const isIncome =
                          transaction.transactionType === TRANSACTION_TYPES.INCOME;
                        return (
                          <li key={transaction.transactionId} className="an-recent-row">
                            <span
                              className={`an-recent-icon ${isIncome ? 'is-income' : 'is-expense'}`}
                            >
                              {isIncome ? (
                                <ArrowDownLeft size={16} />
                              ) : (
                                <ArrowUpRight size={16} />
                              )}
                            </span>
                            <span className="an-recent-main">
                              <span className="an-recent-desc">
                                {transaction.description || transaction.category}
                              </span>
                              <span className="an-recent-meta">
                                {transaction.transactionDate}
                                {' · '}
                                {transaction.category}
                                {transaction.paymentMethod
                                  ? ` · ${
                                      PAYMENT_METHOD_LABELS[transaction.paymentMethod] ||
                                      transaction.paymentMethod
                                    }`
                                  : ''}
                              </span>
                            </span>
                            <span
                              className={`an-recent-amount ${isIncome ? 'is-income' : 'is-expense'}`}
                            >
                              {isIncome ? '+' : '−'}
                              {formatMoney(transaction.amount, transaction.currency)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>

                {otherCurrencies.length > 0 ? (
                  <p className="tx-currency-note">
                    Other currencies are tracked separately and never combined (no
                    exchange-rate data):
                    {otherCurrencies.map((item) => (
                      <span key={item.currency} className="tx-currency-chip">
                        {item.currency}: in {formatMoney(item.totalIncome, item.currency)} · out{' '}
                        {formatMoney(item.totalExpense, item.currency)} · net{' '}
                        {formatMoney(item.netCashFlow, item.currency)}
                      </span>
                    ))}
                  </p>
                ) : null}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
