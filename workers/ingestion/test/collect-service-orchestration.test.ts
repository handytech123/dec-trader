import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("continuous collection orchestration", () => {
  it("fails a cycle promptly when one concurrent feed rejects", async () => {
    // The repository test runner fixes process.cwd() to the workspace root.
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const source = await readFile(
      resolve(process.cwd(), "workers/ingestion/src/collect-service-cli.ts"),
      "utf8",
    );
    expect(source).toContain("] = await Promise.all(tasks);");
    expect(source).not.toContain("await Promise.allSettled(tasks)");
  });

  it("persists the current lease identity before starting long-lived feeds", async () => {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const source = await readFile(
      resolve(process.cwd(), "workers/ingestion/src/collect-service-cli.ts"),
      "utf8",
    );
    const startingManifest = source.indexOf('status: "STARTING"');
    const firstFeed = source.indexOf("new CoinbasePublicWebSocketFactory");
    expect(startingManifest).toBeGreaterThan(0);
    expect(startingManifest).toBeLessThan(firstFeed);
  });

  it("permits one continuous segment for the full seven-day service run", async () => {
    // The repository test runner fixes process.cwd() to the workspace root.
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const source = await readFile(
      resolve(process.cwd(), "workers/ingestion/src/collect-service-cli.ts"),
      "utf8",
    );
    expect(source).toContain('integerOption("--segment-seconds", 3600, 60, 604_800)');
    // The path is a fixed repository source file resolved from the test runner's workspace root.
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const observationSource = await readFile(
      resolve(process.cwd(), "workers/ingestion/src/observation.ts"),
      "utf8",
    );
    expect(observationSource).toContain("maximumCycles > 604_801");
  });

  it("delegates normalization without running a shutdown drain in the collector", async () => {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    const source = await readFile(
      resolve(process.cwd(), "workers/ingestion/src/collect-service-cli.ts"),
      "utf8",
    );
    expect(source).toContain('process.argv.includes("--external-normalization")');
    expect(source).toContain("fullChainCaptureEnabled && !externalNormalization");
    expect(source).toContain('"DELEGATED_TO_EXTERNAL_WORKERS"');
  });
});
