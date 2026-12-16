export type TranscriptAlternative = {
  transcript: string;
  confidence?: number;
};

export type TranscriptCorrection = {
  raw: string;
  corrected: string;
  changed: boolean;
  ambiguous: boolean;
  clarification: string | null;
  applied: string[];
};

const AGENT_TOPICS = new Set([
  "agentic-ai",
  "ai-agent",
  "autonomous-systems",
  "workflow-automation",
  "multi-agent",
]);

const CANONICAL_PHRASES = [
  "agentic ai",
  "ai agent",
  "autonomous agent",
  "retrieval-augmented generation",
  "hybrid search",
  "model context protocol",
  "large language model",
];

function hasAgentContext(text: string, topicId: string | null) {
  if (topicId && AGENT_TOPICS.has(topicId)) return true;
  return /\b(agent|agents|agentic|autonomous|automation|workflow|multi-agent)\b/i.test(text);
}

function applyAcronyms(text: string, applied: string[]) {
  const rules: Array<[RegExp, string, string]> = [
    [/\br\s+a\s+g\b/gi, "RAG", "rag"],
    [/\bm\s+c\s+p\b/gi, "MCP", "mcp"],
    [/\ba\s+p\s+i\b/gi, "API", "api"],
    [/\bl\s+l\s+m\b/gi, "LLM", "llm"],
    [/\bs\s+q\s+l\b/gi, "SQL", "sql"],
    [/\bs\s+s\s+o\b/gi, "SSO", "sso"],
    [/\ba\s+i\b/gi, "AI", "ai"],
  ];
  let next = text;
  for (const [pattern, replacement, id] of rules) {
    if (pattern.test(next)) {
      pattern.lastIndex = 0;
      next = next.replace(pattern, replacement);
      applied.push(id);
    }
  }
  return next;
}

function alternativeCorrection(raw: string, corrected: string, alternatives: TranscriptAlternative[] | undefined, topicId: string | null) {
  const usable = (alternatives ?? []).filter((item) => {
    const confidence = item.confidence;
    return item.transcript?.trim() && typeof confidence === "number" && confidence > 0;
  });
  if (!usable.length) return null;
  const rawFold = raw.toLowerCase();
  const candidates = usable.filter((item) => {
    const text = item.transcript.toLowerCase();
    if (text === rawFold) return false;
    return CANONICAL_PHRASES.some((phrase) => text.includes(phrase) && !rawFold.includes(phrase));
  });
  if (candidates.length !== 1) return candidates.length > 1 ? "ambiguous" : null;
  const chosen = candidates[0];
  if (!chosen) return null;
  const topConfidence = alternatives?.find((item) => item.transcript.trim() === raw.trim())?.confidence;
  if (typeof topConfidence === "number" && topConfidence > 0 && chosen.confidence! <= topConfidence) return null;
  if (/\bgenital\b/i.test(raw) && !hasAgentContext(raw, topicId)) return "ambiguous";
  return chosen.transcript;
}

export function correctTranscript(
  raw: string,
  context: { topicId?: string | null; alternatives?: TranscriptAlternative[] } = {},
): TranscriptCorrection {
  const original = raw ?? "";
  const applied: string[] = [];
  let corrected = applyAcronyms(original, applied);
  const topicId = context.topicId ?? null;
  const genital = /\bgenital\s+ai\b/i.test(corrected);

  if (/^what about agents[?.!]*$/i.test(corrected.trim()) && topicId && AGENT_TOPICS.has(topicId)) {
    corrected = "What about AI agents";
    applied.push("ai-agent");
  }

  if (genital && hasAgentContext(corrected, topicId)) {
    corrected = corrected.replace(/\bgenital\s+ai\b/gi, "agentic AI");
    applied.push("agentic-ai");
  }

  const fromAlternative = applied.includes("agentic-ai")
    ? null
    : alternativeCorrection(original, corrected, context.alternatives, topicId);
  if (fromAlternative && fromAlternative !== "ambiguous") {
    corrected = fromAlternative;
    applied.push("recognition-alternative");
  }

  const stillGenital = /\bgenital\s+ai\b/i.test(corrected);
  const ambiguous = stillGenital || fromAlternative === "ambiguous";
  return {
    raw: original,
    corrected: ambiguous ? applyAcronyms(original, []) : corrected,
    changed: !ambiguous && corrected !== original,
    ambiguous,
    clarification: ambiguous
      ? "Did you mean agentic AI? I don't want to change that wording unless that's the topic."
      : null,
    applied: ambiguous ? applied.filter((item) => item !== "agentic-ai") : applied,
  };
}
