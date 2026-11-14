import { dbGet, dbSet } from "./replitDb"

export type MarketSnapshot = {
  tsIso: string
  source: "coinpaprika"
  coinId: string
  symbol: string
  name?: string

  price?: number | null
  marketCap?: number | null
  volume24h?: number | null

  percentChange1h?: number | null
  percentChange24h?: number | null
  percentChange7d?: number | null

  rank?: number | null
}

function dayKey(tsIso: string) {
  return tsIso.slice(0, 10)
}

function coinKey(coinId: string) {
  return `crypto_eval:snapshots:coin:${coinId}`
}

function dayIndexKey(dayYYYYMMDD: string) {
  return `crypto_eval:snapshots:day:${dayYYYYMMDD}`
}

function ensureArray<T>(val: unknown): T[] {
  if (Array.isArray(val)) return val
  return []
}

const MAX_PER_COIN = 5000
const MAX_PER_DAY = 5000

export async function appendCoinSnapshots(snaps: MarketSnapshot[]) {
  if (!snaps.length) return

  const byCoin: Record<string, MarketSnapshot[]> = {}
  for (const s of snaps) {
    (byCoin[s.coinId] ||= []).push(s)
  }

  for (const coinId of Object.keys(byCoin)) {
    const key = coinKey(coinId)
    const existing = ensureArray<MarketSnapshot>(await dbGet(key))
    const merged = existing.concat(byCoin[coinId]).slice(-MAX_PER_COIN)
    await dbSet(key, merged)
  }

  const d = dayKey(snaps[0].tsIso)
  const dayK = dayIndexKey(d)
  const existingDay = ensureArray<MarketSnapshot>(await dbGet(dayK))
  const mergedDay = existingDay.concat(snaps).slice(-MAX_PER_DAY)
  await dbSet(dayK, mergedDay)
}

export async function getCoinSnapshots(coinId: string, limit = 500): Promise<MarketSnapshot[]> {
  const key = coinKey(coinId)
  const existing = ensureArray<MarketSnapshot>(await dbGet(key))
  return existing.slice(-Math.max(1, limit))
}

export async function getDaySnapshots(dayYYYYMMDD: string, limit = 1000): Promise<MarketSnapshot[]> {
  const key = dayIndexKey(dayYYYYMMDD)
  const existing = ensureArray<MarketSnapshot>(await dbGet(key))
  return existing.slice(-Math.max(1, limit))
}
