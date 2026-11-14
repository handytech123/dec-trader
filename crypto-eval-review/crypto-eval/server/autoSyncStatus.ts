export interface AutoSyncStatus {
  enabled: boolean
  intervalMinutes: number | null
  lastRunAt: string | null
  nextRunAt: string | null
  lastError: string | null
  running: boolean
}

let status: AutoSyncStatus = {
  enabled: false,
  intervalMinutes: null,
  lastRunAt: null,
  nextRunAt: null,
  lastError: null,
  running: false
}

export function getAutoSyncStatus(): AutoSyncStatus {
  return status
}

export function setAutoSyncEnabled(enabled: boolean, intervalMinutes: number | null) {
  status = {
    ...status,
    enabled,
    intervalMinutes
  }
}

export function markAutoSyncRunning(running: boolean) {
  status = {
    ...status,
    running
  }
}

export function markAutoSyncRunOk(opts: { lastRunAt: string; nextRunAt: string | null }) {
  status = {
    ...status,
    running: false,
    lastRunAt: opts.lastRunAt,
    nextRunAt: opts.nextRunAt,
    lastError: null
  }
}

export function markAutoSyncRunError(opts: { lastRunAt: string; nextRunAt: string | null; error: string }) {
  status = {
    ...status,
    running: false,
    lastRunAt: opts.lastRunAt,
    nextRunAt: opts.nextRunAt,
    lastError: opts.error
  }
}
