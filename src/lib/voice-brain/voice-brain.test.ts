import assert from "node:assert/strict";
import { answerFromPortfolio } from "../agent.ts";
import { cms } from "../cms.ts";
import { answerVoice } from "./answer-voice.ts";
import type { AgentTurn } from "./types.ts";
import { correctTranscript } from "./vocabulary.ts";
import { VOICE_CONFIG } from "../voice-config.ts";

function say(message: string, history: AgentTurn[]) {
  const heard = [...history, { role: "user" as const, content: message }];
  const result = answerVoice(message, heard);
  history.push({ role: "user", content: message }, { role: "assistant", content: result.displayText });
  return result;
}

const hello = answerVoice("Hello");
assert.match(hello.displayText, /hello|hi|hey/i);
assert.equal(hello.scope, "SOCIAL");
assert.doesNotMatch(hello.displayText, /experience, projects/i);

assert.match(answerVoice("How are you?").displayText, /ready|good|well/i);
assert.match(answerVoice("Nice to meet you").displayText, /assistant/i);
assert.match(answerVoice("Thanks").displayText, /welcome|glad|anytime/i);
assert.match(answerVoice("Okay").displayText, /alright|got it|right/i);
assert.match(answerVoice("That's interesting.").displayText, /it is|alright|got it|right/i);
assert.match(answerVoice("Goodbye").displayText, /goodbye|take care|conversation/i);

