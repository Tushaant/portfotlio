import { comparison } from "./schema";

export const comparisons = [
  comparison({
    id: "rag-vs-fine-tuning",
    a: "rag",
    b: "fine-tuning",
    phrases: ["rag versus fine-tuning", "rag vs fine-tuning", "difference between rag and fine-tuning", "rag or fine-tuning"],
    text: "RAG and fine-tuning solve different problems. RAG looks up current or private information at answer time, so facts can change without retraining. Fine-tuning changes the model's weights so a style or a narrow skill becomes more reliable. Use RAG for facts that live in documents. Use fine-tuning for a repeated behavior. Using fine-tuning as a filing cabinet for policies is how those policies go stale.",
  }),
  comparison({
    id: "semantic-vs-keyword",
    a: "semantic-search",
    b: "keyword-search",
    phrases: ["semantic search versus keyword", "semantic vs keyword", "keyword versus semantic", "difference between semantic and keyword"],
    text: "Keyword search matches the words you typed, which is what you want for a code, a product name, or a required phrase. Semantic search matches meaning, so a paraphrase can still find the passage. Each misses what the other catches. That is why hybrid search runs both.",
  }),
  comparison({
    id: "hybrid-vs-vector",
    a: "hybrid-search",
    b: "semantic-search",
    phrases: ["hybrid search versus vector", "hybrid versus vector", "hybrid vs semantic", "difference between hybrid and vector"],
    text: "Vector search, or semantic search, is one method: nearest embeddings. Hybrid search is that method plus keyword search, merged into one list. Hybrid is not a different kind of database magic. It is the decision to stop trusting either list alone.",
  }),
  comparison({
    id: "hybrid-vs-rag",
    a: "hybrid-search",
    b: "rag",
    phrases: ["hybrid search versus rag", "hybrid vs rag", "different from rag", "difference between hybrid search and rag", "how is hybrid search different from rag", "how is rag different from hybrid search"],
    text: "Hybrid search is a retrieval technique. It combines keyword matching with semantic matching so the right passage is more likely to surface. RAG is the broader architecture. RAG retrieves information, by hybrid search or by some other method, and then uses that information to ground a language model's answer. You can do hybrid search without generating anything, and you can do RAG with a weaker search. They are not interchangeable.",
  }),
  comparison({
    id: "llm-vs-agent",
    a: "llm",
    b: "ai-agent",
    phrases: ["llm versus agent", "llm vs agent", "difference between an llm and an agent", "language model versus agent"],
    text: "A large language model produces text from a prompt. An AI agent wraps a model in a loop with a goal and tools, so it can take steps and look at the results. The model is the language component. The agent is the system that decides to call a tool and continue. An agent is not smarter text. It is more moving parts.",
  }),
  comparison({
    id: "agent-vs-workflow",
    a: "ai-agent",
    b: "agentic-ai",
    phrases: ["agent versus agentic", "agent vs workflow", "ai agent versus agentic workflow", "difference between an agent and an agentic workflow"],
    text: "An AI agent is a component that can plan and use tools. An agentic workflow is the designed path around it: which steps exist, which are automatic, and which wait for a person. You can have a workflow with no free-roaming agent, and you can have an agent with no disciplined workflow. The workflow is where the risk is bounded.",
  }),
  comparison({
    id: "automation-vs-autonomy",
    a: "workflow-automation",
    b: "autonomous-systems",
    phrases: ["automation versus autonomous", "automation vs autonomy", "traditional automation versus autonomous", "difference between automation and autonomy"],
    text: "Automation follows a path you designed. A trigger fires, and the steps are known. Autonomy chooses actions as conditions change, with less approval on each step. Most enterprise processes should be automated with explicit exceptions, not autonomous. The difference is who is allowed to decide the next action.",
  }),
  comparison({
    id: "mcp-vs-api",
    a: "mcp",
    b: "api",
    phrases: ["mcp versus api", "mcp vs api", "difference between mcp and an api", "mcp or api"],
    text: "An API is a general contract for one system to request something from another. MCP is a protocol for AI applications to discover and call tools and context in a standard way. An MCP server often sits in front of ordinary APIs. MCP does not replace REST, and an API does not know it is being used by a model.",
  }),
  comparison({
    id: "tool-vs-mcp",
    a: "tool-calling",
    b: "mcp",
    phrases: ["tool calling versus mcp", "function calling vs mcp", "difference between tool calling and mcp"],
    text: "Tool calling is the model asking the application to run a function with arguments. MCP is one way to connect and describe those tools to the host. You can have tool calling against a private function with no MCP server. You can expose a tool through MCP and still validate every call in your application.",
  }),
  comparison({
    id: "traditional-vs-ai-automation",
    a: "workflow-automation",
    b: "agentic-ai",
    phrases: ["traditional automation versus ai", "ai-powered automation", "difference between traditional automation and ai"],
    text: "Traditional automation executes rules you wrote. AI-powered automation can classify, extract, or draft inside a step because the input is messy language or documents. The workflow around that step should stay explicit. Adding a model is not a reason to let the process invent its own path.",
  }),
];
