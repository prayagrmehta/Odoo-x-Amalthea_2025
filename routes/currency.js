const express = require("express");
const axios = require("axios");

const router = express.Router();

// Cache for currency data
let currencyCache = null;
let cacheTimestamp = null;
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

// Get list of countries and their currencies
router.get("/list", async (req, res) => {
  try {
    // Check cache
    if (
      currencyCache &&
      cacheTimestamp &&
      Date.now() - cacheTimestamp < CACHE_DURATION
    ) {
      return res.json(currencyCache);
    }

    const response = await axios.get(
      "https://restcountries.com/v3.1/all?fields=name,currencies"
    );

    const currencyData = response.data
      .filter((country) => country.currencies)
      .map((country) => {
        const currencyCodes = Object.keys(country.currencies);
        const currency = country.currencies[currencyCodes[0]];

        return {
          country: country.name.common,
          currencyCode: currencyCodes[0],
          currencyName: currency.name,
          currencySymbol: currency.symbol || "",
        };
      })
      .filter(
        (value, index, self) =>
          index === self.findIndex((t) => t.currencyCode === value.currencyCode)
      )
      .sort((a, b) => a.currencyCode.localeCompare(b.currencyCode));

    // Update cache
    currencyCache = currencyData;
    cacheTimestamp = Date.now();

    res.json(currencyData);
  } catch (error) {
    console.error("Get currency list error:", error);
    res.status(500).json({ error: "Failed to fetch currency list" });
  }
});

// Convert currency
router.get("/convert", async (req, res) => {
  try {
    const { from, to, amount } = req.query;

    if (!from || !to || !amount) {
      return res.status(400).json({
        error: "Missing required parameters: from, to, amount",
      });
    }

    // Fetch exchange rates
    const response = await axios.get(
      `https://api.exchangerate-api.com/v4/latest/${from}`
    );

    const rates = response.data.rates;

    if (!rates[to]) {
      return res.status(400).json({
        error: `Invalid currency code: ${to}`,
      });
    }

    const convertedAmount = parseFloat(amount) * rates[to];

    res.json({
      from,
      to,
      originalAmount: parseFloat(amount),
      convertedAmount: parseFloat(convertedAmount.toFixed(2)),
      exchangeRate: rates[to],
      date: response.data.date,
    });
  } catch (error) {
    console.error("Currency conversion error:", error);
    res.status(500).json({ error: "Failed to convert currency" });
  }
});

// Get exchange rate
router.get("/rate/:base", async (req, res) => {
  try {
    const { base } = req.params;

    const response = await axios.get(
      `https://api.exchangerate-api.com/v4/latest/${base}`
    );

    res.json({
      base: response.data.base,
      rates: response.data.rates,
      date: response.data.date,
    });
  } catch (error) {
    console.error("Get exchange rate error:", error);
    res.status(500).json({ error: "Failed to fetch exchange rates" });
  }
});

module.exports = router;
