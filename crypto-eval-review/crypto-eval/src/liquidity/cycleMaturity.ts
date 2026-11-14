export type CycleMaturity = "NONE" | "EARLY" | "FORMING" | "ESTABLISHED";

export function getCycleMaturity(cycles: number): CycleMaturity {
  if (cycles === 0) return "NONE";
  if (cycles === 1) return "EARLY";
  if (cycles <= 3) return "FORMING";
  return "ESTABLISHED";
}
