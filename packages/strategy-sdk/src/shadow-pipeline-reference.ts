import { deterministicDomainId, type TradeProposal } from "@autonomous-trading-lab/domain";
import type { StrategyInput, StrategyModule } from "./index.js";

export interface ShadowPipelineReferenceConfig {
  readonly strategyVersionId: string;
  readonly experimentId: string;
  readonly inputMint: string;
  readonly outputMint: string;
  readonly requestedInputAtomic: string;
  readonly cadenceMinutes: number;
  readonly proposalWindowSeconds: number;
  readonly proposalLifetimeSeconds: number;
  readonly minimumQualityScore: number;
  readonly maximumUncertaintyBps: number;
}

const numeric = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
};

/**
 * A deliberately non-predictive shadow proposal source. It proves that fresh, quality-gated
 * snapshots can traverse the immutable proposal ledger without granting fills or execution.
 */
export function createShadowPipelineReferenceStrategy(
  config: ShadowPipelineReferenceConfig,
): StrategyModule {
  if (!config.strategyVersionId || !config.experimentId)
    throw new Error("shadow reference identity is required");
  if (!config.inputMint || !config.outputMint || !/^\d+$/.test(config.requestedInputAtomic))
    throw new Error("shadow reference asset configuration is invalid");
  if (!Number.isInteger(config.cadenceMinutes) || config.cadenceMinutes < 1)
    throw new Error("shadow reference cadence must be a positive integer");
  if (
    !Number.isInteger(config.proposalWindowSeconds) ||
    config.proposalWindowSeconds < 1 ||
    config.proposalWindowSeconds > 60
  )
    throw new Error("shadow reference proposal window must be between 1 and 60 seconds");
  if (!Number.isInteger(config.proposalLifetimeSeconds) || config.proposalLifetimeSeconds < 1)
    throw new Error("shadow reference proposal lifetime must be positive");
  if (
    !Number.isFinite(config.minimumQualityScore) ||
    config.minimumQualityScore < 0 ||
    config.minimumQualityScore > 1
  )
    throw new Error("shadow reference minimum quality must be between zero and one");
  if (!Number.isFinite(config.maximumUncertaintyBps) || config.maximumUncertaintyBps < 0)
    throw new Error("shadow reference maximum uncertainty must be non-negative");

  return {
    evaluate: (input: StrategyInput): readonly TradeProposal[] => {
      if (input.context.mode !== "SHADOW") return [];
      const evaluatedAtMs = Date.parse(input.context.evaluatedAt);
      const referencePriceUsd = numeric(input.features.referencePriceUsd);
      const qualityScore = numeric(input.features.qualityScore);
      const uncertaintyBps = numeric(input.features.uncertaintyBps);
      if (
        !Number.isFinite(evaluatedAtMs) ||
        referencePriceUsd === null ||
        referencePriceUsd <= 0 ||
        qualityScore === null ||
        qualityScore < config.minimumQualityScore ||
        (uncertaintyBps !== null && uncertaintyBps > config.maximumUncertaintyBps)
      )
        return [];

      const evaluatedAt = new Date(evaluatedAtMs);
      const minuteOfDay = evaluatedAt.getUTCHours() * 60 + evaluatedAt.getUTCMinutes();
      if (
        minuteOfDay % config.cadenceMinutes !== 0 ||
        evaluatedAt.getUTCSeconds() >= config.proposalWindowSeconds
      )
        return [];

      return [
        {
          proposalId: deterministicDomainId(
            "proposal",
            `${input.context.evaluationId}:${config.strategyVersionId}`,
          ),
          strategyVersionId: config.strategyVersionId,
          experimentId: config.experimentId,
          side: "BUY",
          inputMint: config.inputMint,
          outputMint: config.outputMint,
          requestedInputAtomic: config.requestedInputAtomic,
          thesisCode: "SHADOW_PIPELINE_REFERENCE_V2",
          signalValues: {
            pipelineValidationOnly: true,
            referencePriceUsd,
            qualityScore,
            uncertaintyBps,
          },
          validUntil: new Date(evaluatedAtMs + config.proposalLifetimeSeconds * 1000).toISOString(),
        },
      ];
    },
  };
}
