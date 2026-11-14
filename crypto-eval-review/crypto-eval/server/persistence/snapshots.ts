import { dbGet, dbSet } from "./replitDb"

export interface EvalSnapshot {
  tsIso: string
  kind: "crypto-projects-sync" | "liquidity-scan"
  meta?: Record<string, any>
}

function dayKey(tsIso: string) {
  return tsIso.slice(0, 10)
}

export async function appendSnapshot(s: EvalSnapshot): Promise<void> {
  const key = `crypto_eval:snapshots:${dayKey(s.tsIso)}`
  const existing = (await dbGet<EvalSnapshot[]>(key)) || []
  existing.push(s)
  const capped = existing.slice(-2000)
  await dbSet(key, capped)
}

export async function getSnapshotsForDay(dayYYYYMMDD: string): Promise<EvalSnapshot[]> {
  const key = `crypto_eval:snapshots:${dayYYYYMMDD}`
  return (await dbGet<EvalSnapshot[]>(key)) || []
}
