import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';

import { Spinner } from './LoadingIndicator';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import transactionService from '../services/transactionService';
import {
  CURRENCIES,
  DEFAULT_CURRENCY,
  PAYMENT_METHODS,
  TRANSACTION_TYPES,
  TRANSACTION_TYPE_META,
} from '../utils/constants';
import { todayIsoDate } from '../utils/money';

const CUSTOM_VALUE = '__custom__';

function buildInitialForm(defaultCurrency, transaction) {
  if (transaction) {
    return {
      transactionType: transaction.transactionType,
      amount: String(transaction.amount ?? ''),
      currency: transaction.currency || defaultCurrency,
      categoryId: transaction.categoryId || CUSTOM_VALUE,
      customCategory: transaction.categoryId ? '' : transaction.category || '',
      description: transaction.description || '',
      paymentMethod: transaction.paymentMethod || 'UPI',
      transactionDate: transaction.transactionDate || todayIsoDate(),
      notes: transaction.notes || '',
    };
  }

  return {
    transactionType: TRANSACTION_TYPES.EXPENSE,
    amount: '',
    currency: defaultCurrency || DEFAULT_CURRENCY,
    categoryId: '',
    customCategory: '',
    description: '',
    paymentMethod: 'UPI',
    transactionDate: todayIsoDate(),
    notes: '',
  };
}

/**
 * Add / edit transaction modal. All amounts are sent as plain numbers and are
 * validated here before hitting the API; the backend re-validates everything.
 */
