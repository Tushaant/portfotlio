export type VoiceTrace = {
  raw: string;
  corrected: string | null;
  normalized: string;
  entities: string[];
  intent: string;
  topic: string | null;
  resolvedReference: string | null;
  domain: string;
  retrievedIds: string[];
  scores: number[];
  coverage: "supported" | "partial" | "ambiguous" | "unsupported";
  path: string;
  fallbackReason: string | null;
};

export function traceVoice(trace: VoiceTrace) {
  if (process.env.NODE_ENV !== "development") return;
  console.info(`[voice-trace] ${JSON.stringify(trace)}`);
}
