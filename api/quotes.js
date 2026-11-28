const instruments = {
  aapl: { ticker: "AAPL", currency: "USD" },
  msft: { ticker: "MSFT", currency: "USD" },
  nvda: { ticker: "NVDA", currency: "USD" },
  spx: { ticker: "^GSPC", currency: "USD" },
  nasdaq: { ticker: "^IXIC", currency: "USD" },
  ibex: { ticker: "^IBEX", currency: "EUR" },
  stoxx: { ticker: "^STOXX50E", currency: "USD" },
  vuaa: { ticker: "VUAA.DE", currency: "EUR" },
  iwda: { ticker: "IWDA.AS", currency: "EUR" },
  vfea: { ticker: "VFEA.DE", currency: "EUR" },
  veua: { ticker: "VWCG.DE", currency: "EUR" },
  vjpa: { ticker: "VJPA.DE", currency: "EUR" },
  eurusd: { ticker: "EURUSD=X", currency: "USD" },
};

async function getQuote(id) {
  const instrument = instruments[id];
  if (!instrument) return [id, null];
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
        "user-agent": "Mozilla/5.0 (compatible; MercurioQuotes/1.0)",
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
    const previous = Number(meta?.chartPreviousClose ?? meta?.previousClose);
    const changePercent = Number.isFinite(previous) && previous > 0
      ? ((price - previous) / previous) * 100
      : null;
    const closeBefore = (target) => [...candles].reverse().find((candle) => candle.time <= target)?.close;
    const percentFrom = (base) => Number.isFinite(base) && base > 0
      ? ((price - base) / base) * 100
      : null;
    const weekClose = regularTime ? closeBefore(regularTime - 7 * 24 * 60 * 60) : null;
    const yearStart = regularTime ? Date.UTC(new Date(regularTime * 1000).getUTCFullYear(), 0, 1) / 1000 : null;
    const yearClose = yearStart ? closeBefore(yearStart) : null;
    return [id, {
      price,
      currency,
      changePercent,
      changeWeekPercent: percentFrom(weekClose),
      changeYtdPercent: percentFrom(yearClose),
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
    const ids = [...new Set(requested)].slice(0, 16);
    const quotes = Object.fromEntries(await Promise.all(ids.map(getQuote)));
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
