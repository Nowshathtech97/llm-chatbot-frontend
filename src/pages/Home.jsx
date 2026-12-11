import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUp,
  BarChart3,
  Calendar,
  ChevronDown,
  HelpCircle,
  Menu,
  Search,
  Sparkles,
  Wallet,
} from 'lucide-react';

import Sidebar from '../components/Sidebar';
import { useAuth } from '../context/AuthContext';
import { useFinancialProfile } from '../context/FinancialProfileContext';
import { getErrorMessage } from '../services/api';
import transactionService from '../services/transactionService';
import { ACCOUNT_TYPE_META, APP_NAME, CURRENCIES, DEFAULT_CURRENCY } from '../utils/constants';
import { formatCount, formatMoney } from '../utils/money';

const AI_CHIPS = [
  'Review my spending',
  'Plan my budget',
  'How can I save more?',
];

function currencyLabel(code) {
  const match = CURRENCIES.find((item) => item.code === code);
  return match ? `${code} — ${match.label}` : code || DEFAULT_CURRENCY;
}

export default function Home() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { accountType, currency } = useFinancialProfile();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [aiInput, setAiInput] = useState('');

  const [overview, setOverview] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState(null);

  const firstName = (user?.fullName || 'there').trim().split(/\s+/)[0];
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const accountMeta = accountType ? ACCOUNT_TYPE_META[accountType] : null;
  const overviewTitle = accountMeta
    ? `${accountMeta.label} overview`
    : 'Financial overview';

  // Real totals from the transactions API. The list endpoint returns
  // per-currency sums across all of the user's records (not just the first
  // page) plus the total count, so no figure here is ever fabricated.
  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const data = await transactionService.list({ size: 1 });
      setOverview(data);
    } catch (err) {
      setOverviewError(getErrorMessage(err, 'Could not load your figures.'));
      setOverview(null);
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const summaries = overview?.summaries || [];
  const primarySummary =
    summaries.find((item) => item.currency === currency) || summaries[0] || null;
  const otherSummaries = summaries.filter((item) => item !== primarySummary);
  const primaryCurrency = primarySummary?.currency || currency;
  const txCount = overview?.totalElements || 0;

  function askAssistant(text) {
    const prompt = (text ?? aiInput).trim();
    navigate('/chat', { state: prompt ? { prompt } : undefined });
  }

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

          <div className="home-search">
            <Search size={17} className="search-icon" />
            <input type="search" placeholder="Search here..." aria-label="Search" />
          </div>

          <div className="home-topbar-right">
            <span className="badge up">
              <Sparkles size={13} />
              {APP_NAME}
            </span>
          </div>
        </header>

        <div className="home-scroll">
          <div className="home-inner">
            <div className="home-greeting">
              <div>
                <h1>Hello, {firstName}!</h1>
                <p>{greeting}, today is the best day to manage your finances.</p>
              </div>
              <button type="button" className="date-pill">
                <Calendar size={16} />
                This month
                <span className="date-sep">|</span>
                <span className="date-mode">Monthly</span>
                <ChevronDown size={15} />
              </button>
            </div>

            <div className="home-cards">
              {/* AI assistant — a real, working action */}
              <section className="card ai-card">
                <div className="card-head">
                  <span className="card-icon">
                    <Sparkles size={18} />
                  </span>
                  <span className="card-title">AI Assistant</span>
                  <span className="card-tools">
                    <button type="button" className="soft-btn" aria-label="Help">
                      <HelpCircle size={16} />
                    </button>
                  </span>
                </div>

                <h2 className="ai-headline">What can the Assistant help with?</h2>

                <div className="ai-chips">
                  {AI_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      className="ai-chip"
                      onClick={() => setAiInput(chip)}
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                <form
                  className="ai-input"
                  onSubmit={(event) => {
                    event.preventDefault();
                    askAssistant();
                  }}
                >
                  <input
                    value={aiInput}
                    onChange={(event) => setAiInput(event.target.value)}
                    placeholder="Ask anything..."
                    aria-label="Ask the assistant"
                  />
                  <button type="submit" className="ai-send" aria-label="Send">
                    <ArrowUp size={18} strokeWidth={2.4} />
                  </button>
                </form>
              </section>

              {/* Account — real data from the financial profile API */}
              <section className="card">
                <div className="card-head">
                  <span className="card-icon">
                    <Wallet size={18} />
                  </span>
                  <span className="card-title">Account</span>
                </div>

                <dl className="account-facts">
                  <div className="account-fact">
                    <dt>Type</dt>
                    <dd>{accountMeta ? accountMeta.label : '—'}</dd>
                  </div>
                  <div className="account-fact">
                    <dt>Currency</dt>
                    <dd>{currencyLabel(currency)}</dd>
                  </div>
                </dl>

                <button
                  type="button"
                  className="btn btn-ghost btn-sm account-edit"
                  onClick={() => navigate('/settings')}
                >
                  Manage in Settings
                </button>
              </section>

              {/* Overview — real totals from the transactions API */}
              <section className="card home-overview">
                <div className="card-head">
                  <span className="card-icon">
                    <BarChart3 size={18} />
                  </span>
                  <span className="card-title">{overviewTitle}</span>
                </div>

                {overviewLoading ? (
                  <div className="home-overview-loading" aria-busy="true">
                    <div className="skeleton home-skeleton-row" />
                    <div className="skeleton home-skeleton-row" />
                    <div className="skeleton home-skeleton-row" />
                  </div>
                ) : overviewError ? (
                  <div className="state-block home-empty">
                    <p>Could not load your figures.</p>
                    <p className="home-empty-sub">{overviewError}</p>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={loadOverview}
                    >
                      Retry
                    </button>
                  </div>
                ) : !primarySummary ? (
                  <div className="state-block home-empty">
                    <p>No financial data yet.</p>
                    <p className="home-empty-sub">
                      Add your first transaction and {APP_NAME} will surface your
                      income, spending and trends here.
                    </p>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => navigate('/transactions')}
                    >
                      Add transaction
                    </button>
                  </div>
                ) : (
                  <>
                    <dl className="account-facts">
                      <div className="account-fact">
                        <dt>Total income</dt>
                        <dd className="home-overview-value is-income">
                          {formatMoney(primarySummary.totalIncome, primaryCurrency)}
                        </dd>
                      </div>
                      <div className="account-fact">
                        <dt>Total expenses</dt>
                        <dd className="home-overview-value is-expense">
                          {formatMoney(primarySummary.totalExpense, primaryCurrency)}
                        </dd>
                      </div>
                      <div className="account-fact">
                        <dt>Net cash flow</dt>
                        <dd
                          className={`home-overview-value ${
                            Number(primarySummary.netCashFlow) < 0 ? 'is-expense' : 'is-income'
                          }`}
                        >
                          {formatMoney(primarySummary.netCashFlow, primaryCurrency)}
                        </dd>
                      </div>
                      <div className="account-fact">
                        <dt>Transactions</dt>
                        <dd className="home-overview-value">{formatCount(txCount)}</dd>
                      </div>
                    </dl>

                    {otherSummaries.length > 0 ? (
                      <p className="home-overview-note">
                        Other currencies are tracked separately and are never
                        combined into one total.
                      </p>
                    ) : null}

                    <button
                      type="button"
                      className="btn btn-ghost btn-sm account-edit"
                      onClick={() => navigate('/transactions')}
                    >
                      Manage transactions
                    </button>
                  </>
                )}
              </section>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
