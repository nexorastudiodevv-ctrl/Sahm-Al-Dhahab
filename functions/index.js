"use strict";

const { initializeApp, getApps } = require("firebase-admin/app");
const { getDatabase } = require("firebase-admin/database");
const { logger } = require("firebase-functions");
const { onRequest } = require("firebase-functions/v2/https");

const DATABASE_URL = "https://goldhub-1fdb1-default-rtdb.firebaseio.com/";
const CACHE_TTL_MS = 5 * 60 * 1000;
const GOLD_CACHE_TTL_MS = 8 * 60 * 60 * 1000;
const GOLD_ERROR_CACHE_TTL_MS = 5 * 60 * 1000;
const allowedOrigins = [
  "https://nexorastudio-eg.com",
  "https://www.nexorastudio-eg.com",
  "https://nexorastudiodevv-ctrl.github.io",
  "http://localhost:8000",
  "http://localhost:3000",
];

if (getApps().length === 0) {
  initializeApp({ databaseURL: DATABASE_URL });
}

const database = getDatabase();

function isValidRates(rates) {
  return rates && typeof rates === "object" &&
    Object.entries(rates).some(([code, value]) =>
      /^[A-Z]{3}$/.test(code) && Number.isFinite(Number(value)) && Number(value) > 0
    );
}

function normalizeRates(rates) {
  const normalized = {};
  for (const [code, value] of Object.entries(rates || {})) {
    const rate = Number(value);
    if (/^[A-Z]{3}$/.test(code) && Number.isFinite(rate) && rate > 0) {
      normalized[code] = rate;
    }
  }
  normalized.USD = 1;
  return normalized;
}

async function fetchRates(apiKey) {
  let providerError;
  let rates;
  let source;

  if (apiKey) {
    try {
      const response = await fetch("https://api.fastforex.io/fetch-all?from=USD", {
        headers: { "X-API-Key": apiKey },
        signal: AbortSignal.timeout(10000),
      });
      const data = await response.json();
      if (!response.ok) {
        providerError = typeof data?.error === "string"
          ? data.error
          : typeof data?.message === "string" ? data.message : `FastForex returned HTTP ${response.status}`;
      } else if (!isValidRates(data?.results)) {
        providerError = "FastForex returned no valid currency rates.";
      } else {
        rates = normalizeRates(data.results);
        source = "fastforex";
      }
    } catch (error) {
      providerError = error instanceof Error ? error.message : "FastForex request failed.";
    }
  }

  if (!rates) {
    const response = await fetch("https://open.er-api.com/v6/latest/USD", {
      signal: AbortSignal.timeout(10000),
    });
    const data = await response.json();
    if (!response.ok || data?.result !== "success" || !isValidRates(data?.rates)) {
      throw new Error("Currency provider and free fallback both failed.");
    }
    rates = normalizeRates(data.rates);
    source = "open-er-api";
  }

  return {
    rates,
    source,
    ...(providerError ? { warning: providerError.slice(0, 240) } : {}),
  };
}

