import { describe, expect, it } from "vitest";
import { deterministicDomainId } from "@autonomous-trading-lab/domain";
import { createShadowPipelineReferenceStrategy } from "../src/index.js";

const strategyVersionId = deterministicDomainId("strategy_version", "shadow-reference-v1");
const strategy = createShadowPipelineReferenceStrategy({
  strategyVersionId,
  experimentId: deterministicDomainId("experiment", "shadow-reference-v1"),
  inputMint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
  outputMint: "So11111111111111111111111111111111111111112",
  requestedInputAtomic: "1000000",
  cadenceMinutes: 30,
  proposalWindowSeconds: 20,
  proposalLifetimeSeconds: 60,
  minimumQualityScore: 0.8,
  maximumUncertaintyBps: 100,
});

const input = (evaluatedAt: string, mode: "BACKTEST" | "SHADOW" | "PAPER" = "SHADOW") => ({
  context: {
    evaluationId: deterministicDomainId("evaluation", evaluatedAt),
    evaluatedAt,
    mode,
    portfolioSnapshotId: deterministicDomainId("portfolio", "shadow-reference"),
    featureSnapshotId: deterministicDomainId("feature", evaluatedAt),
  },
  features: { referencePriceUsd: "150.25", qualityScore: 0.95, uncertaintyBps: 12 },
});

describe("shadow pipeline reference strategy", () => {
  it("emits a labeled proposal only inside its shadow cadence window", async () => {
    expect(await strategy.evaluate(input("2026-11-04T14:30:10.000Z"))).toMatchObject([
      {
        strategyVersionId,
        thesisCode: "SHADOW_PIPELINE_REFERENCE_V2",
        signalValues: { pipelineValidationOnly: true },
      },
    ]);
    expect(await strategy.evaluate(input("2026-11-04T14:31:10.000Z"))).toEqual([]);
    expect(await strategy.evaluate(input("2026-11-04T14:30:10.000Z", "PAPER"))).toEqual([]);
  });

  it("fails closed when snapshot quality is inadequate", async () => {
    expect(
      await strategy.evaluate({
        ...input("2026-11-04T14:30:10.000Z"),
        features: { referencePriceUsd: 150, qualityScore: 0.5, uncertaintyBps: 12 },
      }),
    ).toEqual([]);
  });

  it("accepts an unavailable uncertainty estimate but rejects a known excessive value", async () => {
    expect(
      await strategy.evaluate({
        ...input("2026-11-04T14:30:10.000Z"),
        features: { referencePriceUsd: 150, qualityScore: 0.95, uncertaintyBps: null },
      }),
    ).toHaveLength(1);
    expect(
      await strategy.evaluate({
        ...input("2026-11-04T14:30:10.000Z"),
        features: { referencePriceUsd: 150, qualityScore: 0.95, uncertaintyBps: 101 },
      }),
    ).toEqual([]);
  });
});
