import { answerFromPortfolio } from "../agent";
import type { AgentTurn } from "../agent-types";
import { presentAnswer } from "../speech-renderer";
import { ambiguousAnswer, enforceThirdPerson, outsideAnswer, partialAnswer } from "./fallback";
import { buildThread, isFollowUp, isPortfolioQuestion, portfolioEntity } from "./context";
import { angleOf, composeEntry, intentFor, scopeFor, type Angle } from "./compose";
import { entryById } from "./knowledge";
import { bestEntries, findComparison } from "./retrieve";
import { socialReply } from "./social";
import { traceVoice, type VoiceTrace } from "./trace";
import type { Thread, VoiceAnswer, VoiceIntent, VoiceScope } from "./types";
import { normalize } from "./text";
import { correctTranscript, type TranscriptAlternative } from "./vocabulary";

const AGENT_TOPICS = new Set(["agentic-ai", "ai-agent", "autonomous-systems", "workflow-automation", "multi-agent"]);

function pack(
  text: string,
  fields: { intent: VoiceIntent; scope: VoiceScope; sources: string[]; topic?: string; knowledgeGap?: boolean },
  maxWords = 90,
): VoiceAnswer {
  const presented = presentAnswer(text, maxWords);
  return {
    answer: presented.displayText,
    displayText: presented.displayText,
    speechText: presented.speechText,
    ...fields,
  };
}

