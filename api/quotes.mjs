const instruments = {
  aapl: { ticker: "AAPL", currency: "USD" },
  msft: { ticker: "MSFT", currency: "USD" },
  nvda: { ticker: "NVDA", currency: "USD" },
  spx: { ticker: "^GSPC", currency: "USD" },
  nasdaq: { ticker: "^IXIC", currency: "USD" },
  ibex: { ticker: "^IBEX", currency: "EUR" },
  stoxx: { ticker: "^STOXX50E", currency: "EUR" },
  vuaa: { ticker: "VUAA.DE", currency: "EUR" },
  iwda: { ticker: "IWDA.AS", currency: "EUR" },
  vfea: { ticker: "VFEA.DE", currency: "EUR" },
  veua: { ticker: "VWCG.DE", currency: "EUR" },
  vjpa: { ticker: "VJPA.DE", currency: "EUR" },
  eurusd: { ticker: "EURUSD=X", currency: "USD" },
  btc: { product: "BTC-USD", currency: "USD", provider: "coinbase" },
  "btc-eur": { product: "BTC-EUR", currency: "EUR", provider: "coinbase" },
  "eth-usd": { product: "ETH-USD", currency: "USD", provider: "coinbase" },
  "eth-eur": { product: "ETH-EUR", currency: "EUR", provider: "coinbase" },
};

function percentFrom(base, price) {
  return Number.isFinite(base) && base > 0 ? ((price - base) / base) * 100 : null;
}

function dayKey(timestamp, formatter) {
  const parts = Object.fromEntries(
    formatter.formatToParts(new Date(timestamp * 1000)).map(({ type, value }) => [type, value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

async function getCryptoQuote(id, instrument) {
  try {
    const url = new URL(`https://api.exchange.coinbase.com/products/${instrument.product}/candles`);
    url.searchParams.set("granularity", "86400");
    const response = await fetch(url, {
      headers: { accept: "application/json", "user-agent": "PonsInversionQuotes/1.0" },
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) return [id, null];
    const candles = (await response.json())
      .filter((candle) => Array.isArray(candle) && candle.length >= 5)
      .map(([time, , , open, close]) => ({ time: Number(time), open: Number(open), close: Number(close) }))
      .filter((candle) => Number.isFinite(candle.time) && Number.isFinite(candle.open) && Number.isFinite(candle.close) && candle.close > 0)
      .sort((left, right) => left.time - right.time);
    const latest = candles.at(-1);
    if (!latest) return [id, null];
    const closeBefore = (target) => [...candles].reverse().find((candle) => candle.time <= target)?.close;
    const now = Math.floor(Date.now() / 1000);
    const yearStart = Date.UTC(new Date().getUTCFullYear(), 0, 1) / 1000;
    const weekClose = closeBefore(now - 7 * 24 * 60 * 60);
    const yearClose = closeBefore(yearStart);
    return [id, {
      price: latest.close,
      currency: instrument.currency,
      changePercent: percentFrom(latest.open, latest.close),
      changeWeekPercent: percentFrom(weekClose, latest.close),
      changeYtdPercent: percentFrom(yearClose, latest.close),
      timestamp: latest.time,
      source: "Coinbase",
    }];
  } catch {
    return [id, null];
  }
}

async function getQuote(id) {
  const instrument = instruments[id];
  if (!instrument) return [id, null];
  if (instrument.provider === "coinbase") return getCryptoQuote(id, instrument);
  try {
    const url = new URL(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(instrument.ticker)}`,
    );
    // A year of daily candles is enough to calculate 1D, 1W and YTD
    // without manufacturing historical values.
    url.searchParams.set("range", "1y");
    url.searchParams.set("interval", "1d");
    const response = await fetch(url, {
      headers: {
        accept: "application/json",
        "user-agent": "Mozilla/5.0 (compatible; PonsInversionesQuotes/1.0)",
      },
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) return [id, null];
    const payload = await response.json();
    const result = payload?.chart?.result?.[0];
    const meta = result?.meta;
    const price = Number(meta?.regularMarketPrice);
    const currency = meta?.currency;
    if (!Number.isFinite(price) || !currency || currency !== instrument.currency) {
      return [id, null];
    }
    const timestamps = result?.timestamp ?? [];
    const closes = result?.indicators?.quote?.[0]?.close ?? [];
    const candles = timestamps
      .map((time, index) => ({ time: Number(time), close: Number(closes[index]) }))
      .filter((candle) => Number.isFinite(candle.time) && Number.isFinite(candle.close) && candle.close > 0);
    const regularTime = Number(meta?.regularMarketTime) || Number(timestamps.at(-1)) || null;
    const timezone = meta?.exchangeTimezoneName || "UTC";
    const marketDayParts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    const marketDay = dayKey(candles.at(-1).time, marketDayParts);
    const previousClose = [...candles].reverse().find((candle) =>
      dayKey(candle.time, marketDayParts) < marketDay
    )?.close;
    const changePercent = percentFrom(previousClose, price);
    const closeBefore = (target) => [...candles].reverse().find((candle) => candle.time <= target)?.close;
    const weekClose = regularTime ? closeBefore(regularTime - 7 * 24 * 60 * 60) : null;
    const marketYear = marketDay.slice(0, 4);
    const yearClose = [...candles].reverse().find((candle) =>
      dayKey(candle.time, marketDayParts) < `${marketYear}-01-01`
    )?.close;
    return [id, {
      price,
      currency,
      changePercent,
      changeWeekPercent: percentFrom(weekClose, price),
      changeYtdPercent: percentFrom(yearClose, price),
      timestamp: regularTime,
    }];
  } catch {
    return [id, null];
  }
}

export default {
  async fetch(request) {
    if (request.method !== "GET") {
      return new Response("Method not allowed", { status: 405 });
    }
    const requested = new URL(request.url).searchParams
      .get("symbols")
      ?.split(",")
      .map((id) => id.trim())
      .filter((id) => Object.hasOwn(instruments, id)) ?? [];
    const ids = [...new Set(requested)].slice(0, 20);
    const quotes = {};
    const concurrency = 5;
    for (let index = 0; index < ids.length; index += concurrency) {
      const batch = await Promise.all(ids.slice(index, index + concurrency).map(getQuote));
      Object.assign(quotes, Object.fromEntries(batch));
    }
    return Response.json(
      { quotes, source: "Yahoo Finance" },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=30",
        },
      },
    );
  },
};
