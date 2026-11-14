import { describe, expect, it } from "vitest";
import {
  evaluateReferenceMeanReversionDevelopment,
  evaluateReferenceMomentumDevelopment,
} from "../src/reference-mean-reversion-backtest.js";

const policy = {
  holdingMinutes: 15,
  minimumNegativeDeviationBps: 50,
  minimumReferenceConfidence: 0.7,
  maximumSpreadBps: 20,
  baseRoundTripCostBps: 30,
  stressedRoundTripCostBps: 60,
  minimumSampleSize: 2,
  minimumExpectedNetBps: 10,
  minimumProfitFactor: 1.1,
};

describe("reference mean-reversion development backtest", () => {
  it("uses non-overlapping point-in-time entries and cost-stressed exits", () => {
    const start = Date.parse("2026-11-01T00:00:00.000Z");
    const observations = Array.from({ length: 61 }, (_, index) => ({
      observedAt: new Date(start + index * 60_000).toISOString(),
      referencePriceUsd: index < 15 ? 100 : index < 30 ? 101 : index < 45 ? 100 : 101,
      return5mBps: index === 0 || index === 30 ? 25 : 0,
      deviationFromMeanBps: index === 0 || index === 30 ? -60 : 0,
      referenceConfidence: 0.9,
      spreadBps: 5,
      marketRegime: "QUIET",
    }));
    const result = evaluateReferenceMeanReversionDevelopment(observations, policy);
    expect(result.tradeCount).toBe(2);
    expect(result.expectedNetBps).toBeGreaterThan(0);
    expect(result.stressedExpectedNetBps).toBeGreaterThan(0);
    expect(result.replayReproducibility).toBe(1);
    expect(result.holdoutAccessed).toBe(false);
  });

  it("rejects an underpowered development sample", () => {
    const result = evaluateReferenceMeanReversionDevelopment(
      [
        {
          observedAt: "2026-11-01T00:00:00.000Z",
          referencePriceUsd: 100,
          return5mBps: 0,
          deviationFromMeanBps: 0,
          referenceConfidence: 0.9,
          spreadBps: 5,
          marketRegime: "QUIET",
        },
      ],
      policy,
    );
    expect(result.classification).toBe("NOT_SUPPORTED");
    expect(result.checks.minimumSampleSize).toBe(false);
  });

  it("evaluates the predeclared rising-regime momentum counterpart", () => {
    const start = Date.parse("2026-11-01T00:00:00.000Z");
    const observations = Array.from({ length: 61 }, (_, index) => ({
      observedAt: new Date(start + index * 60_000).toISOString(),
      referencePriceUsd: index < 15 ? 100 : index < 30 ? 101 : index < 45 ? 100 : 101,
      return5mBps: index === 0 || index === 30 ? 25 : 0,
      deviationFromMeanBps: 0,
      referenceConfidence: 0.9,
      spreadBps: 5,
      marketRegime: "RISING",
    }));
    const result = evaluateReferenceMomentumDevelopment(observations, {
      holdingMinutes: policy.holdingMinutes,
      minimumReferenceConfidence: policy.minimumReferenceConfidence,
      maximumSpreadBps: policy.maximumSpreadBps,
      baseRoundTripCostBps: policy.baseRoundTripCostBps,
      stressedRoundTripCostBps: policy.stressedRoundTripCostBps,
      minimumSampleSize: policy.minimumSampleSize,
      minimumExpectedNetBps: policy.minimumExpectedNetBps,
      minimumProfitFactor: policy.minimumProfitFactor,
      minimumPositiveReturn5mBps: 20,
    });
    expect(result.hypothesisId).toBe("CFIE_STRATEGY:REFERENCE_MOMENTUM:V1");
    expect(result.tradeCount).toBe(2);
    expect(result.expectedNetBps).toBeGreaterThan(0);
  });
});
