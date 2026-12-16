import { answerFromPortfolio } from "../agent";
import type { AgentTurn } from "../agent-types";
import { presentAnswer } from "../speech-renderer";
import { ambiguousAnswer, enforceThirdPerson, outsideAnswer, partialAnswer } from "./fallback";
import { buildThread, isFollowUp, isPortfolioQuestion, portfolioEntity } from "./context";
import { angleOf, composeEntry, intentFor, scopeFor } from "./compose";
import { entryById } from "./knowledge";
import { bestEntry, findComparison } from "./retrieve";
import { socialReply } from "./social";
import type { VoiceAnswer, VoiceIntent, VoiceScope } from "./types";
import { normalize } from "./text";

function pack(
  text: string,
  fields: { intent: VoiceIntent; scope: VoiceScope; sources: string[]; topic?: string; knowledgeGap?: boolean },
): VoiceAnswer {
  const presented = presentAnswer(text, 90);
  return {
    answer: presented.displayText,
    displayText: presented.displayText,
    speechText: presented.speechText,
    ...fields,
  };
}

function substantiveRemainder(message: string) {
  const rest = message.replace(/^(hi|hello|hey|good morning|good afternoon|good evening)\b[,!. ]*/i, "").trim();
  if (!rest || normalize(rest) === normalize(message)) return message;
  if (bestEntry(rest) || isPortfolioQuestion(rest) || isFollowUp(rest)) return rest;
  return message;
}

function portfolioReply(question: string, project: boolean): VoiceAnswer | null {
  const result = answerFromPortfolio(question, { channel: "voice", history: [] });
  const display = enforceThirdPerson(result.displayText || result.answer);
  const speech = enforceThirdPerson(result.speechText || display);
  const weak =
    result.knowledgeGap ||
    /I don't have that information available right now/i.test(display) ||
    /I don't have that specific detail/i.test(display);
  if (weak) return null;
  return {
    answer: display,
    displayText: display,
    speechText: speech,
    sources: result.sources ?? ["portfolio"],
    intent: project ? "PROJECT_SPECIFIC" : "PORTFOLIO",
    scope: "VERIFIED_PORTFOLIO",
    topic: result.topic,
    knowledgeGap: false,
  };
}

export function answerVoice(message: string, history: AgentTurn[] = []): VoiceAnswer {
  const asked = message.trim();
  if (!asked) {
    return pack("Ask me whenever you're ready.", {
      intent: "UNKNOWN",
      scope: "AMBIGUOUS",
      sources: ["voice.clarification"],
      knowledgeGap: false,
    });
  }

  const thread = buildThread(history, asked);
  const social = socialReply(asked, thread);
  if (social) {
    return pack(social.text, {
      intent: social.intent,
      scope: "SOCIAL",
      sources: ["voice.social"],
      topic: thread.topicId ?? undefined,
    });
  }

  const effective = substantiveRemainder(asked);
  const follow = isFollowUp(effective);
  const direct = bestEntry(effective);
  const comparison =
    /\b(versus|vs|difference|different|compared|compare)\b/i.test(effective)
      ? findComparison(effective, direct?.entry.id === thread.topicId ? thread.topicId : thread.topicId)
      : null;

  if (comparison && !(isPortfolioQuestion(effective) && /\b(his|he|tushant)\b/i.test(effective))) {
    return pack(comparison.text, {
      intent: "COMPARISON_REQUEST",
      scope: "APPROVED_AI_TECH_KNOWLEDGE",
      sources: [`compare.${comparison.id}`],
      topic: comparison.id,
    });
  }

  if (/\b(versus|vs|difference|different|compared|compare)\b/i.test(effective)) {
    const known = direct?.entry.topic || (thread.topicId ? entryById(thread.topicId)?.topic : "");
    if (known) {
      return pack(partialAnswer(known, effective), {
        intent: "COMPARISON_REQUEST",
        scope: "PARTIALLY_SUPPORTED",
        sources: ["voice.partial"],
        topic: direct?.entry.id,
        knowledgeGap: true,
      });
    }
  }

  const aboutPortfolio =
    isPortfolioQuestion(effective) ||
    (follow && thread.domain === "portfolio" && !direct);

  if (aboutPortfolio) {
    const entity = portfolioEntity(effective) || thread.entity;
    let question = follow && entity && !portfolioEntity(effective) ? `About ${entity}. ${effective}` : effective;
    question = question.replace(/\bdpi\b/gi, "Dairy Profit Intelligence");
    if (/^what is\b/i.test(question) && /\b(ivy|amey|dairy profit|oraczen|tushant)\b/i.test(question)) {
      question = question.replace(/^what is\b/i, "Tell me about");
    }
    const project = /\b(ivy|amey|dpi|dairy profit|farm credit)\b/i.test(`${question} ${entity ?? ""}`);
    const portfolio = portfolioReply(question, project);
    if (portfolio) return portfolio;
  }

  const entry = direct?.entry || (follow ? entryById(thread.topicId) : null);
  if (!entry && follow) {
    return pack(ambiguousAnswer(effective), {
      intent: "CLARIFICATION",
      scope: "AMBIGUOUS",
      sources: ["voice.clarification"],
    });
  }

  if (entry && (direct || follow)) {
    const switched = Boolean(direct && thread.topicId && direct.entry.id !== thread.topicId);
    const angle = angleOf(effective);
    const text = composeEntry(entry, angle, effective);
    return pack(text, {
      intent: intentFor(entry, follow && !switched, angle),
      scope: scopeFor(entry),
      sources: [`knowledge.${entry.id}`],
      topic: entry.id,
    });
  }

  return pack(outsideAnswer(effective), {
    intent: "UNKNOWN",
    scope: "OUTSIDE_KNOWLEDGE_SCOPE",
    sources: ["voice.outside", "cms.contact"],
    knowledgeGap: true,
  });
}
