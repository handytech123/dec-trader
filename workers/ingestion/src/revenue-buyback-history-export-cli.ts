import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { exportRevenueBuybackHistory } from "./revenue-buyback-history-export.js";

const option = (name: string): string | undefined => {
  const index = process.argv.indexOf(name);
  return index < 0 ? undefined : process.argv[index + 1];
};

async function main(): Promise<void> {
  if (!process.argv.includes("--export-revenue-buyback-history"))
    throw new Error("--export-revenue-buyback-history is required");
  const manifestOption = option("--manifest");
  const outputOption = option("--output");
  if (!manifestOption || !outputOption) throw new Error("--manifest and --output are required");
  const root = process.env.INIT_CWD ?? process.cwd();
  const manifestPath = resolve(root, manifestOption);
  const outputPath = resolve(root, outputOption);
  const provenancePath = `${outputPath}.provenance.json`;
  // Operator-selected research paths; this command never opens the research database.
  // eslint-disable-next-line security/detect-non-literal-fs-filename
  const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as unknown;
  const exported = await exportRevenueBuybackHistory(manifest);
  const jsonl = exported.records.map((record) => JSON.stringify(record)).join("\n");
  // eslint-disable-next-line security/detect-non-literal-fs-filename
  await writeFile(outputPath, jsonl.length === 0 ? "" : `${jsonl}\n`, "utf8");
  // eslint-disable-next-line security/detect-non-literal-fs-filename
  await writeFile(provenancePath, `${JSON.stringify(exported.provenance, null, 2)}\n`, "utf8");
  process.stdout.write(
    `${JSON.stringify({ outputPath, provenancePath, ...exported.provenance })}\n`,
  );
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
});
