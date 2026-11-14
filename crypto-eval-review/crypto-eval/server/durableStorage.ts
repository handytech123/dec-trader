import { loadState, saveState } from "./persistence/stateStore"
import { storage } from "./storage"

export async function initializeDurableStorage() {
  const persisted = await loadState()
  if (!persisted?.state) return

  if (typeof (storage as any).importState === "function") {
    ;(storage as any).importState(persisted.state)
    return
  }

  try {
    Object.assign(storage as any, persisted.state)
  } catch {
    // ignore
  }
}

export async function persistDurableStorage() {
  let state: any = null

  if (typeof (storage as any).exportState === "function") {
    state = (storage as any).exportState()
  } else {
    state = JSON.parse(JSON.stringify(storage))
  }

  await saveState(state)
}
