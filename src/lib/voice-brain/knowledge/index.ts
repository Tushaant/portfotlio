import { agentEntries } from "./agents";
import { aiEntries } from "./ai";
import { appliedEntries } from "./applied";
import { comparisons } from "./comparisons";
import { practiceEntries } from "./practice";
import { productEntries } from "./product";
import { ragEntries } from "./rag";
import { softwareEntries } from "./software";
import type { ComparisonEntry, KnowledgeEntry } from "../types";

export const KNOWLEDGE: KnowledgeEntry[] = [
  ...aiEntries,
  ...ragEntries,
  ...agentEntries,
  ...softwareEntries,
  ...productEntries,
  ...practiceEntries,
  ...appliedEntries,
];

export const COMPARISONS: ComparisonEntry[] = comparisons;

const byId = new Map(KNOWLEDGE.map((entry) => [entry.id, entry]));

export function entryById(id: string | null | undefined) {
  if (!id) return null;
  return byId.get(id) ?? null;
}
