import type { KnowledgeEntry, VoiceIntent, VoiceScope } from "./types";
import { sentences, variant } from "./text";

export type Angle = "default" | "why" | "limits" | "improve" | "example" | "detail" | "opinion" | "brief" | "how";

export function angleOf(message: string): Angle {
  const q = message.toLowerCase();
  if (/\b(what do you think|do you think|which (approach |one )?is better|why do you disagree|challenge my)\b/.test(q)) {
    return "opinion";
  }
  if (/\b(limitation|limitations|downside|downsides|risks|weakness|weaknesses)\b/.test(q)) return "limits";
  if (/\b(how can we improve|how do we improve|how to improve|make it better)\b/.test(q)) return "improve";
  if (/\bwhy\b/.test(q)) return "why";
  if (/\b(for example|an example|give me an example)\b/.test(q)) return "example";
  if (/\b(in detail|step by step|how does|how do|explain|walk me through)\b/.test(q)) return "detail";
  return "default";
}

function lead(entry: KnowledgeEntry, seed: string) {
  const def = entry.definition.replace(/\.$/, "");
  if (/^(a|an|the)\b/i.test(def)) {
    return variant(seed, [`${entry.topic} is ${def}.`, `Put simply, ${entry.topic} is ${def}.`]);
  }
  if (def.toLowerCase().startsWith(entry.topic.toLowerCase())) {
    return def.endsWith(".") ? def : `${def}.`;
  }
  return `${def.charAt(0).toUpperCase()}${def.slice(1)}.`;
}

export function composeEntry(entry: KnowledgeEntry, angle: Angle, seed: string) {
  if (angle === "why") {
    return sentences(entry.why || lead(entry, seed), entry.explanation);
  }
  if (angle === "limits") {
    return sentences(
      `${entry.topic} has real limits.`,
      entry.limitations.join(" "),
      "Those are reasons to test it, not reasons to ignore it.",
    );
  }
  if (angle === "improve") {
    return sentences(entry.improve || entry.howItWorks, entry.limitations[0]);
  }
  if (angle === "example") {
    return sentences(entry.example, entry.explanation);
  }
  if (angle === "opinion") {
    return sentences(
      `I don't have personal experience here. This is the trade-off around ${entry.topic}.`,
      entry.advantages[0],
      entry.limitations[0],
      entry.example,
    );
  }
  if (angle === "brief") return lead(entry, seed);
  if (angle === "how") return sentences(entry.howItWorks, entry.example);
  if (angle === "detail") {
    return sentences(lead(entry, seed), entry.explanation, entry.howItWorks, entry.example);
  }
  return sentences(lead(entry, seed), entry.explanation, entry.example);
}

export function scopeFor(entry: KnowledgeEntry): VoiceScope {
  return entry.domain === "product" ? "APPROVED_PRODUCT_MANAGEMENT_KNOWLEDGE" : "APPROVED_AI_TECH_KNOWLEDGE";
}

export function intentFor(entry: KnowledgeEntry, follow: boolean, angle: Angle): VoiceIntent {
  if (angle === "opinion") return "OPINION_OR_DISCUSSION";
  if (angle === "example") return "EXAMPLE_REQUEST";
  if (follow) return "FOLLOW_UP";
  if (angle === "detail") return "EXPLANATION_REQUEST";
  if (entry.domain === "product") return "PRODUCT_MANAGEMENT";
  if (entry.domain === "business") return "BUSINESS";
  if (entry.domain === "banking") return "FINANCIAL_SERVICES";
  if (entry.domain === "data") return "DATA_ANALYTICS";
  if (entry.domain === "ai" || entry.domain === "tech") return "TECHNOLOGY";
  return "GENERAL_KNOWLEDGE";
}