const INCOMPLETE =
  /^(about|tell me|tell me about|what about|how about|explain|can you|can you tell me|do you know|do you know about|what is|what's|how is it|how is that)$/;

function isIncomplete(text: string) {
  return INCOMPLETE.test(text);
}

function personQuestion(text: string) {
  return /\b(about him|tell me about him|who is he|what does he|what has he|his experience|his work|his career|his projects|he built|he do)\b/.test(
    text,
  );
}

function portfolioPrompt(text: string) {
  if (/\bwhat does he do\b/.test(text)) return "what does he do now";
  if (/\bwhat has he built\b|\bwhat did he build\b|\bhe built\b/.test(text)) return "tell me about his projects";
  if (/\bhis experience\b|\bhis career\b|\bhis work\b/.test(text)) return "Tell me about Tushant's career";
  return "Tell me about Tushant";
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

function finish(answer: VoiceAnswer, trace: VoiceTrace): VoiceAnswer {
  trace.intent = answer.intent;
  trace.domain = answer.scope;
  trace.topic = answer.topic ?? trace.topic;
  traceVoice(trace);
  return answer;
}

function discourseMove(text: string, thread: Thread): { angle: Angle; topicId: string; preface?: string } | { clarify: string } | null {
  const brief = /^(tell me in short words|in short words|explain that simply|explain simply|say that simply|keep it short|in short)$/.test(text);
  const elaborate = /^(can you elaborate|please elaborate|elaborate|go deeper|in more detail)$/.test(text);
  const how = /^how does (it|that) work$/.test(text);
  const bareDifference = /^(what is the difference|what's the difference)$/.test(text);
  const aboutAgents = /^what about (ai )?agents$/.test(text);
  if (!brief && !elaborate && !how && !bareDifference && !aboutAgents) return null;
  if (aboutAgents) {
    const explicit = /^what about ai agents$/.test(text);
    if (!explicit && (!thread.topicId || !AGENT_TOPICS.has(thread.topicId))) {
      return { clarify: "Do you mean an AI agent, agentic AI, or automation?" };
    }
    const preface =
      thread.topicId === "agentic-ai"
        ? "An AI agent is one component inside agentic AI, not the whole workflow."
        : thread.topicId === "workflow-automation"
          ? "Automation follows a fixed path. An AI agent chooses steps and can use tools. They are not the same thing."
          : thread.topicId === "autonomous-systems"
            ? "An autonomous agent acts with little review. An AI agent can still stop for a person."
            : undefined;
    return { angle: "brief", topicId: "ai-agent", preface };
  }
  if (!thread.topicId) return { clarify: "Which part should I stay with?" };
  if (bareDifference) return { clarify: `Difference between ${entryById(thread.topicId)?.topic ?? "that"} and what?` };
  if (brief) return { angle: "brief", topicId: thread.topicId };
  if (how) return { angle: "how", topicId: thread.topicId };
  return { angle: "detail", topicId: thread.topicId };
}

export function answerVoice(
  message: string,
  history: AgentTurn[] = [],
  options: { alternatives?: TranscriptAlternative[] } = {},
): VoiceAnswer {
  const raw = message.trim();
  const thread: Thread = buildThread(history, raw);
  const correction = correctTranscript(raw, { topicId: thread.topicId, alternatives: options.alternatives });
  const normalized = normalize(correction.ambiguous ? raw : correction.corrected);
  const hits = normalized && !correction.ambiguous ? bestEntries(normalized, 3) : [];
  const trace: VoiceTrace = {
    raw,
    corrected: correction.ambiguous ? null : correction.corrected,
    normalized,
    entities: [],
    intent: "UNKNOWN",
    topic: thread.topicId,
    resolvedReference: null,
    domain: thread.domain ?? "none",
    retrievedIds: hits.map((hit) => hit.entry.id),
    scores: hits.map((hit) => Number(hit.score.toFixed(2))),
    coverage: "unsupported",
    path: "unresolved",
    fallbackReason: null,
  };

  if (correction.ambiguous && correction.clarification) {
    trace.coverage = "ambiguous";
    trace.path = "clarification";
    trace.fallbackReason = "ambiguous_transcript";
    trace.entities = correction.applied;
    return finish(
      pack(correction.clarification, {
        intent: "CLARIFICATION",
        scope: "AMBIGUOUS",
        sources: ["voice.vocabulary"],
      }),
      trace,
    );
  }

  if (!normalized) {
    trace.coverage = "ambiguous";
    trace.path = "clarification";
    trace.fallbackReason = "empty_transcript";
    return finish(
      pack("Ask me whenever you're ready.", {
        intent: "CLARIFICATION",
        scope: "AMBIGUOUS",
        sources: ["voice.clarification"],
      }),
      trace,
    );
  }

  const social = socialReply(normalized, thread);
  if (social) {
    trace.coverage = "supported";
    trace.path = "social";
    trace.entities = ["social"];
    return finish(
      pack(social.text, {
        intent: social.intent,
        scope: "SOCIAL",
        sources: ["voice.social"],
        topic: thread.topicId ?? undefined,
      }),
      trace,
    );
  }

  const aboutPerson = personQuestion(normalized);
  if (aboutPerson) trace.entities.push("person:tushant");
  trace.resolvedReference = aboutPerson ? "Tushant" : null;

  const discourse = discourseMove(normalized, thread);
  if (discourse && "clarify" in discourse) {
    trace.coverage = "ambiguous";
    trace.path = "clarification";
    trace.fallbackReason = "ambiguous_follow_up";
    trace.resolvedReference = thread.topicId;
    return finish(
      pack(discourse.clarify, {
        intent: "CLARIFICATION",
        scope: "AMBIGUOUS",
        sources: ["voice.clarification"],
        topic: thread.topicId ?? undefined,
      }),
      trace,
    );
  }
  if (discourse && "topicId" in discourse) {
    const entry = entryById(discourse.topicId);
    if (entry) {
      const body = composeEntry(entry, discourse.angle, normalized);
      trace.coverage = "supported";
      trace.path = "knowledge";
      trace.resolvedReference = discourse.topicId;
      trace.retrievedIds = [entry.id];
      return finish(
        pack([discourse.preface, body].filter(Boolean).join(" "), {
          intent: discourse.angle === "brief" ? "FOLLOW_UP" : "EXPLANATION_REQUEST",
          scope: scopeFor(entry),
          sources: [`knowledge.${entry.id}`],
          topic: entry.id,
        }, discourse.angle === "brief" ? 45 : 90),
        trace,
      );
    }
  }

  if (isIncomplete(normalized)) {
    trace.coverage = "ambiguous";
    trace.path = "clarification";
    trace.fallbackReason = "incomplete_utterance";
    return finish(
      pack("What should I tell you about?", {
        intent: "CLARIFICATION",
        scope: "AMBIGUOUS",
        sources: ["voice.clarification"],
      }),
      trace,
    );
  }

  const effective = normalized;
  const follow = isFollowUp(effective);
  const anaphora =
    /\b(it|that|this|its|they|them|those)\b/.test(effective) ||
    /^(why|how can we|tell me more|go on)\b/.test(effective);
  const direct = hits[0] ?? null;
  const comparisonAsked = /\b(versus|vs|difference|different|compared|compare)\b/.test(effective);
  const comparison = comparisonAsked ? findComparison(effective, thread.topicId) : null;

  if (comparison && !aboutPerson) {
    trace.coverage = "supported";
    trace.path = "comparison";
    trace.retrievedIds = [comparison.id, comparison.a, comparison.b];
    trace.resolvedReference = thread.topicId;
    return finish(
      pack(comparison.text, {
        intent: "COMPARISON_REQUEST",
        scope: "APPROVED_AI_TECH_KNOWLEDGE",
        sources: [`compare.${comparison.id}`],
        topic: thread.topicId ?? comparison.id,
      }),
      trace,
    );
  }

  if (comparisonAsked && !aboutPerson) {
    const known = direct?.entry.topic || (thread.topicId ? entryById(thread.topicId)?.topic : "");
    if (known && direct) {
      trace.coverage = "partial";
      trace.path = "partial";
      trace.fallbackReason = "comparison_missing_one_side";
      return finish(
        pack(partialAnswer(known, effective), {
          intent: "COMPARISON_REQUEST",
          scope: "PARTIALLY_SUPPORTED",
          sources: ["voice.partial"],
          topic: direct.entry.id,
          knowledgeGap: true,
        }),
        trace,
      );
    }
  }

  const aboutPortfolio = aboutPerson || isPortfolioQuestion(effective) || (follow && thread.domain === "portfolio" && !direct);
  if (aboutPortfolio) {
    const entity = portfolioEntity(effective) || thread.entity;
    let question = aboutPerson ? portfolioPrompt(effective) : effective;
    if (!aboutPerson && follow && entity && !portfolioEntity(effective)) question = `About ${entity}. ${effective}`;
    question = question.replace(/\bdpi\b/gi, "Dairy Profit Intelligence");
    if (/^what is\b/i.test(question) && /\b(ivy|amey|dairy profit|oraczen|tushant)\b/i.test(question)) {
      question = question.replace(/^what is\b/i, "Tell me about");
    }
    const project = /\b(ivy|amey|dpi|dairy profit|farm credit)\b/i.test(`${question} ${entity ?? ""}`);
    const portfolio = portfolioReply(question, project);
    if (portfolio) {
      trace.coverage = "supported";
      trace.path = "portfolio";
      trace.retrievedIds = portfolio.sources;
      trace.entities.push(entity ?? "tushant");
      return finish(portfolio, trace);
    }
    if (aboutPerson) {
      trace.coverage = "ambiguous";
      trace.path = "clarification";
      trace.fallbackReason = "unresolved_person";
      return finish(
        pack("Do you mean Tushant?", {
          intent: "CLARIFICATION",
          scope: "AMBIGUOUS",
          sources: ["voice.clarification"],
        }),
        trace,
      );
    }
  }

  const entry = direct?.entry || (anaphora ? entryById(thread.topicId) : null);
  if (!entry && anaphora) {
    trace.coverage = "ambiguous";
    trace.path = "clarification";
    trace.fallbackReason = "unresolved_reference";
    return finish(
      pack(ambiguousAnswer(effective), {
        intent: "CLARIFICATION",
        scope: "AMBIGUOUS",
        sources: ["voice.clarification"],
      }),
      trace,
    );
  }

  if (entry && (direct || follow)) {
    const switched = Boolean(direct && thread.topicId && direct.entry.id !== thread.topicId);
    const angle = angleOf(effective);
    trace.coverage = "supported";
    trace.path = "knowledge";
    trace.retrievedIds = [entry.id];
    trace.scores = direct ? [Number(direct.score.toFixed(2))] : trace.scores;
    trace.resolvedReference = anaphora ? entry.id : trace.resolvedReference;
    return finish(
      pack(composeEntry(entry, angle, effective), {
        intent: intentFor(entry, follow && !switched, angle),
        scope: scopeFor(entry),
        sources: [`knowledge.${entry.id}`],
        topic: entry.id,
      }),
      trace,
    );
  }

  const offered = /reach Tushant|contact section on his portfolio/i.test(thread.lastAssistant);
  trace.coverage = "unsupported";
  trace.path = "outside";
  trace.fallbackReason = "no_supported_entry";
  return finish(
    pack(outsideAnswer(effective, offered), {
      intent: "UNKNOWN",
      scope: "OUTSIDE_KNOWLEDGE_SCOPE",
      sources: ["voice.outside", "cms.contact"],
      knowledgeGap: true,
    }),
    trace,
  );
}