export default function TransactionForm({
  open,
  transaction,
  categories = [],
  accountType,
  defaultCurrency = DEFAULT_CURRENCY,
  onClose,
  onSaved,
}) {
  const toast = useToast();
  const editing = Boolean(transaction);

  const [form, setForm] = useState(() =>
    buildInitialForm(defaultCurrency, transaction)
  );
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Reset the form whenever the modal opens or the edited record changes.
  useEffect(() => {
    if (open) {
      setForm(buildInitialForm(defaultCurrency, transaction));
      setErrors({});
      setSubmitting(false);
    }
  }, [open, transaction, defaultCurrency]);

  // Close on Escape.
  useEffect(() => {
    if (!open) return undefined;
    function onKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const isCustom = form.categoryId === CUSTOM_VALUE;

  const categoryOptions = useMemo(
    () => categories.filter((c) => c.transactionType === form.transactionType),
    [categories, form.transactionType]
  );

  const accountMetaLabel =
    accountType === 'BUSINESS' ? 'business' : 'personal';

  function setField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  }

  function handleTypeChange(value) {
    setForm((prev) => ({
      ...prev,
      transactionType: value,
      // Category lists are per transaction type, so clear an incompatible pick.
      categoryId:
        prev.categoryId !== CUSTOM_VALUE &&
        !categories.some(
          (c) => c.categoryId === prev.categoryId && c.transactionType === value
        )
          ? ''
          : prev.categoryId,
    }));
  }

  function validate() {
    const next = {};
    const amount = Number(form.amount);

    if (form.amount === '' || Number.isNaN(amount)) {
      next.amount = 'Amount is required.';
    } else if (amount <= 0) {
      next.amount = 'Amount must be greater than zero.';
    }

    if (!form.currency) {
      next.currency = 'Currency is required.';
    }

    if (isCustom) {
      if (!form.customCategory.trim()) {
        next.categoryId = 'Enter a category name.';
      }
    } else if (!form.categoryId) {
      next.categoryId = 'Please choose a category.';
    }

    if (!form.description.trim()) {
      next.description = 'Description is required.';
    }

    if (!form.paymentMethod) {
      next.paymentMethod = 'Payment method is required.';
    }

    if (!form.transactionDate) {
      next.transactionDate = 'Transaction date is required.';
    }

    return next;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;

    const validation = validate();
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    setSubmitting(true);

    try {
      let categoryId = isCustom ? '' : form.categoryId;
      let freeCategory = null;

      // A new custom category is created first, then linked to the transaction.
      if (isCustom) {
        const name = form.customCategory.trim();
        try {
          const created = await transactionService.createCategory({
            accountType,
            transactionType: form.transactionType,
            categoryName: name,
          });
          categoryId = created.categoryId;
        } catch (error) {
          // 409: the category already exists — reuse it by name instead.
          categoryId = '';
          freeCategory = name;
        }
      }

      const payload = {
        transactionType: form.transactionType,
        amount: Number(form.amount),
        currency: form.currency,
        description: form.description.trim(),
        paymentMethod: form.paymentMethod,
        transactionDate: form.transactionDate,
      };

      if (form.notes.trim()) {
        payload.notes = form.notes.trim();
      }

      if (categoryId) {
        payload.categoryId = categoryId;
      } else {
        payload.category = freeCategory || form.customCategory.trim();
      }

      if (editing) {
        await transactionService.update(transaction.transactionId, payload);
      } else {
        await transactionService.create(payload);
      }

      toast.success(editing ? 'Transaction updated.' : 'Transaction added.');
      onSaved();
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not save the transaction.'));
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) return null;

  return (
    <div
      className="modal-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="modal tx-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tx-form-title"
      >
        <header className="modal-head">
          <h2 id="tx-form-title">
            {editing ? 'Edit transaction' : 'Add transaction'}
          </h2>
          <button
            type="button"
            className="icon-btn icon-btn-xs"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </header>

        <form className="modal-body tx-form" onSubmit={handleSubmit} noValidate>
          <div className="tx-type-toggle" role="radiogroup" aria-label="Transaction type">
            {[TRANSACTION_TYPES.EXPENSE, TRANSACTION_TYPES.INCOME].map((type) => (
              <button
                key={type}
                type="button"
                role="radio"
                aria-checked={form.transactionType === type}
                className={[
                  'tx-type-option',
                  `is-${type.toLowerCase()}`,
                  form.transactionType === type ? 'is-active' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => handleTypeChange(type)}
              >
                {TRANSACTION_TYPE_META[type].label}
              </button>
            ))}
          </div>

          <div className="tx-form-grid">
            <div className={`field ${errors.amount ? 'has-error' : ''}`}>
              <label htmlFor="tx-amount">Amount</label>
              <input
                id="tx-amount"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={form.amount}
                onChange={(event) => setField('amount', event.target.value)}
              />
              {errors.amount ? <span className="field-error">{errors.amount}</span> : null}
            </div>

            <div className={`field ${errors.currency ? 'has-error' : ''}`}>
              <label htmlFor="tx-currency">Currency</label>
              <select
                id="tx-currency"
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

            <div className={`field tx-field-wide ${errors.categoryId ? 'has-error' : ''}`}>
              <label htmlFor="tx-category">Category</label>
              <select
                id="tx-category"
                value={form.categoryId}
                onChange={(event) => setField('categoryId', event.target.value)}
              >
                <option value="">Select a category…</option>
                {categoryOptions.map((category) => (
                  <option key={category.categoryId} value={category.categoryId}>
                    {category.categoryName}
                    {category.system ? '' : ' (custom)'}
                  </option>
                ))}
                <option value={CUSTOM_VALUE}>＋ Add a new category…</option>
              </select>

              {isCustom ? (
                <input
                  className="tx-custom-category"
                  type="text"
                  placeholder={`New ${accountMetaLabel} category name`}
                  value={form.customCategory}
                  onChange={(event) => setField('customCategory', event.target.value)}
                />
              ) : null}

              {errors.categoryId ? (
                <span className="field-error">{errors.categoryId}</span>
              ) : null}
            </div>

            <div className={`field tx-field-wide ${errors.description ? 'has-error' : ''}`}>
              <label htmlFor="tx-description">Description</label>
              <input
                id="tx-description"
                type="text"
                maxLength={255}
                placeholder="e.g. Grocery shopping"
                value={form.description}
                onChange={(event) => setField('description', event.target.value)}
              />
              {errors.description ? (
                <span className="field-error">{errors.description}</span>
              ) : null}
            </div>

            <div className={`field ${errors.paymentMethod ? 'has-error' : ''}`}>
              <label htmlFor="tx-payment">Payment method</label>
              <select
                id="tx-payment"
                value={form.paymentMethod}
                onChange={(event) => setField('paymentMethod', event.target.value)}
              >
                {PAYMENT_METHODS.map((method) => (
                  <option key={method.code} value={method.code}>
                    {method.label}
                  </option>
                ))}
              </select>
              {errors.paymentMethod ? (
                <span className="field-error">{errors.paymentMethod}</span>
              ) : null}
            </div>

            <div className={`field ${errors.transactionDate ? 'has-error' : ''}`}>
              <label htmlFor="tx-date">Transaction date</label>
              <input
                id="tx-date"
                type="date"
                value={form.transactionDate}
                onChange={(event) => setField('transactionDate', event.target.value)}
              />
              {errors.transactionDate ? (
                <span className="field-error">{errors.transactionDate}</span>
              ) : null}
            </div>

            <div className="field tx-field-wide">
              <label htmlFor="tx-notes">Notes (optional)</label>
              <textarea
                id="tx-notes"
                rows={2}
                maxLength={1000}
                placeholder="Add any extra detail"
                value={form.notes}
                onChange={(event) => setField('notes', event.target.value)}
              />
            </div>
          </div>

          <footer className="modal-foot">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? <Spinner size={15} /> : null}
              {submitting
                ? 'Saving…'
                : editing
                  ? 'Save changes'
                  : 'Add transaction'}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
