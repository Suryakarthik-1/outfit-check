export type Verdict = { verdict: "works" | "adjust" | "unclear"; reason: string; change: string | null };

export function parseVerdict(value: unknown): Verdict | null {
  if (!value || typeof value !== "object") return null;
  const { verdict, reason, change } = value as Record<string, unknown>;
  if (verdict !== "works" && verdict !== "adjust" && verdict !== "unclear") return null;
  if (typeof reason !== "string" || !reason.trim() || reason.length > 320) return null;
  if (verdict === "adjust") {
    if (typeof change !== "string" || !change.trim() || change.length > 200) return null;
    return { verdict, reason: reason.trim(), change: change.trim() };
  }
  if (change !== null) return null;
  return { verdict, reason: reason.trim(), change: null };
}

export const shoeVerdicts = ["swap", "keep", "both_work", "cannot_compare"] as const;
export type ShoeVerdict = { verdict: (typeof shoeVerdicts)[number]; reason: string; currentVisible: boolean; candidateVisible: boolean };

export function parseShoeVerdict(value: unknown): ShoeVerdict | null {
  if (!value || typeof value !== "object") return null;
  const { verdict, reason, currentVisible, candidateVisible } = value as Record<string, unknown>;
  const choice = shoeVerdicts.find((item) => item === verdict);
  if (!choice || typeof reason !== "string" || !reason.trim() || reason.length > 320) return null;
  if (typeof currentVisible !== "boolean" || typeof candidateVisible !== "boolean") return null;
  if (choice !== "cannot_compare" && (!currentVisible || !candidateVisible)) return null;
  return { verdict: choice, reason: reason.trim(), currentVisible, candidateVisible };
}
