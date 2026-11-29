const instruments = {
  aapl: { ticker: "AAPL", currency: "USD" },
  msft: { ticker: "MSFT", currency: "USD" },
  nvda: { ticker: "NVDA", currency: "USD" },
  spcx: { ticker: "SPCX", currency: "USD" },
  lly: { ticker: "LLY", currency: "USD" },
  jnj: { ticker: "JNJ", currency: "USD" },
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
  btc: { ticker: "BTC-USD", currency: "USD" },
  "btc-eur": { ticker: "BTC-EUR", currency: "EUR" },
  "eth-usd": { ticker: "ETH-USD", currency: "USD" },
  "eth-eur": { ticker: "ETH-EUR", currency: "EUR" },
};
const diagnostics = {};

function percentFrom(base, price) {
  return Number.isFinite(base) && base > 0 ? ((price - base) / base) * 100 : null;
}

function dayKey(timestamp, formatter) {
  const parts = Object.fromEntries(
    formatter.formatToParts(new Date(timestamp * 1000)).map(({ type, value }) => [type, value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

async function getQuote(id) {
  const instrument = instruments[id];
  if (!instrument) return [id, null];
  try {
    // A year of daily candles is enough to calculate 1D, 1W and YTD
    // without manufacturing historical values.
    let payload;
    for (const host of ["query1.finance.yahoo.com", "query2.finance.yahoo.com"]) {
      const url = new URL(`https://${host}/v8/finance/chart/${encodeURIComponent(instrument.ticker)}`);
      url.searchParams.set("range", "1y");
      url.searchParams.set("interval", "1d");
      const response = await fetch(url, {
        headers: {
          accept: "application/json",
          "user-agent": "Mozilla/5.0 (compatible; PonsInversionesQuotes/1.0)",
        },
        signal: AbortSignal.timeout(7000),
      });
      if (!response.ok) {
        if (id === "stoxx") diagnostics[id] = `${host} chart HTTP ${response.status}`;
        continue;
      }
      const candidate = await response.json();
      const meta = candidate?.chart?.result?.[0]?.meta;
      if (id === "stoxx") diagnostics[id] = `${host} chart price=${meta?.regularMarketPrice ?? "n/d"}, currency=${meta?.currency ?? "n/d"}, error=${candidate?.chart?.error?.code ?? "none"}`;
      if (Number.isFinite(Number(meta?.regularMarketPrice)) && meta?.currency === instrument.currency) {
        payload = candidate;
        break;
      }
    }
    if (!payload) {
      for (const host of ["query1.finance.yahoo.com", "query2.finance.yahoo.com"]) {
        const url = new URL(`https://${host}/v7/finance/spark`);
        url.searchParams.set("symbols", instrument.ticker);
        url.searchParams.set("range", "1y");
        url.searchParams.set("interval", "1d");
        const response = await fetch(url, {
          headers: {
            accept: "application/json",
            "user-agent": "Mozilla/5.0 (compatible; PonsInversionesQuotes/1.0)",
          },
          signal: AbortSignal.timeout(7000),
        });
        if (!response.ok) {
          if (id === "stoxx") diagnostics[id] += `; ${host} spark HTTP ${response.status}`;
          continue;
        }
        const spark = (await response.json())?.spark?.result?.[0]?.response?.[0];
        if (id === "stoxx") diagnostics[id] += `; ${host} spark price=${spark?.meta?.regularMarketPrice ?? "n/d"}, currency=${spark?.meta?.currency ?? "n/d"}`;
        if (!Number.isFinite(Number(spark?.meta?.regularMarketPrice)) || spark.meta.currency !== instrument.currency) continue;
        payload = {
          chart: {
            result: [{
              meta: spark.meta,
              timestamp: spark.timestamp,
              indicators: { quote: [{ close: spark.indicators?.quote?.[0]?.close || [] }] },
            }],
          },
        };
        break;
      }
    }
    if (!payload) return [id, null];
    const result = payload?.chart?.result?.[0];
    const meta = result?.meta;
    const price = Number(meta?.regularMarketPrice);
    const currency = meta?.currency;
    if (!Number.isFinite(price) || !currency || currency !== instrument.currency) {
      if (id === "stoxx") diagnostics[id] += `; rejected final quote currency=${currency ?? "n/d"}`;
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
    if (id === "stoxx") diagnostics[id] = `${diagnostics[id] || "Yahoo request failed"}; exception`;
    return [id, null];
  }
}

const metalIds = ["xauusd", "xau eur", "xagusd", "xag eur"];
const metalIdDetails = {
  xauusd: { symbol: "XAU", currency: "USD" },
  "xau eur": { symbol: "XAU", currency: "EUR/kg" },
  xagusd: { symbol: "XAG", currency: "USD" },
  "xag eur": { symbol: "XAG", currency: "EUR/kg" },
};
const troyOuncesPerKilogram = 32.1507465686;

async function getMetalHistory(symbol) {
  const url = new URL("https://standardbullion.com/api/v1/market/history");
  url.searchParams.set("metal", symbol);
  url.searchParams.set("range", "1y");
  const response = await fetch(url, {
    headers: { accept: "application/json", "user-agent": "Mozilla/5.0 (compatible; PonsInversionesQuotes/1.0)" },
    signal: AbortSignal.timeout(7000),
  });
  if (!response.ok) throw new Error("Metal history unavailable");
  const data = await response.json();
  return (data.points || [])
    .map(({ t, price }) => ({ date: String(t).slice(0, 10), price: Number(price) }))
    .filter((point) => /^\d{4}-\d{2}-\d{2}$/.test(point.date) && Number.isFinite(point.price) && point.price > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
}

async function getEuroUsdHistory() {
  for (const host of ["query1.finance.yahoo.com", "query2.finance.yahoo.com"]) {
    try {
      const url = new URL(`https://${host}/v8/finance/chart/EURUSD%3DX`);
      url.searchParams.set("range", "1y");
      url.searchParams.set("interval", "1d");
      const response = await fetch(url, {
        headers: { accept: "application/json", "user-agent": "Mozilla/5.0 (compatible; PonsInversionesQuotes/1.0)" },
        signal: AbortSignal.timeout(7000),
      });
      if (!response.ok) continue;
      const result = (await response.json())?.chart?.result?.[0];
      const timestamps = result?.timestamp || [];
      const closes = result?.indicators?.quote?.[0]?.close || [];
      const byDate = new Map(timestamps.map((time, index) => [
        new Date(Number(time) * 1000).toISOString().slice(0, 10), Number(closes[index]),
      ]).filter(([, close]) => Number.isFinite(close) && close > 0));
      const current = Number(result?.meta?.regularMarketPrice);
      if (Number.isFinite(current) && byDate.size) return { current, byDate };
    } catch { /* Try Yahoo's second chart host. */ }
  }
  return null;
}

function closeBefore(points, date) {
  return [...points].reverse().find((point) => point.date < date) ?? null;
}

function fxCloseBefore(byDate, date) {
  const fxDate = [...byDate.keys()].filter((key) => key <= date).sort().at(-1);
  return fxDate ? byDate.get(fxDate) : null;
}

async function getMetalQuotes(ids) {
  if (!ids.length) return {};
  try {
    const [spotResponse, fx] = await Promise.all([
      fetch("https://standardbullion.com/spot-prices.json", {
        headers: { accept: "application/json", "user-agent": "Mozilla/5.0 (compatible; PonsInversionesQuotes/1.0)" },
        signal: AbortSignal.timeout(7000),
      }),
      getEuroUsdHistory(),
    ]);
    if (!spotResponse.ok) throw new Error("Metal spot unavailable");
    const spotData = await spotResponse.json();
    const histories = Object.fromEntries(await Promise.all(["XAU", "XAG"].map(async (symbol) => [symbol, await getMetalHistory(symbol)])));
    const output = {};
    for (const id of ids) {
      const details = metalIdDetails[id];
      const spot = spotData.metals?.find((item) => item.symbol === details.symbol);
      const points = histories[details.symbol] || [];
      const currentUsd = Number(spot?.bid);
      if (!Number.isFinite(currentUsd) || currentUsd <= 0 || !points.length) {
        output[id] = null;
        continue;
      }
      const currentDate = String(spotData.updated || new Date().toISOString()).slice(0, 10);
      const isEuroPerKg = details.currency === "EUR/kg";
      const currentFx = fx?.current;
      const currentPrice = isEuroPerKg
        ? (Number.isFinite(currentFx) && currentFx > 0 ? currentUsd / currentFx * troyOuncesPerKilogram : null)
        : currentUsd;
      if (!Number.isFinite(currentPrice) || currentPrice <= 0) {
        output[id] = null;
        continue;
      }
      const convertedPrice = (point) => {
        if (!isEuroPerKg) return point.price;
        const rate = fx ? fxCloseBefore(fx.byDate, point.date) : null;
        return Number.isFinite(rate) && rate > 0 ? point.price / rate * troyOuncesPerKilogram : null;
      };
      const currentYearStart = `${currentDate.slice(0, 4)}-01-01`;
      const weekTarget = new Date(`${currentDate}T00:00:00Z`);
      weekTarget.setUTCDate(weekTarget.getUTCDate() - 7);
      const dayBase = [...points].reverse().find((point) => point.date < currentDate);
      const weekBaseDate = weekTarget.toISOString().slice(0, 10);
      const weekBasePoint = [...points].reverse().find((point) => point.date <= weekBaseDate);
      const yearBase = closeBefore(points, currentYearStart);
      const pctFor = (base) => {
        const value = base && isEuroPerKg ? convertedPrice(base) : base?.price;
        return percentFrom(value, currentPrice);
      };
      output[id] = {
        price: currentPrice,
        currency: details.currency,
        changePercent: pctFor(dayBase),
        changeWeekPercent: pctFor(weekBasePoint),
        changeYtdPercent: pctFor(yearBase),
        timestamp: Math.floor(Date.parse(spotData.updated) / 1000) || null,
        source: "Standard Bullion",
      };
    }
    return output;
  } catch {
    return Object.fromEntries(ids.map((id) => [id, null]));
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
      .filter((id) => Object.hasOwn(instruments, id) || metalIds.includes(id)) ?? [];
    const unique = [...new Set(requested)].slice(0, 32);
    const ids = unique.filter((id) => Object.hasOwn(instruments, id));
    const quotes = {};
    const concurrency = 5;
    for (let index = 0; index < ids.length; index += concurrency) {
      const batch = await Promise.all(ids.slice(index, index + concurrency).map(getQuote));
      Object.assign(quotes, Object.fromEntries(batch));
    }
    const metals = await getMetalQuotes(unique.filter((id) => metalIds.includes(id)));
    Object.assign(quotes, metals);
    return Response.json(
      { quotes, source: "Yahoo Finance", ...(new URL(request.url).searchParams.get("debug") === "1" ? { debug: { ...diagnostics } } : {}) },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=30",
        },
      },
    );
  },
};