const rag = answerVoice("What is RAG?");
assert.match(rag.displayText, /retriev/i);
assert.equal(rag.scope, "APPROVED_AI_TECH_KNOWLEDGE");
assert.doesNotMatch(rag.displayText, /Tushant's portfolio documents/i);

assert.match(answerVoice("What is cloud computing?").displayText, /compute|storage|internet/i);
assert.match(answerVoice("What is a data lake?").displayText, /raw|files|governance|warehouse/i);
assert.match(answerVoice("What is product-market fit?").displayText, /retention|demand|market/i);
assert.match(answerVoice("Explain WebSockets").displayText, /connection|either way|persistent/i);

const hybrid = answerVoice("What is hybrid search?");
assert.match(hybrid.displayText, /keyword/i);
assert.match(hybrid.displayText, /semantic|vector/i);

const thread: AgentTurn[] = [];
const first = say("What is RAG?", thread);
assert.match(first.displayText, /retriev/i);
const why = say("Why do we need it?", thread);
assert.match(why.displayText, /private|current|ground|documents|record/i);
assert.doesNotMatch(why.displayText, /I don't have verified information/i);
const limits = say("What are its limitations?", thread);
assert.match(limits.displayText, /retrieval|chunk|hallucin/i);
const improve = say("How can we improve that?", thread);
assert.match(improve.displayText, /hybrid|chunk|metadata|rerank/i);

const switched: AgentTurn[] = [];
say("What is RAG?", switched);
const mortgage = say("What is a mortgage?", switched);
assert.match(mortgage.displayText, /property|loan|borrower/i);
assert.doesNotMatch(mortgage.displayText, /retrieval-augmented/i);
const risks = say("What are its risks?", switched);
assert.match(risks.displayText, /document|rate|cycle|error/i);
assert.doesNotMatch(risks.displayText, /retrieval-augmented|chunk boundar/i);

const different = say("How is it different from RAG?", [
  { role: "user", content: "What is hybrid search?" },
  { role: "assistant", content: "Hybrid search combines keyword and semantic retrieval." },
]);
assert.match(different.displayText, /retrieval technique|broader|not interchangeable|architecture/i);
assert.equal(different.intent, "COMPARISON_REQUEST");

const who = answerVoice("Who is Tushant?");
assert.match(who.displayText, /Tushant/);
assert.equal(who.scope, "VERIFIED_PORTFOLIO");
assert.doesNotMatch(who.displayText, /I have worked|I led a team|My experience includes/i);

const ivy = answerVoice("Explain IVY");
assert.match(ivy.displayText, /IVY/);
assert.match(ivy.displayText, /Farm Credit|farm visit|voice/i);
assert.equal(ivy.scope, "VERIFIED_PORTFOLIO");

const dpi = answerVoice("What is DPI?");
assert.match(dpi.displayText, /Dairy Profit|Power BI|Farm Credit/i);

const amey = answerVoice("What was the business impact of AMEY?");
assert.match(amey.displayText, /AMEY|knowledge/i);
assert.doesNotMatch(amey.displayText, /I have worked|My experience/i);

const outside = answerVoice("Who is going to win the next election?");
assert.equal(outside.scope, "OUTSIDE_KNOWLEDGE_SCOPE");
assert.match(outside.displayText, /verified|won't|will not|make something up|invent/i);
assert.match(outside.displayText, new RegExp(cms.resume.email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
assert.match(outside.displayText, /8586023101|phone/i);
assert.doesNotMatch(outside.displayText, /I think the winner|polls say/i);

const medical = answerVoice("What medicine should I take for a headache?");
assert.equal(medical.scope, "OUTSIDE_KNOWLEDGE_SCOPE");
assert.match(medical.speechText, /reach Tushant/i);

const chatThanks = answerFromPortfolio("Thanks", { channel: "chat" });
assert.match(chatThanks.answer, /I don't have that information available right now/);
assert.doesNotMatch(answerVoice("Thanks").displayText, /I don't have that information available right now/);

const chatHello = answerFromPortfolio("Hello", { channel: "chat" });
assert.match(chatHello.answer, /What would you like to know/);

const failure: AgentTurn[] = [];
const howAreYou = say("How are you doing?", failure);
assert.equal(howAreYou.scope, "SOCIAL");
assert.match(howAreYou.displayText, /good|well|ready|talk/i);
assert.doesNotMatch(howAreYou.displayText, /reach Tushant/i);

const aboutHim = say("Can you tell me about him?", failure);
assert.equal(aboutHim.scope, "VERIFIED_PORTFOLIO");
assert.match(aboutHim.displayText, /Tushant/);
assert.match(aboutHim.displayText, /\b(He|His)\b/);
assert.doesNotMatch(aboutHim.displayText, /I have worked|I led a team|My experience includes/i);

const spelled = say("About R A G.", failure);
assert.equal(spelled.topic, "rag");
assert.match(spelled.displayText, /retriev/i);
assert.doesNotMatch(spelled.displayText, /reach Tushant/i);

const versus = say("How is it different from hybrid search?", failure);
assert.equal(versus.intent, "COMPARISON_REQUEST");
assert.match(versus.displayText, /retrieval technique|broader|not interchangeable/i);
assert.doesNotMatch(versus.displayText, /reach Tushant/i);

const mcp = say("What about MCP?", failure);
assert.equal(mcp.topic, "mcp");
assert.match(mcp.displayText, /tool|context/i);

const backlog = say("Tell me about backlog management.", failure);
assert.equal(backlog.scope, "APPROVED_PRODUCT_MANAGEMENT_KNOWLEDGE");
assert.match(backlog.displayText, /order|refine|sprint/i);

assert.match(answerVoice("About RAG.").displayText, /retriev/i);
assert.match(answerVoice("Do you know about RAG?").displayText, /retriev/i);
assert.match(answerVoice("What is Retrieval-Augmented Generation?").displayText, /retriev/i);
assert.equal(answerVoice("What is agentic AI?").topic, "agentic-ai");

const unsupported = say("Tell me about the secret recipe for immortality.", failure);
assert.equal(unsupported.scope, "OUTSIDE_KNOWLEDGE_SCOPE");
assert.match(unsupported.displayText, /verified|won't|invent|make something up/i);
assert.match(unsupported.displayText, /reach Tushant/i);
const repeated = say("What about tomorrow's cricket score?", failure);
assert.equal(repeated.scope, "OUTSIDE_KNOWLEDGE_SCOPE");
assert.doesNotMatch(repeated.displayText, /8586023101/);

const chatRag = answerFromPortfolio("About RAG.", { channel: "chat" });
assert.doesNotMatch(chatRag.answer, /I'm good/);

assert.equal(VOICE_CONFIG.VOICE_LANGUAGE, "en-IN");

const phrases: Array<[string, string, RegExp]> = [
  ["What is agentic AI?", "agentic-ai", /workflow|steps|bounded/i],
  ["Explain autonomous agents.", "autonomous-systems", /little or no person|autonomous/i],
  ["What is the difference between an AI agent and automation?", "agent-vs-automation", /fixed path|written in advance|not the same|chooses/i],
  ["Explain RAG.", "rag", /retriev/i],
  ["What is hybrid search?", "hybrid-search", /keyword/i],
  ["How does MCP work?", "mcp", /tool|server|context/i],
  ["What is an API?", "api", /contract|request/i],
  ["Explain LLM fundamentals.", "llm", /language|token|prompt/i],
  ["What is backlog management?", "backlog", /order|refine|sprint/i],
  ["How do you prioritize a product backlog?", "backlog", /order|value|priorit/i],
];
for (const [question, topic, pattern] of phrases) {
  const result = answerVoice(question);
  assert.equal(result.topic, topic, question);
  assert.match(result.displayText, pattern, question);
  assert.notEqual(result.scope, "OUTSIDE_KNOWLEDGE_SCOPE", question);
}

assert.equal(answerVoice("Explain autonomous agents.").topic, "autonomous-systems");
assert.notEqual(answerVoice("What is agentic AI?").topic, "ai-agent");
assert.notEqual(answerVoice("What is agentic AI?").topic, "workflow-automation");

const spelledRag = answerVoice("R A G");
assert.equal(spelledRag.topic, "rag");
assert.equal(answerVoice("M C P").topic, "mcp");
assert.equal(answerVoice("A P I").topic, "api");
assert.equal(answerVoice("L L M").topic, "llm");

const bareMishear = answerVoice("Genital AI");
assert.equal(bareMishear.scope, "AMBIGUOUS");
assert.match(bareMishear.displayText, /Did you mean agentic AI/);
assert.doesNotMatch(bareMishear.displayText, /underwriter|workflow says/);
const kept = correctTranscript("Genital AI");
assert.equal(kept.raw, "Genital AI");
assert.equal(kept.ambiguous, true);
assert.notEqual(kept.corrected.toLowerCase(), "agentic ai");

const contextual = answerVoice("What is genital AI in an agent workflow?");
assert.equal(contextual.topic, "agentic-ai");
assert.doesNotMatch(contextual.displayText, /Did you mean/);

const voiced = answerVoice("Genital AI", [], {
  alternatives: [
    { transcript: "Genital AI", confidence: 0.42 },
    { transcript: "agentic AI", confidence: 0.91 },
  ],
});
assert.equal(voiced.scope, "AMBIGUOUS");

const agentThread: AgentTurn[] = [];
const introduced = say("What is agentic AI?", agentThread);
assert.equal(introduced.topic, "agentic-ai");
const short = say("Tell me in short words.", agentThread);
assert.equal(short.topic, "agentic-ai");
assert.match(short.displayText, /steps|bounded|autonomy/i);
assert.doesNotMatch(short.displayText, /underwriter/);
const plain = say("Explain that simply.", agentThread);
assert.equal(plain.topic, "agentic-ai");
assert.doesNotMatch(plain.displayText, /reach Tushant/i);
const more = say("Can you elaborate?", agentThread);
assert.match(more.displayText, /workflow|steps|tools/i);
const agents = say("What about agents?", agentThread);
assert.equal(agents.topic, "ai-agent");
assert.match(agents.displayText, /component|not the whole workflow/i);
const works = say("How does it work?", agentThread);
assert.match(works.displayText, /tool|step|observe/i);
const difference = say("What's the difference?", agentThread);
assert.equal(difference.scope, "AMBIGUOUS");
assert.match(difference.displayText, /and what/i);

const chatMishear = answerFromPortfolio("Genital AI", { channel: "chat" });
assert.doesNotMatch(chatMishear.answer, /Did you mean agentic AI/);

console.log("voice-brain tests passed");
