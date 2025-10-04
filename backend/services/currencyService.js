const axios = require("axios");

class CurrencyService {
  constructor() {
    this.exchangeRates = new Map();
    this.lastUpdated = new Map();
    this.countries = null;
    this.CACHE_DURATION = 60 * 60 * 1000; // 1 hour in milliseconds
  }

  // Get all countries and their currencies
  async getAllCountriesAndCurrencies() {
    try {
      if (this.countries) {
        return this.countries;
      }

      const response = await axios.get(
        "https://restcountries.com/v3.1/all?fields=name,currencies"
      );

      // Process the data to create a clean currency list
      const currencyMap = new Map();

      response.data.forEach((country) => {
        if (country.currencies) {
          Object.entries(country.currencies).forEach(([code, currency]) => {
            if (!currencyMap.has(code)) {
              currencyMap.set(code, {
                code,
                name: currency.name,
                symbol: currency.symbol || code,
                countries: [],
              });
            }
            currencyMap.get(code).countries.push(country.name.common);
          });
        }
      });

      this.countries = Array.from(currencyMap.values());
      return this.countries;
    } catch (error) {
      console.error("Error fetching countries and currencies:", error);
      // Return fallback currencies if API fails
      return [
        {
          code: "USD",
          name: "US Dollar",
          symbol: "$",
          countries: ["United States"],
        },
        {
          code: "INR",
          name: "Indian Rupee",
          symbol: "₹",
          countries: ["India"],
        },
        {
          code: "EUR",
          name: "Euro",
          symbol: "€",
          countries: ["European Union"],
        },
        {
          code: "GBP",
          name: "British Pound",
          symbol: "£",
          countries: ["United Kingdom"],
        },
      ];
    }
  }

  // Get exchange rates for a base currency
  async getExchangeRates(baseCurrency = "USD") {
    try {
      const now = Date.now();
      const cacheKey = baseCurrency;

      // Check if we have cached rates that are still fresh
      if (this.exchangeRates.has(cacheKey)) {
        const lastUpdate = this.lastUpdated.get(cacheKey);
        if (now - lastUpdate < this.CACHE_DURATION) {
          return this.exchangeRates.get(cacheKey);
        }
      }

      console.log(`🔄 Fetching exchange rates for ${baseCurrency}...`);
      const response = await axios.get(
        `https://api.exchangerate-api.com/v4/latest/${baseCurrency}`
      );

      const rates = {
        base: response.data.base,
        rates: response.data.rates,
        lastUpdated: new Date(response.data.date),
      };

      // Cache the rates
      this.exchangeRates.set(cacheKey, rates);
      this.lastUpdated.set(cacheKey, now);

      console.log(`✅ Exchange rates updated for ${baseCurrency}`);
      return rates;
    } catch (error) {
      console.error(
        `Error fetching exchange rates for ${baseCurrency}:`,
        error
      );

      // Return fallback rates if API fails
      const fallbackRates = {
        base: baseCurrency,
        rates:
          baseCurrency === "USD"
            ? {
                USD: 1,
                INR: 83,
                EUR: 0.95,
                GBP: 0.82,
              }
            : {
                USD: 0.012,
                INR: 1,
                EUR: 0.011,
                GBP: 0.01,
              },
        lastUpdated: new Date(),
        fallback: true,
      };

      return fallbackRates;
    }
  }

  // Convert amount from one currency to another
  async convertCurrency(amount, fromCurrency, toCurrency) {
    try {
      if (fromCurrency === toCurrency) {
        return {
          originalAmount: amount,
          convertedAmount: amount,
          fromCurrency,
          toCurrency,
          exchangeRate: 1,
          conversionDate: new Date(),
        };
      }

      // Get exchange rates with fromCurrency as base
      const rates = await this.getExchangeRates(fromCurrency);

      if (!rates.rates[toCurrency]) {
        throw new Error(
          `Exchange rate not available for ${fromCurrency} to ${toCurrency}`
        );
      }

      const exchangeRate = rates.rates[toCurrency];
      const convertedAmount = parseFloat((amount * exchangeRate).toFixed(2));

      return {
        originalAmount: amount,
        convertedAmount,
        fromCurrency,
        toCurrency,
        exchangeRate,
        conversionDate: rates.lastUpdated,
        isFallback: rates.fallback || false,
      };
    } catch (error) {
      console.error("Currency conversion error:", error);
      throw error;
    }
  }

  // Get popular currencies (most commonly used)
  getPopularCurrencies() {
    return [
      { code: "USD", name: "US Dollar", symbol: "$" },
      { code: "EUR", name: "Euro", symbol: "€" },
      { code: "GBP", name: "British Pound", symbol: "£" },
      { code: "INR", name: "Indian Rupee", symbol: "₹" },
      { code: "JPY", name: "Japanese Yen", symbol: "¥" },
      { code: "AUD", name: "Australian Dollar", symbol: "A$" },
      { code: "CAD", name: "Canadian Dollar", symbol: "C$" },
      { code: "CHF", name: "Swiss Franc", symbol: "CHF" },
      { code: "CNY", name: "Chinese Yuan", symbol: "¥" },
      { code: "SEK", name: "Swedish Krona", symbol: "kr" },
    ];
  }

  // Format currency amount with symbol
  formatCurrency(amount, currencyCode) {
    const currencies = this.getPopularCurrencies();
    const currency = currencies.find((c) => c.code === currencyCode);
    const symbol = currency?.symbol || currencyCode;

    return `${symbol}${amount.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
}

// Export singleton instance
module.exports = new CurrencyService();
