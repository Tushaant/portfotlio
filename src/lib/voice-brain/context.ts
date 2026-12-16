import type { AgentTurn, Thread } from "./types";
import { bestEntry } from "./retrieve";
import { normalize } from "./text";
import { correctTranscript } from "./vocabulary";

const PORTFOLIO =
  /\b(tushant|sharma|oraczen|ivy|amey|dpi|dairy profit|farm credit|emb global|filmboard|byju|extramarks)\b/i;

export function priorTurns(history: AgentTurn[] | undefined, message: string): AgentTurn[] {
  const turns = (history ?? []).filter((turn) => turn && (turn.role === "user" || turn.role === "assistant"));
  const last = turns[turns.length - 1];
  if (last?.role === "user" && normalize(last.content) === normalize(message)) return turns.slice(0, -1);
  return turns;
}

export function portfolioEntity(text: string) {
  const match = text.match(/\b(ivy|amey|dpi|dairy profit(?: intelligence)?|farm credit(?: east)?|oraczen|tushant(?: sharma)?)\b/i);
  return match?.[0] ?? null;
}

export function isPortfolioQuestion(text: string) {
  const q = normalize(text);
  if (!q) return false;
  if (PORTFOLIO.test(q)) return true;
  if (/\b(who is he|about him|tell me about him|what does he|what has he|his experience|his work|his career|his leadership|his impact|his projects|what products has he|what technologies has he|what did he|business impact he)\b/.test(q)) {
    return true;
  }
  return false;
}

const FOLLOW =
  /^(why|how|what are (its|the)|what about|tell me more|go on|and |can you (expand|explain)|limitations|how can we|how is (it|that)|what's the difference|what is the difference|does it|is it|improve)/i;

export function isFollowUp(text: string) {
  const q = normalize(text);
  if (!q) return false;
  if (FOLLOW.test(q)) return true;
  if (/^(it|that|this|they|those)$/.test(q)) return true;
  const tokens = q.split(" ");
  if (tokens.length <= 8 && /\b(it|that|this|its|they|them|those)\b/.test(q)) return true;
  return false;
}

export function buildThread(history: AgentTurn[] | undefined, message: string): Thread {
  const turns = priorTurns(history, message);
  let topicId: string | null = null;
  let previousTopicId: string | null = null;
  let domain: Thread["domain"] = null;
  let entity: string | null = null;
  for (const turn of turns) {
    if (turn.role !== "user") continue;
    const correction = correctTranscript(turn.content, { topicId });
    const heard = correction.ambiguous ? turn.content : correction.corrected;
    const hit = bestEntry(heard);
    if (hit) {
      if (topicId && topicId !== hit.entry.id) previousTopicId = topicId;
      topicId = hit.entry.id;
      domain = hit.entry.domain;
    }
    if (isPortfolioQuestion(heard)) {
      domain = "portfolio";
      entity = portfolioEntity(heard) ?? entity;
    }
  }
  const lastUser = [...turns].reverse().find((turn) => turn.role === "user")?.content ?? "";
  const lastAssistant = [...turns].reverse().find((turn) => turn.role === "assistant")?.content ?? "";
  return { topicId, previousTopicId, domain, entity, lastUser, lastAssistant };
}
