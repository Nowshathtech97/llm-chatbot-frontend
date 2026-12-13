import { useCallback, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import {
  BadgeDollarSign,
  Building2,
  FileText,
  Menu,
  Pencil,
  Plus,
  Receipt,
  Trash2,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';

import Sidebar from '../components/Sidebar';
import Modal from '../components/Modal';
import { Spinner } from '../components/LoadingIndicator';
import { useAuth } from '../context/AuthContext';
import { useFinancialProfile } from '../context/FinancialProfileContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import businessService from '../services/businessService';
import {
  ACCOUNT_TYPES,
  APP_NAME,
  CURRENCIES,
  DEFAULT_CURRENCY,
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
} from '../utils/constants';
import { formatCount, formatMoney, todayIsoDate } from '../utils/money';

const TABS = [
  { value: 'overview', label: 'Overview' },
  { value: 'invoices', label: 'Invoices' },
  { value: 'customers', label: 'Customers' },
  { value: 'bills', label: 'Bills' },
  { value: 'suppliers', label: 'Suppliers' },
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

function docTone(status) {
  switch (status) {
    case 'PAID':
      return 'is-ok';
    case 'PARTIALLY_PAID':
    case 'ISSUED':
      return 'is-info';
    case 'OVERDUE':
      return 'is-danger';
    case 'UNPAID':
      return 'is-warn';
    default:
      return 'is-muted';
  }
}

function emptyInvoiceItem() {
  return {
    description: '',
    quantity: '1',
    unitPrice: '',
    discount: '0',
    taxPercent: '0',
  };
}

/* ------------------------------------------------------------------ */
/* Customers + suppliers share the same field shape.                  */
/* ------------------------------------------------------------------ */

function buildPartyForm(party) {
  return {
    name: party?.name || '',
    companyName: party?.companyName || '',
    email: party?.email || '',
    phone: party?.phone || '',
    billingAddress: party?.billingAddress || '',
    taxIdentifier: party?.taxIdentifier || '',
    notes: party?.notes || '',
  };
}

function PartyForm({ open, title, party, onClose, onSubmit }) {
  const [form, setForm] = useState(() => buildPartyForm(party));
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(buildPartyForm(party));
      setError(null);
      setSubmitting(false);
    }
  }, [open, party]);

  function setField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.name.trim()) {
      setError('Name is required.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({
        name: form.name.trim(),
        companyName: form.companyName.trim() || null,
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        billingAddress: form.billingAddress.trim() || null,
        taxIdentifier: form.taxIdentifier.trim() || null,
        notes: form.notes.trim() || null,
      });
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} title={title} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="tx-form-grid">
          <div className="field">
            <label htmlFor="pt-name">Name</label>
            <input
              id="pt-name"
              value={form.name}
              onChange={(event) => setField('name', event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="pt-company">Company</label>
            <input
              id="pt-company"
              value={form.companyName}
              onChange={(event) => setField('companyName', event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="pt-email">Email</label>
            <input
              id="pt-email"
              type="email"
              value={form.email}
              onChange={(event) => setField('email', event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="pt-phone">Phone</label>
            <input
              id="pt-phone"
              value={form.phone}
              onChange={(event) => setField('phone', event.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="pt-tax">Tax identifier</label>
            <input
              id="pt-tax"
              value={form.taxIdentifier}
              onChange={(event) => setField('taxIdentifier', event.target.value)}
            />
          </div>
          <div className="field tx-field-wide">
            <label htmlFor="pt-address">Billing address</label>
            <input
              id="pt-address"
              value={form.billingAddress}
              onChange={(event) => setField('billingAddress', event.target.value)}
            />
          </div>
          <div className="field tx-field-wide">
            <label htmlFor="pt-notes">Notes</label>
            <input
              id="pt-notes"
              value={form.notes}
              onChange={(event) => setField('notes', event.target.value)}
            />
          </div>
        </div>

        {error ? <p className="p5-error">{error}</p> : null}

        <div className="modal-foot" style={{ marginTop: 16 }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? <Spinner size={16} /> : null}
            Save
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Invoice form (with line items)                                     */
/* ------------------------------------------------------------------ */

function buildInvoiceForm(invoice, defaultCurrency) {
  if (invoice) {
    return {
      customerId: invoice.customerId || '',
      invoiceNumber: invoice.invoiceNumber || '',
      invoiceDate: invoice.invoiceDate || todayIsoDate(),
      dueDate: invoice.dueDate || todayIsoDate(),
      currency: invoice.currency || defaultCurrency,
      paymentTerms: invoice.paymentTerms || '',
      notes: invoice.notes || '',
      items: (invoice.items || []).map((item) => ({
        description: item.description || '',
        quantity: String(item.quantity ?? '1'),
        unitPrice: String(item.unitPrice ?? ''),
        discount: String(item.discount ?? '0'),
        taxPercent: String(item.taxPercent ?? '0'),
      })),
    };
  }
  return {
    customerId: '',
    invoiceNumber: '',
    invoiceDate: todayIsoDate(),
    dueDate: todayIsoDate(),
    currency: defaultCurrency || DEFAULT_CURRENCY,
    paymentTerms: '',
    notes: '',
    items: [emptyInvoiceItem()],
  };
}

function InvoiceForm({ open, invoice, customers, defaultCurrency, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(() => buildInvoiceForm(invoice, defaultCurrency));
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(buildInvoiceForm(invoice, defaultCurrency));
      setError(null);
      setSubmitting(false);
    }
  }, [open, invoice, defaultCurrency]);

  function setField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function setItem(index, name, value) {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index ? { ...item, [name]: value } : item
      ),
    }));
  }

  function addItem() {
    setForm((prev) => ({ ...prev, items: [...prev.items, emptyInvoiceItem()] }));
  }

  function removeItem(index) {
    setForm((prev) => ({
      ...prev,
      items: prev.items.length > 1 ? prev.items.filter((_, i) => i !== index) : prev.items,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.customerId) {
      setError('Select a customer.');
      return;
    }
    if (!form.invoiceNumber.trim()) {
      setError('Invoice number is required.');
      return;
    }
    const items = form.items.filter((item) => item.description.trim());
    if (items.length === 0) {
      setError('Add at least one line item with a description.');
      return;
    }

    const payload = {
      customerId: form.customerId,
      invoiceNumber: form.invoiceNumber.trim(),
      invoiceDate: form.invoiceDate,
      dueDate: form.dueDate,
      currency: form.currency,
      paymentTerms: form.paymentTerms.trim() || null,
      notes: form.notes.trim() || null,
      items: items.map((item) => ({
        description: item.description.trim(),
        quantity: item.quantity === '' ? 1 : Number(item.quantity),
        unitPrice: item.unitPrice === '' ? 0 : Number(item.unitPrice),
        discount: item.discount === '' ? 0 : Number(item.discount),
        taxPercent: item.taxPercent === '' ? 0 : Number(item.taxPercent),
      })),
    };

    setSubmitting(true);
    try {
      if (invoice) {
        await businessService.updateInvoice(invoice.invoiceId, payload);
        toast.success('Invoice updated.');
      } else {
        await businessService.createInvoice(payload);
        toast.success('Invoice created.');
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save the invoice.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} title={invoice ? 'Edit invoice' : 'New invoice'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="tx-form-grid">
          <div className="field">
            <label htmlFor="inv-customer">Customer</label>
            <select
              id="inv-customer"
              value={form.customerId}
              onChange={(event) => setField('customerId', event.target.value)}
            >
              <option value="">Select a customer</option>
              {customers.map((customer) => (
                <option key={customer.customerId} value={customer.customerId}>
                  {customer.name}
                  {customer.companyName ? ` · ${customer.companyName}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="inv-number">Invoice number</label>
            <input
              id="inv-number"
              value={form.invoiceNumber}
              onChange={(event) => setField('invoiceNumber', event.target.value)}
              placeholder="e.g. INV-0001"
            />
          </div>

          <div className="field">
            <label htmlFor="inv-date">Invoice date</label>
            <input
              id="inv-date"
              type="date"
              value={form.invoiceDate}
              onChange={(event) => setField('invoiceDate', event.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="inv-due">Due date</label>
            <input
              id="inv-due"
              type="date"
              value={form.dueDate}
              onChange={(event) => setField('dueDate', event.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="inv-currency">Currency</label>
            <select
              id="inv-currency"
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

          <div className="field">
            <label htmlFor="inv-terms">Payment terms</label>
            <input
              id="inv-terms"
              value={form.paymentTerms}
              onChange={(event) => setField('paymentTerms', event.target.value)}
              placeholder="e.g. Net 30"
            />
          </div>
        </div>

        <div className="p5-panel" style={{ marginTop: 16 }}>
          <div className="p5-panel-head">
            <h3>Line items</h3>
            <button type="button" className="btn btn-ghost btn-sm" onClick={addItem}>
              <Plus size={15} />
              Add line
            </button>
          </div>

          {form.items.map((item, index) => (
            // eslint-disable-next-line react/no-array-index-key
            <div className="p5-inline-form" key={index} style={{ marginBottom: 10 }}>
              <div className="field">
                <label htmlFor={`item-desc-${index}`}>Description</label>
                <input
                  id={`item-desc-${index}`}
                  value={item.description}
                  onChange={(event) => setItem(index, 'description', event.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor={`item-qty-${index}`}>Qty</label>
                <input
                  id={`item-qty-${index}`}
                  type="number"
                  step="any"
                  value={item.quantity}
                  onChange={(event) => setItem(index, 'quantity', event.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor={`item-price-${index}`}>Unit price</label>
                <input
                  id={`item-price-${index}`}
                  type="number"
                  step="0.01"
                  value={item.unitPrice}
                  onChange={(event) => setItem(index, 'unitPrice', event.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor={`item-disc-${index}`}>Discount</label>
                <input
                  id={`item-disc-${index}`}
                  type="number"
                  step="0.01"
                  value={item.discount}
                  onChange={(event) => setItem(index, 'discount', event.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor={`item-tax-${index}`}>Tax %</label>
                <input
                  id={`item-tax-${index}`}
                  type="number"
                  step="0.01"
                  value={item.taxPercent}
                  onChange={(event) => setItem(index, 'taxPercent', event.target.value)}
                />
              </div>
              <button
                type="button"
                className="icon-btn icon-btn-xs tx-delete-btn"
                onClick={() => removeItem(index)}
                aria-label="Remove line"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>

        <div className="field tx-field-wide">
          <label htmlFor="inv-notes">Notes</label>
          <input
            id="inv-notes"
            value={form.notes}
            onChange={(event) => setField('notes', event.target.value)}
          />
        </div>

        {error ? <p className="p5-error">{error}</p> : null}

        <div className="modal-foot" style={{ marginTop: 16 }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? <Spinner size={16} /> : null}
            {invoice ? 'Save changes' : 'Create invoice'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Document detail (invoice receipts / bill payments)                 */
/* ------------------------------------------------------------------ */

function DocumentDetail({ open, title, payments, currency, onClose, onAdd, onDelete }) {
  const [form, setForm] = useState({
    amount: '',
    paymentDate: todayIsoDate(),
    paymentMethod: 'UPI',
    reference: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (open) {
      setForm({
        amount: '',
        paymentDate: todayIsoDate(),
        paymentMethod: 'UPI',
        reference: '',
      });
      setError(null);
    }
  }, [open]);

  async function handleAdd(event) {
    event.preventDefault();
    const amount = Number(form.amount);
    if (!(amount > 0)) {
      setError('Enter an amount greater than zero.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onAdd({
        amount,
        paymentDate: form.paymentDate,
        paymentMethod: form.paymentMethod,
        reference: form.reference.trim() || null,
      });
      setForm((prev) => ({ ...prev, amount: '', reference: '' }));
    } catch (err) {
      setError(getErrorMessage(err, 'Could not record the payment.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} title={title} onClose={onClose}>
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
                <button
                  type="button"
                  className="icon-btn icon-btn-xs tx-delete-btn"
                  onClick={() => onDelete(payment.paymentId)}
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

      <form className="p5-inline-form" onSubmit={handleAdd}>
        <div className="field">
          <label htmlFor="doc-amount">Amount</label>
          <input
            id="doc-amount"
            type="number"
            min="0"
            step="0.01"
            value={form.amount}
            onChange={(event) => setForm((prev) => ({ ...prev, amount: event.target.value }))}
          />
        </div>
        <div className="field">
          <label htmlFor="doc-date">Date</label>
          <input
            id="doc-date"
            type="date"
            value={form.paymentDate}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, paymentDate: event.target.value }))
            }
          />
        </div>
        <div className="field">
          <label htmlFor="doc-method">Method</label>
          <select
            id="doc-method"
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

      {error ? <p className="p5-error">{error}</p> : null}
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Bill form                                                          */
/* ------------------------------------------------------------------ */

function buildBillForm(bill, defaultCurrency) {
  if (bill) {
    return {
      supplierId: bill.supplierId || '',
      billNumber: bill.billNumber || '',
      billDate: bill.billDate || todayIsoDate(),
      dueDate: bill.dueDate || todayIsoDate(),
      amount: String(bill.amount ?? ''),
      currency: bill.currency || defaultCurrency,
      category: bill.category || '',
      notes: bill.notes || '',
    };
  }
  return {
    supplierId: '',
    billNumber: '',
    billDate: todayIsoDate(),
    dueDate: todayIsoDate(),
    amount: '',
    currency: defaultCurrency || DEFAULT_CURRENCY,
    category: '',
    notes: '',
  };
}

function BillForm({ open, bill, suppliers, defaultCurrency, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(() => buildBillForm(bill, defaultCurrency));
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(buildBillForm(bill, defaultCurrency));
      setError(null);
      setSubmitting(false);
    }
  }, [open, bill, defaultCurrency]);

  function setField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.supplierId) {
      setError('Select a supplier.');
      return;
    }
    if (!form.billNumber.trim()) {
      setError('Bill number is required.');
      return;
    }
    const amount = Number(form.amount);
    if (form.amount === '' || Number.isNaN(amount) || amount <= 0) {
      setError('Enter an amount greater than zero.');
      return;
    }

    const payload = {
      supplierId: form.supplierId,
      billNumber: form.billNumber.trim(),
      billDate: form.billDate,
      dueDate: form.dueDate,
      amount,
      currency: form.currency,
      category: form.category.trim() || null,
      notes: form.notes.trim() || null,
    };

    setSubmitting(true);
    try {
      if (bill) {
        await businessService.updateBill(bill.billId, payload);
        toast.success('Bill updated.');
      } else {
        await businessService.createBill(payload);
        toast.success('Bill created.');
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save the bill.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open={open} title={bill ? 'Edit bill' : 'New bill'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="tx-form-grid">
          <div className="field">
            <label htmlFor="bill-supplier">Supplier</label>
            <select
              id="bill-supplier"
              value={form.supplierId}
              onChange={(event) => setField('supplierId', event.target.value)}
            >
              <option value="">Select a supplier</option>
              {suppliers.map((supplier) => (
                <option key={supplier.supplierId} value={supplier.supplierId}>
                  {supplier.name}
                  {supplier.companyName ? ` · ${supplier.companyName}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="bill-number">Bill number</label>
            <input
              id="bill-number"
              value={form.billNumber}
              onChange={(event) => setField('billNumber', event.target.value)}
              placeholder="e.g. BILL-0001"
            />
          </div>

          <div className="field">
            <label htmlFor="bill-date">Bill date</label>
            <input
              id="bill-date"
              type="date"
              value={form.billDate}
              onChange={(event) => setField('billDate', event.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="bill-due">Due date</label>
            <input
              id="bill-due"
              type="date"
              value={form.dueDate}
              onChange={(event) => setField('dueDate', event.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="bill-amount">Amount</label>
            <input
              id="bill-amount"
              type="number"
              min="0"
              step="0.01"
              value={form.amount}
              onChange={(event) => setField('amount', event.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="bill-currency">Currency</label>
            <select
              id="bill-currency"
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

          <div className="field">
            <label htmlFor="bill-category">Category</label>
            <input
              id="bill-category"
              value={form.category}
              onChange={(event) => setField('category', event.target.value)}
              placeholder="Optional"
            />
          </div>

          <div className="field tx-field-wide">
            <label htmlFor="bill-notes">Notes</label>
            <input
              id="bill-notes"
              value={form.notes}
              onChange={(event) => setField('notes', event.target.value)}
            />
          </div>
        </div>

        {error ? <p className="p5-error">{error}</p> : null}

        <div className="modal-foot" style={{ marginTop: 16 }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? <Spinner size={16} /> : null}
            {bill ? 'Save changes' : 'Create bill'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Main page                                                          */
/* ------------------------------------------------------------------ */

export default function Business() {
  const { accountType, loading: profileLoading } = useFinancialProfile();

  if (profileLoading) {
    return <main className="page-content"><Spinner /></main>;
  }
  if (accountType !== ACCOUNT_TYPES.BUSINESS) {
    return <Navigate to="/" replace />;
  }

  return <BusinessWorkspace />;
}

function BusinessWorkspace() {
  const { user, logout } = useAuth();
  const { currency } = useFinancialProfile();
  const toast = useToast();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [tab, setTab] = useState('overview');

  const [receivables, setReceivables] = useState(null);
  const [payables, setPayables] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [bills, setBills] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const [invoiceFormOpen, setInvoiceFormOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [invoiceDetail, setInvoiceDetail] = useState(null);
  const [invoicePayments, setInvoicePayments] = useState([]);

  const [partyForm, setPartyForm] = useState(null); // { kind: 'customer'|'supplier', party }
  const [billFormOpen, setBillFormOpen] = useState(false);
  const [editingBill, setEditingBill] = useState(null);
  const [billDetail, setBillDetail] = useState(null);
  const [billPayments, setBillPayments] = useState([]);

  useEffect(() => {
    document.title = `Business · ${APP_NAME}`;
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [
        receivablesData,
        payablesData,
        invoicesData,
        customersData,
        billsData,
        suppliersData,
      ] = await Promise.all([
        businessService.getReceivables(),
        businessService.getPayables(),
        businessService.listInvoices(),
        businessService.listCustomers(),
        businessService.listBills(),
        businessService.listSuppliers(),
      ]);
      setReceivables(receivablesData);
      setPayables(payablesData);
      setInvoices(invoicesData || []);
      setCustomers(customersData || []);
      setBills(billsData || []);
      setSuppliers(suppliersData || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load your business data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function openInvoiceDetail(invoice) {
    setInvoiceDetail(invoice);
    try {
      const payments = await businessService.listInvoicePayments(invoice.invoiceId);
      setInvoicePayments(payments || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not load receipts.'));
    }
  }

  async function openBillDetail(bill) {
    setBillDetail(bill);
    try {
      const payments = await businessService.listBillPayments(bill.billId);
      setBillPayments(payments || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not load payments.'));
    }
  }

  async function refreshInvoiceDetail() {
    if (!invoiceDetail) return;
    try {
      const payments = await businessService.listInvoicePayments(invoiceDetail.invoiceId);
      setInvoicePayments(payments || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not refresh receipts.'));
    }
  }

  async function refreshBillDetail() {
    if (!billDetail) return;
    try {
      const payments = await businessService.listBillPayments(billDetail.billId);
      setBillPayments(payments || []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not refresh payments.'));
    }
  }

  async function issueInvoice(invoice) {
    try {
      await businessService.issueInvoice(invoice.invoiceId);
      toast.success('Invoice issued.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not issue the invoice.'));
    }
  }

  async function cancelInvoice(invoice) {
    if (!window.confirm('Cancel this invoice? Any recognised revenue is reversed.')) return;
    try {
      await businessService.cancelInvoice(invoice.invoiceId);
      toast.success('Invoice cancelled.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not cancel the invoice.'));
    }
  }

  async function deleteInvoice(invoice) {
    if (!window.confirm('Delete this invoice and its receipts?')) return;
    setDeletingId(invoice.invoiceId);
    try {
      await businessService.removeInvoice(invoice.invoiceId);
      toast.success('Invoice deleted.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete the invoice.'));
    } finally {
      setDeletingId(null);
    }
  }

  async function deleteCustomer(customer) {
    if (!window.confirm(`Delete "${customer.name}"?`)) return;
    setDeletingId(customer.customerId);
    try {
      await businessService.removeCustomer(customer.customerId);
      toast.success('Customer deleted.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete the customer.'));
    } finally {
      setDeletingId(null);
    }
  }

  async function deleteSupplier(supplier) {
    if (!window.confirm(`Delete "${supplier.name}"?`)) return;
    setDeletingId(supplier.supplierId);
    try {
      await businessService.removeSupplier(supplier.supplierId);
      toast.success('Supplier deleted.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete the supplier.'));
    } finally {
      setDeletingId(null);
    }
  }

  async function deleteBill(bill) {
    if (!window.confirm('Delete this bill and its payments?')) return;
    setDeletingId(bill.billId);
    try {
      await businessService.removeBill(bill.billId);
      toast.success('Bill deleted.');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete the bill.'));
    } finally {
      setDeletingId(null);
    }
  }

  const currencyCode = currency || DEFAULT_CURRENCY;
  const busy = loading;

  function renderOverview() {
    const ss = receivables?.upcomingInvoices || [];
    const overdueInvoices = receivables?.overdueInvoices || [];
    const overdueBills = payables?.overdueBills || [];
    const upcomingBills = payables?.upcomingBills || [];

    return (
      <>
        <section className="p5-stats">
          <article className="card p5-stat">
            <div className="card-head">
              <span className="card-icon">
                <BadgeDollarSign size={18} />
              </span>
              <span className="card-title">Total invoiced</span>
            </div>
            <p className="p5-stat-value">
              {formatMoney(receivables?.totalInvoiced ?? 0, receivables?.currency || currencyCode)}
            </p>
            <span className="p5-stat-sub">
              {formatCount(receivables?.invoiceCount ?? 0)} invoices
            </span>
          </article>

          <article className="card p5-stat">
            <div className="card-head">
              <span className="card-icon">
                <Wallet size={18} />
              </span>
              <span className="card-title">Outstanding receivable</span>
            </div>
            <p className="p5-stat-value is-positive">
              {formatMoney(receivables?.totalOutstanding ?? 0, receivables?.currency || currencyCode)}
            </p>
            <span className="p5-stat-sub">
              {formatCount(receivables?.overdueCount ?? 0)} overdue ·{' '}
              {formatMoney(receivables?.overdueAmount ?? 0, receivables?.currency || currencyCode)}
            </span>
          </article>

          <article className="card p5-stat">
            <div className="card-head">
              <span className="card-icon">
                <Wallet size={18} />
              </span>
              <span className="card-title">Outstanding payable</span>
            </div>
            <p className="p5-stat-value is-negative">
              {formatMoney(payables?.totalOutstanding ?? 0, payables?.currency || currencyCode)}
            </p>
            <span className="p5-stat-sub">
              {formatCount(payables?.overdueCount ?? 0)} overdue ·{' '}
              {formatMoney(payables?.overdueAmount ?? 0, payables?.currency || currencyCode)}
            </span>
          </article>

          <article className="card p5-stat">
            <div className="card-head">
              <span className="card-icon">
                <Receipt size={18} />
              </span>
              <span className="card-title">Total collected</span>
            </div>
            <p className="p5-stat-value">
              {formatMoney(receivables?.totalCollected ?? 0, receivables?.currency || currencyCode)}
            </p>
            <span className="p5-stat-sub">
              Total paid to suppliers{' '}
              {formatMoney(payables?.totalPaid ?? 0, payables?.currency || currencyCode)}
            </span>
          </article>
        </section>

        <div className="p5-grid-2">
          <section className="card p5-section">
            <div className="p5-panel-head">
              <h3>Invoices needing attention</h3>
            </div>
            {overdueInvoices.length === 0 && ss.length === 0 ? (
              <p className="p5-muted">No overdue or upcoming invoices.</p>
            ) : (
              <ul className="p5-list">
                {[...overdueInvoices, ...ss].slice(0, 8).map((invoice) => (
                  <li key={invoice.invoiceId} className="p5-list-row">
                    <span className="p5-list-main">
                      <span className="p5-list-title">
                        {invoice.invoiceNumber} · {invoice.customerName}
                      </span>
                      <span className="p5-list-sub">Due {invoice.dueDate}</span>
                    </span>
                    <span className={cx('p5-badge', docTone(invoice.status))}>
                      {titleCase(invoice.status)}
                    </span>
                    <span className="p5-list-amount">
                      {formatMoney(invoice.balanceDue, invoice.currency || currencyCode)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card p5-section">
            <div className="p5-panel-head">
              <h3>Bills needing attention</h3>
            </div>
            {overdueBills.length === 0 && upcomingBills.length === 0 ? (
              <p className="p5-muted">No overdue or upcoming bills.</p>
            ) : (
              <ul className="p5-list">
                {[...overdueBills, ...upcomingBills].slice(0, 8).map((bill) => (
                  <li key={bill.billId} className="p5-list-row">
                    <span className="p5-list-main">
                      <span className="p5-list-title">
                        {bill.billNumber} · {bill.supplierName}
                      </span>
                      <span className="p5-list-sub">Due {bill.dueDate}</span>
                    </span>
                    <span className={cx('p5-badge', docTone(bill.status))}>
                      {titleCase(bill.status)}
                    </span>
                    <span className="p5-list-amount">
                      {formatMoney(bill.balanceDue, bill.currency || currencyCode)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </>
    );
  }

  function renderInvoices() {
    return (
      <section className="card p5-section">
        <div className="p5-toolbar">
          <h2>Invoices</h2>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              setEditingInvoice(null);
              setInvoiceFormOpen(true);
            }}
          >
            <Plus size={15} />
            New invoice
          </button>
        </div>

        {invoices.length === 0 ? (
          <div className="state-block">
            <span className="state-icon">
              <FileText size={22} />
            </span>
            <h3>No invoices yet</h3>
            <p>Create a draft invoice, then issue it to recognise the revenue.</p>
          </div>
        ) : (
          <div className="p5-table" style={{ '--p5-cols': 'minmax(0, 1.4fr) 1fr 1fr 1fr 96px 168px' }}>
            <div className="p5-table-head">
              <span>Invoice</span>
              <span>Date</span>
              <span>Total</span>
              <span>Balance</span>
              <span>Status</span>
              <span className="p5-col-actions">Actions</span>
            </div>
            {invoices.map((invoice) => (
              <div className="p5-row" key={invoice.invoiceId}>
                <span className="p5-cell p5-cell-title">
                  {invoice.invoiceNumber}
                  <span className="p5-cell-sub">
                    {invoice.customerName || '—'} · due {invoice.dueDate}
                  </span>
                </span>
                <span className="p5-cell p5-cell-muted">{invoice.invoiceDate}</span>
                <span className="p5-cell">
                  {formatMoney(invoice.totalAmount, invoice.currency || currencyCode)}
                </span>
                <span className="p5-cell p5-col-amount">
                  {formatMoney(invoice.balanceDue, invoice.currency || currencyCode)}
                </span>
                <span className="p5-cell">
                  <span className={cx('p5-badge', docTone(invoice.status))}>
                    {titleCase(invoice.status)}
                  </span>
                </span>
                <span className="p5-cell p5-col-actions p5-actions">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => openInvoiceDetail(invoice)}
                  >
                    Payments
                  </button>
                  {invoice.status === 'DRAFT' ? (
                    <>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setEditingInvoice(invoice);
                          setInvoiceFormOpen(true);
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => issueInvoice(invoice)}
                      >
                        Issue
                      </button>
                    </>
                  ) : null}
                  {invoice.status === 'ISSUED' || invoice.status === 'PARTIALLY_PAID' ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => cancelInvoice(invoice)}
                    >
                      Cancel
                    </button>
                  ) : null}
                  {invoice.status === 'DRAFT' ? (
                    <button
                      type="button"
                      className="icon-btn icon-btn-xs tx-delete-btn"
                      onClick={() => deleteInvoice(invoice)}
                      disabled={deletingId === invoice.invoiceId}
                      aria-label="Delete invoice"
                    >
                      {deletingId === invoice.invoiceId ? (
                        <Spinner size={14} />
                      ) : (
                        <Trash2 size={15} />
                      )}
                    </button>
                  ) : null}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  function renderCustomers() {
    return (
      <section className="card p5-section">
        <div className="p5-toolbar">
          <h2>Customers</h2>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setPartyForm({ kind: 'customer', party: null })}
          >
            <Plus size={15} />
            Add customer
          </button>
        </div>

        {customers.length === 0 ? (
          <div className="state-block">
            <span className="state-icon">
              <Users size={22} />
            </span>
            <h3>No customers yet</h3>
            <p>Add a customer to start raising invoices.</p>
          </div>
        ) : (
          <div className="p5-table" style={{ '--p5-cols': 'minmax(0, 1.4fr) 1fr 1fr 120px' }}>
            <div className="p5-table-head">
              <span>Customer</span>
              <span>Contact</span>
              <span>Tax ID</span>
              <span className="p5-col-actions">Actions</span>
            </div>
            {customers.map((customer) => (
              <div className="p5-row" key={customer.customerId}>
                <span className="p5-cell p5-cell-title">
                  {customer.name}
                  <span className="p5-cell-sub">{customer.companyName || '—'}</span>
                </span>
                <span className="p5-cell p5-cell-muted">
                  {customer.email || customer.phone || '—'}
                </span>
                <span className="p5-cell p5-cell-muted">{customer.taxIdentifier || '—'}</span>
                <span className="p5-cell p5-col-actions p5-actions">
                  <button
                    type="button"
                    className="icon-btn icon-btn-xs"
                    onClick={() => setPartyForm({ kind: 'customer', party: customer })}
                    aria-label={`Edit ${customer.name}`}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn-xs tx-delete-btn"
                    onClick={() => deleteCustomer(customer)}
                    disabled={deletingId === customer.customerId}
                    aria-label={`Delete ${customer.name}`}
                  >
                    {deletingId === customer.customerId ? (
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
    );
  }

  function renderSuppliers() {
    return (
      <section className="card p5-section">
        <div className="p5-toolbar">
          <h2>Suppliers</h2>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setPartyForm({ kind: 'supplier', party: null })}
          >
            <Plus size={15} />
            Add supplier
          </button>
        </div>

        {suppliers.length === 0 ? (
          <div className="state-block">
            <span className="state-icon">
              <Truck size={22} />
            </span>
            <h3>No suppliers yet</h3>
            <p>Add a supplier to start recording bills.</p>
          </div>
        ) : (
          <div className="p5-table" style={{ '--p5-cols': 'minmax(0, 1.4fr) 1fr 1fr 120px' }}>
            <div className="p5-table-head">
              <span>Supplier</span>
              <span>Contact</span>
              <span>Tax ID</span>
              <span className="p5-col-actions">Actions</span>
            </div>
            {suppliers.map((supplier) => (
              <div className="p5-row" key={supplier.supplierId}>
                <span className="p5-cell p5-cell-title">
                  {supplier.name}
                  <span className="p5-cell-sub">{supplier.companyName || '—'}</span>
                </span>
                <span className="p5-cell p5-cell-muted">
                  {supplier.email || supplier.phone || '—'}
                </span>
                <span className="p5-cell p5-cell-muted">{supplier.taxIdentifier || '—'}</span>
                <span className="p5-cell p5-col-actions p5-actions">
                  <button
                    type="button"
                    className="icon-btn icon-btn-xs"
                    onClick={() => setPartyForm({ kind: 'supplier', party: supplier })}
                    aria-label={`Edit ${supplier.name}`}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn-xs tx-delete-btn"
                    onClick={() => deleteSupplier(supplier)}
                    disabled={deletingId === supplier.supplierId}
                    aria-label={`Delete ${supplier.name}`}
                  >
                    {deletingId === supplier.supplierId ? (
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
    );
  }

  function renderBills() {
    return (
      <section className="card p5-section">
        <div className="p5-toolbar">
          <h2>Bills</h2>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              setEditingBill(null);
              setBillFormOpen(true);
            }}
          >
            <Plus size={15} />
            New bill
          </button>
        </div>

        {bills.length === 0 ? (
          <div className="state-block">
            <span className="state-icon">
              <Receipt size={22} />
            </span>
            <h3>No bills yet</h3>
            <p>Record a supplier bill, then pay it to create the expense.</p>
          </div>
        ) : (
          <div className="p5-table" style={{ '--p5-cols': 'minmax(0, 1.4fr) 1fr 1fr 1fr 96px 200px' }}>
            <div className="p5-table-head">
              <span>Bill</span>
              <span>Date</span>
              <span>Amount</span>
              <span>Balance</span>
              <span>Status</span>
              <span className="p5-col-actions">Actions</span>
            </div>
            {bills.map((bill) => (
              <div className="p5-row" key={bill.billId}>
                <span className="p5-cell p5-cell-title">
                  {bill.billNumber}
                  <span className="p5-cell-sub">
                    {bill.supplierName || '—'} · due {bill.dueDate}
                  </span>
                </span>
                <span className="p5-cell p5-cell-muted">{bill.billDate}</span>
                <span className="p5-cell">
                  {formatMoney(bill.amount, bill.currency || currencyCode)}
                </span>
                <span className="p5-cell p5-col-amount">
                  {formatMoney(bill.balanceDue, bill.currency || currencyCode)}
                </span>
                <span className="p5-cell">
                  <span className={cx('p5-badge', docTone(bill.status))}>
                    {titleCase(bill.status)}
                  </span>
                </span>
                <span className="p5-cell p5-col-actions p5-actions">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => openBillDetail(bill)}
                  >
                    Payments
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn-xs"
                    onClick={() => {
                      setEditingBill(bill);
                      setBillFormOpen(true);
                    }}
                    aria-label="Edit bill"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn icon-btn-xs tx-delete-btn"
                    onClick={() => deleteBill(bill)}
                    disabled={deletingId === bill.billId}
                    aria-label="Delete bill"
                  >
                    {deletingId === bill.billId ? (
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
    );
  }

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
            <span className="badge up">
              <Building2 size={13} />
              Business
            </span>
          </div>
        </header>

        <div className="home-scroll">
          <div className="home-inner">
            <div className="home-greeting">
              <div>
                <h1>Business</h1>
                <p>Invoices, receivables and payables{` · ${currencyCode}`}</p>
              </div>
            </div>

            <div className="p5-tabs" role="tablist" aria-label="Business sections">
              {TABS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.value}
                  className={cx('p5-tab', tab === item.value && 'is-active')}
                  onClick={() => setTab(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {busy ? (
              <div className="p5-stats">
                {Array.from({ length: 4 }).map((_, index) => (
                  // eslint-disable-next-line react/no-array-index-key
                  <div key={index} className="skeleton p5-skeleton-row" style={{ height: 132 }} />
                ))}
              </div>
            ) : error ? (
              <section className="card">
                <div className="state-block">
                  <span className="state-icon">
                    <Building2 size={22} />
                  </span>
                  <h3>Could not load business data</h3>
                  <p>{error}</p>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={load}>
                    Retry
                  </button>
                </div>
              </section>
            ) : (
              <>
                {tab === 'overview' ? renderOverview() : null}
                {tab === 'invoices' ? renderInvoices() : null}
                {tab === 'customers' ? renderCustomers() : null}
                {tab === 'bills' ? renderBills() : null}
                {tab === 'suppliers' ? renderSuppliers() : null}
              </>
            )}
          </div>
        </div>
      </main>

      <InvoiceForm
        open={invoiceFormOpen}
        invoice={editingInvoice}
        customers={customers}
        defaultCurrency={currency}
        onClose={() => setInvoiceFormOpen(false)}
        onSaved={load}
      />

      <BillForm
        open={billFormOpen}
        bill={editingBill}
        suppliers={suppliers}
        defaultCurrency={currency}
        onClose={() => setBillFormOpen(false)}
        onSaved={load}
      />

      {partyForm ? (
        <PartyForm
          open={Boolean(partyForm)}
          title={
            partyForm.kind === 'customer'
              ? partyForm.party
                ? 'Edit customer'
                : 'Add customer'
              : partyForm.party
              ? 'Edit supplier'
              : 'Add supplier'
          }
          party={partyForm.party}
          onClose={() => setPartyForm(null)}
          onSubmit={async (payload) => {
            if (partyForm.kind === 'customer') {
              if (partyForm.party) {
                await businessService.updateCustomer(partyForm.party.customerId, payload);
              } else {
                await businessService.createCustomer(payload);
              }
              toast.success(partyForm.party ? 'Customer updated.' : 'Customer added.');
            } else if (partyForm.party) {
              await businessService.updateSupplier(partyForm.party.supplierId, payload);
              toast.success('Supplier updated.');
            } else {
              await businessService.createSupplier(payload);
              toast.success('Supplier added.');
            }
            load();
          }}
        />
      ) : null}

      {invoiceDetail ? (
        <DocumentDetail
          open={Boolean(invoiceDetail)}
          title={`Receipts · ${invoiceDetail.invoiceNumber}`}
          payments={invoicePayments}
          currency={invoiceDetail.currency || currencyCode}
          onClose={() => setInvoiceDetail(null)}
          onAdd={async (payload) => {
            await businessService.addInvoicePayment(invoiceDetail.invoiceId, payload);
            toast.success('Receipt recorded.');
            await refreshInvoiceDetail();
            load();
          }}
          onDelete={async (paymentId) => {
            await businessService.removeInvoicePayment(invoiceDetail.invoiceId, paymentId);
            toast.success('Receipt deleted.');
            await refreshInvoiceDetail();
            load();
          }}
        />
      ) : null}

      {billDetail ? (
        <DocumentDetail
          open={Boolean(billDetail)}
          title={`Payments · ${billDetail.billNumber}`}
          payments={billPayments}
          currency={billDetail.currency || currencyCode}
          onClose={() => setBillDetail(null)}
          onAdd={async (payload) => {
            await businessService.addBillPayment(billDetail.billId, payload);
            toast.success('Payment recorded.');
            await refreshBillDetail();
            load();
          }}
          onDelete={async (paymentId) => {
            await businessService.removeBillPayment(billDetail.billId, paymentId);
            toast.success('Payment deleted.');
            await refreshBillDetail();
            load();
          }}
        />
      ) : null}
    </div>
  );
}
