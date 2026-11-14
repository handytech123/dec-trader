import { describe, expect, it } from "vitest";
import {
  derivationCycleDelaySeconds,
  ownerExtractionBatchLimit,
  ownerExtractionLaneLimits,
  ownerExtractionWaveParallelism,
  shouldDeferAnalyticsForOwnerExtraction,
  shouldRefreshEntityRollup,
} from "../src/derivation-policy.js";

describe("derivation rollup policy", () => {
  it("refreshes once when the owner-extraction backlog completes", () => {
    expect(
      shouldRefreshEntityRollup({
        completedCycles: 17,
        ownerExtractionRemaining: false,
        completionRollupPerformed: false,
      }),
    ).toBe(true);
    expect(
      shouldRefreshEntityRollup({
        completedCycles: 18,
        ownerExtractionRemaining: false,
        completionRollupPerformed: true,
      }),
    ).toBe(false);
  });

  it("retains the periodic safety refresh", () => {
    expect(
      shouldRefreshEntityRollup({
        completedCycles: 120,
        ownerExtractionRemaining: true,
        completionRollupPerformed: true,
      }),
    ).toBe(true);
  });
});

describe("derivation recovery policy", () => {
  it("defers slow analytics and accelerates cycles while owner extraction is pending", () => {
    expect(shouldDeferAnalyticsForOwnerExtraction(true)).toBe(true);
    expect(derivationCycleDelaySeconds(60, true)).toBe(1);
  });

  it("restores the configured cadence after owner extraction catches up", () => {
    expect(shouldDeferAnalyticsForOwnerExtraction(false)).toBe(false);
    expect(derivationCycleDelaySeconds(60, false)).toBe(60);
  });

  it("bounds filtered freshness batches without limiting full-chain backfills", () => {
    expect(ownerExtractionBatchLimit(5_000, true)).toBe(50);
    expect(ownerExtractionBatchLimit(100, true)).toBe(50);
    expect(ownerExtractionBatchLimit(5_000, false)).toBe(5_000);
  });

  it("bounds simultaneous full-block expansion", () => {
    expect(ownerExtractionWaveParallelism(12)).toBe(4);
    expect(ownerExtractionWaveParallelism(1)).toBe(1);
  });

  it("reserves one quarter of each owner-extraction batch for oldest work", () => {
    expect(ownerExtractionLaneLimits(50)).toEqual({ newest: 38, oldest: 12 });
    expect(ownerExtractionLaneLimits(4)).toEqual({ newest: 3, oldest: 1 });
    expect(ownerExtractionLaneLimits(1)).toEqual({ newest: 0, oldest: 1 });
  });
});
