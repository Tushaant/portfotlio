import { NextRequest, NextResponse } from "next/server";
import { answerFromPortfolio, type AgentChannel, type AgentTurn } from "@/lib/agent";
import { answerVoice } from "@/lib/voice-brain/answer-voice";
import type { TranscriptAlternative } from "@/lib/voice-brain/vocabulary";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const message = String(body.message || "");
    const channel: AgentChannel = body.channel === "voice" ? "voice" : "chat";
    const history = Array.isArray(body.history)
      ? (body.history as AgentTurn[]).slice(-8).map((t): AgentTurn => ({
          role: t.role === "assistant" ? "assistant" : "user",
          content: String(t.content || "").slice(0, 1200),
        }))
      : [];
    if (channel === "voice") {
      const alternatives = Array.isArray(body.alternatives)
        ? (body.alternatives as TranscriptAlternative[])
            .slice(0, 5)
            .map((item) => ({
              transcript: String(item?.transcript || "").slice(0, 500),
              confidence: typeof item?.confidence === "number" ? item.confidence : undefined,
            }))
            .filter((item) => item.transcript)
        : undefined;
      return NextResponse.json(answerVoice(message, history, { alternatives }));
    }
    const result = answerFromPortfolio(message, { channel, history });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { answer: "Something went wrong. Please try again.", sources: [] },
      { status: 400 },
    );
  }
}
