import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Menu,
  Pencil,
  Plus,
  Receipt,
  RotateCcw,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';

import Sidebar from '../components/Sidebar';
import TransactionForm from '../components/TransactionForm';
import { Spinner } from '../components/LoadingIndicator';
import { useAuth } from '../context/AuthContext';
import { useFinancialProfile } from '../context/FinancialProfileContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import transactionService from '../services/transactionService';
import {
  APP_NAME,
  PAYMENT_METHOD_LABELS,
  TRANSACTION_PAGE_SIZE,
  TRANSACTION_SORTS,
  TRANSACTION_TYPES,
} from '../utils/constants';
import { formatCount, formatMoney } from '../utils/money';

const EMPTY_FILTERS = {
  search: '',
  transactionType: '',
  categoryId: '',
  paymentMethod: '',
  startDate: '',
  endDate: '',
  sort: 'date_desc',
};

export default function Transactions() {
  const navigate = useNavigate();
  const toast = useToast();
  const { user, logout } = useAuth();
  const { accountType, currency } = useFinancialProfile();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(0);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [categories, setCategories] = useState([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    document.title = `Transactions · ${APP_NAME}`;
  }, []);

  // Debounced search -> filters.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const value = searchInput.trim();
      setPage(0);
      setFilters((prev) => (prev.search === value ? prev : { ...prev, search: value }));
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await transactionService.list({
        ...filters,
        page,
        size: TRANSACTION_PAGE_SIZE,
      });
      setData(result);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load transactions.'));
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  const loadCategories = useCallback(async () => {
    if (!accountType) return;
    try {
      const list = await transactionService.listCategories({ accountType });
      setCategories(list);
    } catch {
      // Categories are non-critical; the form falls back to free text.
    }
  }, [accountType]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const transactions = data?.transactions || [];
  const summaries = data?.summaries || [];
  const totalElements = data?.totalElements || 0;
  const totalPages = data?.totalPages || 0;

  const { primary, others } = useMemo(() => {
    const match = summaries.find((item) => item.currency === currency);
    const first = match || summaries[0] || null;
    return {
      primary: first,
      others: summaries.filter((item) => item !== first),
    };
  }, [summaries, currency]);

  const primaryCurrency = primary?.currency || currency;
  const totalIncome = primary?.totalIncome ?? 0;
  const totalExpense = primary?.totalExpense ?? 0;
  const netCashFlow = primary?.netCashFlow ?? 0;

  const filtersActive =
    filters.transactionType !== '' ||
    filters.categoryId !== '' ||
    filters.paymentMethod !== '' ||
    filters.startDate !== '' ||
    filters.endDate !== '' ||
    filters.search !== '';

  function updateFilter(name, value) {
    setPage(0);
    setFilters((prev) => ({ ...prev, [name]: value }));
  }

  function clearFilters() {
    setSearchInput('');
    setPage(0);
    setFilters(EMPTY_FILTERS);
  }

  function openAdd() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(transaction) {
    setEditing(transaction);
    setFormOpen(true);
  }

  function handleSaved() {
    loadTransactions();
    loadCategories();
  }

  async function handleDelete(transaction) {
    const confirmed = window.confirm(
      `Delete "${transaction.description}"? This cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingId(transaction.transactionId);
    try {
      await transactionService.remove(transaction.transactionId);
      toast.success('Transaction deleted.');
      if (transactions.length === 1 && page > 0) {
        setPage((value) => value - 1);
      } else {
        loadTransactions();
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete the transaction.'));
    } finally {
      setDeletingId(null);
    }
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
            <input
              type="search"
              placeholder="Search transactions by description..."
              aria-label="Search transactions"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
          </div>

          <div className="home-topbar-right">
            <button type="button" className="btn btn-primary btn-sm" onClick={openAdd}>
              <Plus size={16} />
              <span className="tx-add-label">Add transaction</span>
            </button>
          </div>
        </header>

        <div className="home-scroll">
          <div className="home-inner">
            <div className="home-greeting">
              <div>
                <h1>Transactions</h1>
                <p>
                  {accountType === 'BUSINESS' ? 'Business' : 'Personal'} income and
                  expenses{primaryCurrency ? ` · ${primaryCurrency}` : ''}
                </p>
              </div>
            </div>

            {/* Summary — real totals from the API, per currency */}
            <section className="tx-stats">
              <article className="card tx-stat">
                <div className="card-head">
                  <span className="card-icon">
                    <ArrowDownLeft size={18} />
                  </span>
                  <span className="card-title">Total income</span>
                </div>
                <p className="tx-stat-value is-income">
                  {formatMoney(totalIncome, primaryCurrency)}
                </p>
              </article>

              <article className="card tx-stat">
                <div className="card-head">
                  <span className="card-icon">
                    <ArrowUpRight size={18} />
                  </span>
                  <span className="card-title">Total expenses</span>
                </div>
                <p className="tx-stat-value is-expense">
                  {formatMoney(totalExpense, primaryCurrency)}
                </p>
              </article>

              <article className="card tx-stat">
                <div className="card-head">
                  <span className="card-icon">
                    <Wallet size={18} />
                  </span>
                  <span className="card-title">Net cash flow</span>
                </div>
                <p
                  className={`tx-stat-value ${
                    Number(netCashFlow) < 0 ? 'is-expense' : 'is-income'
                  }`}
                >
                  {formatMoney(netCashFlow, primaryCurrency)}
                </p>
              </article>

              <article className="card tx-stat">
                <div className="card-head">
                  <span className="card-icon">
                    <Receipt size={18} />
                  </span>
                  <span className="card-title">Transactions</span>
                </div>
                <p className="tx-stat-value">{formatCount(totalElements)}</p>
              </article>
            </section>

            {others.length > 0 ? (
              <p className="tx-currency-note">
                Other currencies (not combined — no exchange-rate data):
                {others.map((item) => (
                  <span key={item.currency} className="tx-currency-chip">
                    {item.currency}: in {formatMoney(item.totalIncome, item.currency)} ·
                    out {formatMoney(item.totalExpense, item.currency)} · net{' '}
                    {formatMoney(item.netCashFlow, item.currency)}
                  </span>
                ))}
              </p>
            ) : null}

            {/* Filters */}
            <section className="card tx-filters">
              <div className="tx-filter-row">
                <div className="field">
                  <label htmlFor="txf-type">Type</label>
                  <select
                    id="txf-type"
                    value={filters.transactionType}
                    onChange={(event) => updateFilter('transactionType', event.target.value)}
                  >
                    <option value="">All types</option>
                    <option value={TRANSACTION_TYPES.INCOME}>Income</option>
                    <option value={TRANSACTION_TYPES.EXPENSE}>Expense</option>
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="txf-category">Category</label>
                  <select
                    id="txf-category"
                    value={filters.categoryId}
                    onChange={(event) => updateFilter('categoryId', event.target.value)}
                  >
                    <option value="">All categories</option>
                    {categories.map((category) => (
                      <option key={category.categoryId} value={category.categoryId}>
                        {category.categoryName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="txf-payment">Payment method</label>
                  <select
                    id="txf-payment"
                    value={filters.paymentMethod}
                    onChange={(event) => updateFilter('paymentMethod', event.target.value)}
                  >
                    <option value="">All methods</option>
                    {Object.entries(PAYMENT_METHOD_LABELS).map(([code, label]) => (
                      <option key={code} value={code}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="txf-from">From</label>
                  <input
                    id="txf-from"
                    type="date"
                    value={filters.startDate}
                    onChange={(event) => updateFilter('startDate', event.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="txf-to">To</label>
                  <input
                    id="txf-to"
                    type="date"
                    value={filters.endDate}
                    onChange={(event) => updateFilter('endDate', event.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="txf-sort">Sort</label>
                  <select
                    id="txf-sort"
                    value={filters.sort}
                    onChange={(event) => updateFilter('sort', event.target.value)}
                  >
                    {TRANSACTION_SORTS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  className="btn btn-ghost btn-sm tx-clear"
                  onClick={clearFilters}
                  disabled={!filtersActive}
                >
                  <RotateCcw size={15} />
                  Clear
                </button>
              </div>
            </section>

            {/* List */}
            <section className="card tx-list-card">
              {loading ? (
                <div className="tx-skeleton-list">
                  {Array.from({ length: 6 }).map((_, index) => (
                    // eslint-disable-next-line react/no-array-index-key
                    <div key={index} className="skeleton tx-skeleton-row" />
                  ))}
                </div>
              ) : error ? (
                <div className="state-block">
                  <span className="state-icon">
                    <Receipt size={22} />
                  </span>
                  <h3>Could not load transactions</h3>
                  <p>{error}</p>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={loadTransactions}>
                    Retry
                  </button>
                </div>
              ) : transactions.length === 0 ? (
                <div className="state-block">
                  <span className="state-icon">
                    <Receipt size={22} />
                  </span>
                  <h3>{filtersActive ? 'No matching transactions' : 'No transactions yet'}</h3>
                  <p>
                    {filtersActive
                      ? 'Try changing or clearing the filters above.'
                      : `Add your first income or expense and ${APP_NAME} will track it here.`}
                  </p>
                  {filtersActive ? (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
                      Clear filters
                    </button>
                  ) : (
                    <button type="button" className="btn btn-primary btn-sm" onClick={openAdd}>
                      <Plus size={15} />
                      Add transaction
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div className="tx-table" role="table" aria-label="Transactions">
                    <div className="tx-table-head" role="row">
                      <span role="columnheader">Date</span>
                      <span role="columnheader">Description</span>
                      <span role="columnheader">Category</span>
                      <span role="columnheader">Payment</span>
                      <span role="columnheader" className="tx-col-amount">
                        Amount
                      </span>
                      <span role="columnheader" className="tx-col-actions">
                        Actions
                      </span>
                    </div>

                    {transactions.map((transaction) => {
                      const isIncome = transaction.transactionType === TRANSACTION_TYPES.INCOME;
                      return (
                        <div className="tx-row" role="row" key={transaction.transactionId}>
                          <span className="tx-cell tx-cell-date" role="cell">
                            {transaction.transactionDate}
                          </span>
                          <span className="tx-cell tx-cell-desc" role="cell">
                            {transaction.description}
                            {transaction.notes ? (
                              <em className="tx-cell-note">{transaction.notes}</em>
                            ) : null}
                          </span>
                          <span className="tx-cell" role="cell">
                            <span className="tx-category-pill">{transaction.category}</span>
                          </span>
                          <span className="tx-cell tx-cell-muted" role="cell">
                            {PAYMENT_METHOD_LABELS[transaction.paymentMethod] ||
                              transaction.paymentMethod}
                          </span>
                          <span
                            className={`tx-cell tx-col-amount tx-amount ${isIncome ? 'is-income' : 'is-expense'}`}
                            role="cell"
                          >
                            {isIncome ? '+' : '−'}
                            {formatMoney(transaction.amount, transaction.currency)}
                          </span>
                          <span className="tx-cell tx-col-actions tx-actions" role="cell">
                            <button
                              type="button"
                              className="icon-btn icon-btn-xs"
                              onClick={() => openEdit(transaction)}
                              aria-label={`Edit ${transaction.description}`}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn icon-btn-xs tx-delete-btn"
                              onClick={() => handleDelete(transaction)}
                              disabled={deletingId === transaction.transactionId}
                              aria-label={`Delete ${transaction.description}`}
                            >
                              {deletingId === transaction.transactionId ? (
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

                  <div className="tx-pagination">
                    <span className="tx-page-info">
                      Page {totalPages === 0 ? 0 : page + 1} of {totalPages} ·{' '}
                      {formatCount(totalElements)} total
                    </span>
                    <div className="tx-page-buttons">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setPage((value) => Math.max(0, value - 1))}
                        disabled={page <= 0 || loading}
                      >
                        <ChevronLeft size={15} />
                        Prev
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setPage((value) => value + 1)}
                        disabled={page + 1 >= totalPages || loading}
                      >
                        Next
                        <ChevronRight size={15} />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </section>
          </div>
        </div>
      </main>

      <TransactionForm
        open={formOpen}
        transaction={editing}
        categories={categories}
        accountType={accountType}
        defaultCurrency={currency}
        onClose={() => setFormOpen(false)}
        onSaved={handleSaved}
      />
    </div>
  );
}
