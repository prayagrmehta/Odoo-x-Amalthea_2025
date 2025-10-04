// Currency exchange rates (in a real app, you'd fetch these from an API)
const EXCHANGE_RATES = {
  USD: 1.0, // Base currency
  EUR: 0.85, // 1 USD = 0.85 EUR
  GBP: 0.73, // 1 USD = 0.73 GBP
  INR: 83.25, // 1 USD = 83.25 INR
  JPY: 110.0, // 1 USD = 110 JPY
  CAD: 1.25, // 1 USD = 1.25 CAD
  AUD: 1.35, // 1 USD = 1.35 AUD
};

// Currency symbols
const CURRENCY_SYMBOLS = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  INR: "₹",
  JPY: "¥",
  CAD: "C$",
  AUD: "A$",
};

// Currency names
const CURRENCY_NAMES = {
  USD: "US Dollar",
  EUR: "Euro",
  GBP: "British Pound",
  INR: "Indian Rupee",
  JPY: "Japanese Yen",
  CAD: "Canadian Dollar",
  AUD: "Australian Dollar",
};

/**
 * Convert amount from one currency to another
 * @param {number} amount - Amount to convert
 * @param {string} fromCurrency - Source currency code
 * @param {string} toCurrency - Target currency code
 * @returns {number} Converted amount
 */
export function convertCurrency(amount, fromCurrency, toCurrency) {
  if (fromCurrency === toCurrency) {
    return amount;
  }

  // Convert to USD first (base currency)
  const usdAmount = amount / EXCHANGE_RATES[fromCurrency];

  // Convert from USD to target currency
  return usdAmount * EXCHANGE_RATES[toCurrency];
}

/**
 * Format currency amount with proper symbol and formatting
 * @param {number} amount - Amount to format
 * @param {string} currency - Currency code
 * @param {boolean} showCode - Whether to show currency code
 * @returns {string} Formatted currency string
 */
export function formatCurrency(amount, currency = "USD", showCode = false) {
  const symbol = CURRENCY_SYMBOLS[currency] || currency;
  const formattedAmount = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(amount));

  const sign = amount < 0 ? "-" : "";
  const code = showCode ? ` ${currency}` : "";

  return `${sign}${symbol}${formattedAmount}${code}`;
}

/**
 * Get currency symbol
 * @param {string} currency - Currency code
 * @returns {string} Currency symbol
 */
export function getCurrencySymbol(currency) {
  return CURRENCY_SYMBOLS[currency] || currency;
}

/**
 * Get currency name
 * @param {string} currency - Currency code
 * @returns {string} Currency name
 */
export function getCurrencyName(currency) {
  return CURRENCY_NAMES[currency] || currency;
}

/**
 * Get available currencies
 * @returns {Array} Array of currency objects
 */
export function getAvailableCurrencies() {
  return Object.keys(CURRENCY_SYMBOLS).map((code) => ({
    code,
    name: CURRENCY_NAMES[code],
    symbol: CURRENCY_SYMBOLS[code],
  }));
}

/**
 * Convert multiple expenses to a target currency and sum them
 * @param {Array} expenses - Array of expense objects with amount and currency
 * @param {string} targetCurrency - Target currency for conversion
 * @returns {number} Total amount in target currency
 */
export function convertAndSumExpenses(expenses, targetCurrency = "USD") {
  return expenses.reduce((total, expense) => {
    const convertedAmount = convertCurrency(
      expense.amount,
      expense.currency || "USD",
      targetCurrency
    );
    return total + convertedAmount;
  }, 0);
}

/**
 * Group expenses by currency and calculate totals
 * @param {Array} expenses - Array of expense objects
 * @returns {Object} Object with currency totals
 */
export function groupExpensesByCurrency(expenses) {
  const grouped = {};

  expenses.forEach((expense) => {
    const currency = expense.currency || "USD";
    if (!grouped[currency]) {
      grouped[currency] = {
        total: 0,
        count: 0,
        expenses: [],
      };
    }
    grouped[currency].total += expense.amount;
    grouped[currency].count += 1;
    grouped[currency].expenses.push(expense);
  });

  return grouped;
}

export { EXCHANGE_RATES, CURRENCY_SYMBOLS, CURRENCY_NAMES };