async function getGoldPrice(apiKey, settingsUpdatedAt) {
  if (!apiKey) return {};

  const cacheRef = database.ref("api_cache/goldPrice");
  try {
    const snapshot = await cacheRef.get();
    const cached = snapshot.val();
    const cacheAge = Date.now() - Number(cached?.cachedAt);
    if (
      cached &&
      cached.settingsUpdatedAt === settingsUpdatedAt &&
      Number.isFinite(Number(cached.goldOzUsd)) &&
      Number(cached.goldOzUsd) > 0 &&
      cacheAge >= 0 &&
      cacheAge < GOLD_CACHE_TTL_MS
    ) {
      return {
        goldOzUsd: Number(cached.goldOzUsd),
        goldUpdatedAt: Number(cached.goldUpdatedAt) || Number(cached.cachedAt),
        goldSource: "goldapi",
      };
    }
    if (
      cached?.warning &&
      cached.settingsUpdatedAt === settingsUpdatedAt &&
      cacheAge >= 0 &&
      cacheAge < GOLD_ERROR_CACHE_TTL_MS
    ) {
      return { goldWarning: cached.warning };
    }
  } catch (error) {
    logger.warn("Could not read cached GoldAPI price", error);
  }

  try {
    const response = await fetch("https://www.goldapi.io/api/XAU/USD", {
      headers: { "x-access-token": apiKey, accept: "application/json" },
      signal: AbortSignal.timeout(10000),
    });
    const data = await response.json();
    if (!response.ok) {
      const message = typeof data?.error === "string"
        ? data.error
        : typeof data?.message === "string" ? data.message : `GoldAPI returned HTTP ${response.status}`;
      throw new Error(message);
    }

    const goldOzUsd = Number(data?.price_usd ?? data?.price ?? data?.data?.price);
    if (!Number.isFinite(goldOzUsd) || goldOzUsd <= 0) {
      throw new Error("GoldAPI returned no valid gold price.");
    }

    const goldUpdatedAt = Date.now();
    try {
      await cacheRef.set({ goldOzUsd, goldUpdatedAt, cachedAt: goldUpdatedAt, settingsUpdatedAt });
    } catch (error) {
      logger.warn("Could not cache GoldAPI price", error);
    }
    return { goldOzUsd, goldUpdatedAt, goldSource: "goldapi" };
  } catch (error) {
    const warning = error instanceof Error ? error.message : "GoldAPI request failed.";
    logger.warn("GoldAPI request failed", { message: warning });
    const safeWarning = warning.slice(0, 240);
    try {
      await cacheRef.set({ warning: safeWarning, cachedAt: Date.now(), settingsUpdatedAt });
    } catch (cacheError) {
      logger.warn("Could not cache GoldAPI error", cacheError);
    }
    return { goldWarning: safeWarning };
  }
}

exports.getCurrencyRates = onRequest(
  { cors: allowedOrigins },
  async (req, res) => {
    res.set("Cache-Control", "no-store");
    if (req.method !== "GET") {
      res.set("Allow", "GET");
      return res.status(405).json({ error: "Only GET requests are supported." });
    }

    try {
      const settingsSnapshot = await database.ref("api_settings").get();
      const settings = settingsSnapshot.val() || {};
      const settingsUpdatedAt = Number(settings.updatedAt) || 0;
      const goldResult = await getGoldPrice(
        settings.goldApiEnabled === false || typeof settings.goldApiKey !== "string"
          ? ""
          : settings.goldApiKey.trim(),
        settingsUpdatedAt
      );
      const cacheRef = database.ref("api_cache/currencyRates");
      const cacheSnapshot = await cacheRef.get();
      const cached = cacheSnapshot.val();

      if (
        cached &&
        cached.settingsUpdatedAt === settingsUpdatedAt &&
        Date.now() - Number(cached.cachedAt) < CACHE_TTL_MS &&
        isValidRates(cached.rates)
      ) {
        return res.status(200).json({
          rates: normalizeRates(cached.rates),
          source: cached.source,
          ...goldResult,
          ...(cached.warning ? { warning: cached.warning } : {}),
        });
      }

      const result = await fetchRates(
        settings.currencyApiEnabled === false || typeof settings.currencyApiKey !== "string"
          ? ""
          : settings.currencyApiKey.trim()
      );
      try {
        await cacheRef.set({
          ...result,
          cachedAt: Date.now(),
          settingsUpdatedAt,
        });
      } catch (error) {
        logger.warn("Could not cache currency rates", error);
      }
      return res.status(200).json({ ...result, ...goldResult });
    } catch (error) {
      logger.error("Currency rates request failed", error);
      return res.status(502).json({
        error: "تعذّر جلب أسعار العملات. تحقق من مفتاح FastForex أو حاول لاحقًا.",
      });
    }
  }
);
