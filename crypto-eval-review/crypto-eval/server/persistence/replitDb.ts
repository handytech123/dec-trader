import Database from "@replit/database"

const db = new Database()

export async function dbGet<T>(key: string): Promise<T | null> {
  const raw = await db.get(key)
  if (raw === null || raw === undefined) return null
  const val = (typeof raw === "object" && raw !== null && "ok" in raw && "value" in raw)
    ? (raw as any).value
    : raw
  return (val as T) ?? null
}

export async function dbSet<T>(key: string, value: T): Promise<void> {
  await db.set(key, value as any)
}

export async function dbDel(key: string): Promise<void> {
  await db.delete(key)
}
