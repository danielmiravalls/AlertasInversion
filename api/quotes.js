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
};

async function getQuote(id) {
  const instrument = instruments[id];
  if (!instrument) return [id, null];
  try {
    const url = new URL(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(instrument.ticker)}`,
    );
    url.searchParams.set("range", "5d");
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
    const previous = Number(meta?.chartPreviousClose ?? meta?.previousClose);
    const changePercent = Number.isFinite(previous) && previous > 0
      ? ((price - previous) / previous) * 100
      : null;
    const timestamp = Number(meta?.regularMarketTime)
      || Number(result?.timestamp?.at(-1))
      || null;
    return [id, { price, currency, changePercent, timestamp }];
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
