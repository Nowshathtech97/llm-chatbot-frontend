import { DEFAULT_CURRENCY } from './constants';

/**
 * Formats a monetary amount with its ISO 4217 currency code.
 *
 * Amounts are stored and returned by the backend as NUMERIC(18,2) with their
 * original currency. Currencies are never converted client-side — each total is
 * shown in the currency it was recorded in.
 */
export function formatMoney(amount, currency = DEFAULT_CURRENCY) {
  const value = Number(amount);

  if (!Number.isFinite(value)) {
    return '';
  }

  const code = (currency || DEFAULT_CURRENCY).toUpperCase();

  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${code} ${value.toFixed(2)}`;
  }
}

/**
 * Formats a plain, non-currency count (e.g. number of transactions).
 */
export function formatCount(value) {
  const number = Number(value);
  return Number.isFinite(number) ? new Intl.NumberFormat().format(number) : '0';
}

/**
 * Today's date as yyyy-MM-dd (local time), the value a date input expects.
 */
export function todayIsoDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60 * 1000)
    .toISOString()
    .slice(0, 10);
}
