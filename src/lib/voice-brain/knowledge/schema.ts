import type { ComparisonEntry, KnowledgeDomain, KnowledgeEntry } from "../types";

export const PROVENANCE =
  "Curated educational explanation for the voice assistant. This is not a claim about Tushant's work.";

export function entry(
  partial: Omit<KnowledgeEntry, "provenance" | "coverage" | "advantages" | "limitations" | "related" | "questions"> & {
    advantages?: string[];
    limitations?: string[];
    related?: string[];
    questions?: string[];
  },
): KnowledgeEntry {
  return {
    advantages: [],
    limitations: [],
    related: [],
    questions: [],
    provenance: PROVENANCE,
    coverage: "full",
    ...partial,
  };
}

export function comparison(partial: ComparisonEntry): ComparisonEntry {
  return partial;
}

export type { KnowledgeDomain };
