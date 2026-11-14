import { dbGet, dbSet } from "./replitDb"

const KEY = "crypto_eval:state:v1"

export interface PersistedStateV1 {
  updatedAtIso: string
  state: any
}

export async function loadState(): Promise<PersistedStateV1 | null> {
  return await dbGet<PersistedStateV1>(KEY)
}

export async function saveState(state: any): Promise<void> {
  const payload: PersistedStateV1 = {
    updatedAtIso: new Date().toISOString(),
    state
  }
  await dbSet(KEY, payload)
}
