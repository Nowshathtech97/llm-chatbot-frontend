// Application-wide constants

export const STORAGE_KEYS = {
  token: 'cf_access_token',
  user: 'cf_user',
  theme: 'cf_theme',
};

export const APP_NAME = 'CashFlow AI';
export const APP_TAGLINE = 'Intelligence That Moves With You';
export const APP_WELCOME_SUB =
  'Your intelligent assistant, ready to help you think, create and solve problems.';

// ---------------------------------------------------------------------------
// Financial account types
// ---------------------------------------------------------------------------

export const ACCOUNT_TYPES = {
  PERSONAL: 'PERSONAL',
  BUSINESS: 'BUSINESS',
};

export const ACCOUNT_TYPE_META = {
  [ACCOUNT_TYPES.PERSONAL]: {
    label: 'Personal',
    tagline: 'Track your income, spending and savings.',
    description:
      'Budgets, expenses, credit cards, loans and savings goals for your personal finances.',
  },
  [ACCOUNT_TYPES.BUSINESS]: {
    label: 'Business',
    tagline: 'Manage revenue, expenses and cash flow.',
    description:
      'Sales, vendor payments, receivables, credit cards and business cash flow.',
  },
};

// ---------------------------------------------------------------------------
// Currencies (ISO 4217 codes supported by the backend)
// ---------------------------------------------------------------------------

export const DEFAULT_CURRENCY = 'INR';

export const CURRENCIES = [
  { code: 'INR', label: 'Indian Rupee', symbol: '₹' },
  { code: 'USD', label: 'US Dollar', symbol: '$' },
  { code: 'SAR', label: 'Saudi Riyal', symbol: 'SR' },
  { code: 'AED', label: 'UAE Dirham', symbol: 'AED' },
  { code: 'GBP', label: 'British Pound', symbol: '£' },
  { code: 'EUR', label: 'Euro', symbol: '€' },
];

// ---------------------------------------------------------------------------
// Transactions
// ---------------------------------------------------------------------------

export const TRANSACTION_TYPES = {
  INCOME: 'INCOME',
  EXPENSE: 'EXPENSE',
};

export const TRANSACTION_TYPE_META = {
  [TRANSACTION_TYPES.INCOME]: { label: 'Income' },
  [TRANSACTION_TYPES.EXPENSE]: { label: 'Expense' },
};

// Payment methods supported by the backend (PaymentMethod enum).
export const PAYMENT_METHODS = [
  { code: 'UPI', label: 'UPI' },
  { code: 'CASH', label: 'Cash' },
  { code: 'DEBIT_CARD', label: 'Debit card' },
  { code: 'CREDIT_CARD', label: 'Credit card' },
  { code: 'BANK_TRANSFER', label: 'Bank transfer' },
  { code: 'OTHER', label: 'Other' },
];

export const PAYMENT_METHOD_LABELS = Object.fromEntries(
  PAYMENT_METHODS.map((method) => [method.code, method.label])
);

// Sorting options accepted by the backend transactions list endpoint.
export const TRANSACTION_SORTS = [
  { value: 'date_desc', label: 'Newest first' },
  { value: 'date_asc', label: 'Oldest first' },
  { value: 'amount_desc', label: 'Highest amount' },
  { value: 'amount_asc', label: 'Lowest amount' },
];

// Default page size for the transactions list (backend allows 1..100).
export const TRANSACTION_PAGE_SIZE = 20;

// Confirmed from backend config (spring.ai.google.genai.chat.model)
export const MODEL_LABEL = 'Google Gemini';

// Conversation list page size (backend allows 1..100)
export const CONVERSATION_PAGE_SIZE = 50;

export const DAY_GROUP_LABELS = {
  today: 'Today',
  yesterday: 'Yesterday',
  week: 'Previous 7 Days',
  older: 'Older',
};

export const SUGGESTED_PROMPTS = [
  {
    id: 'write-code',
    icon: 'Code2',
    title: 'Write Code',
    text: 'Write clean, professional code for a task I describe.',
  },
  {
    id: 'explain',
    icon: 'GraduationCap',
    title: 'Explain Concepts',
    text: 'Explain a complex concept in simple, clear terms.',
  },
  {
    id: 'ideas',
    icon: 'Lightbulb',
    title: 'Generate Ideas',
    text: 'Generate creative ideas for my next project.',
  },
  {
    id: 'summarize',
    icon: 'ScrollText',
    title: 'Summarize Content',
    text: 'Summarize a piece of content into key points.',
  },
];
