import { COMPARISONS, KNOWLEDGE, entryById } from "./knowledge";
import type { ComparisonEntry, KnowledgeEntry } from "./types";
import { hasPhrase, normalize } from "./text";

export type ScoredEntry = {
  entry: KnowledgeEntry;
  score: number;
  phrase: string;
};

function phraseScore(query: string, phrase: string) {
  if (!hasPhrase(query, phrase)) return 0;
  const words = normalize(phrase).split(" ").length;
  return 10 + Math.min(12, words * 4) + Math.min(8, phrase.length / 4);
}

export function scoreEntry(query: string, entry: KnowledgeEntry): ScoredEntry {
  const phrases = [entry.topic, ...entry.synonyms, ...entry.questions];
  let best = 0;
  let phrase = "";
  for (const candidate of phrases) {
    const score = phraseScore(query, candidate);
    if (score > best) {
      best = score;
      phrase = candidate;
    }
  }
  return { entry, score: best, phrase };
}

export function bestEntries(query: string, limit = 3): ScoredEntry[] {
  return KNOWLEDGE.map((entry) => scoreEntry(query, entry))
    .filter((hit) => hit.score >= 12)
    .sort((a, b) => b.score - a.score || b.phrase.length - a.phrase.length)
    .slice(0, limit);
}

export function bestEntry(query: string) {
  return bestEntries(query, 1)[0] ?? null;
}

export function findComparison(query: string, topicId?: string | null): ComparisonEntry | null {
  const normalized = normalize(query);
  let best: ComparisonEntry | null = null;
  let bestScore = 0;
  for (const item of COMPARISONS) {
    let score = 0;
    for (const phrase of item.phrases) {
      if (hasPhrase(normalized, phrase)) score = Math.max(score, 20 + phrase.length);
    }
    const left = entryById(item.a);
    const right = entryById(item.b);
    const leftHit = left ? scoreEntry(normalized, left).score >= 12 : false;
    const rightHit = right ? scoreEntry(normalized, right).score >= 12 : false;
    if (leftHit && rightHit) score = Math.max(score, 24);
    if (topicId && (item.a === topicId || item.b === topicId)) {
      const other = item.a === topicId ? right : left;
      if (other && scoreEntry(normalized, other).score >= 12) score = Math.max(score, 28);
      if (/\b(different|difference|versus|vs|compared)\b/.test(normalized) && other && hasPhrase(normalized, other.topic)) {
        score = Math.max(score, 30);
      }
    }
    if (score > bestScore) {
      best = item;
      bestScore = score;
    }
  }
  return bestScore >= 20 ? best : null;
}
