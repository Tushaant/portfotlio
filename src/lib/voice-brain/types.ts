import type { AgentTurn } from "../agent-types";

export type { AgentTurn };

export type KnowledgeDomain = "ai" | "tech" | "product" | "business" | "banking" | "data";

export type VoiceScope =
  | "VERIFIED_PORTFOLIO"
  | "APPROVED_AI_TECH_KNOWLEDGE"
  | "APPROVED_PRODUCT_MANAGEMENT_KNOWLEDGE"
  | "PARTIALLY_SUPPORTED"
  | "OUTSIDE_KNOWLEDGE_SCOPE"
  | "AMBIGUOUS"
  | "SOCIAL";

export type VoiceIntent =
  | "SOCIAL_CONVERSATION"
  | "GENERAL_KNOWLEDGE"
  | "TECHNOLOGY"
  | "PRODUCT_MANAGEMENT"
  | "BUSINESS"
  | "FINANCIAL_SERVICES"
  | "DATA_ANALYTICS"
  | "PORTFOLIO"
  | "PROJECT_SPECIFIC"
  | "FOLLOW_UP"
  | "OPINION_OR_DISCUSSION"
  | "EXPLANATION_REQUEST"
  | "COMPARISON_REQUEST"
  | "EXAMPLE_REQUEST"
  | "CLARIFICATION"
  | "REPEAT_REQUEST"
  | "GOODBYE"
  | "UNKNOWN";

export type KnowledgeEntry = {
  id: string;
  topic: string;
  domain: KnowledgeDomain;
  synonyms: string[];
  definition: string;
  explanation: string;
  howItWorks: string;
  example: string;
  advantages: string[];
  limitations: string[];
  related: string[];
  questions: string[];
  provenance: string;
  coverage: "full";
  why?: string;
  improve?: string;
};

export type ComparisonEntry = {
  id: string;
  a: string;
  b: string;
  phrases: string[];
  text: string;
};

export type VoiceAnswer = {
  answer: string;
  displayText: string;
  speechText: string;
  sources: string[];
  intent: VoiceIntent;
  scope: VoiceScope;
  knowledgeGap?: boolean;
  topic?: string;
};

export type Thread = {
  topicId: string | null;
  previousTopicId: string | null;
  domain: KnowledgeDomain | "portfolio" | null;
  entity: string | null;
  lastUser: string;
  lastAssistant: string;
};
