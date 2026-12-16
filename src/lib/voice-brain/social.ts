import type { Thread, VoiceIntent } from "./types";
import { entryById } from "./knowledge";
import { normalize, sentences, variant } from "./text";

export type SocialHit = { intent: VoiceIntent; text: string };

function topicLine(thread: Thread) {
  const entry = entryById(thread.topicId);
  if (!entry) return "";
  const point = entry.advantages[0] || entry.limitations[0] || entry.explanation;
  return point;
}

export function socialReply(message: string, thread: Thread): SocialHit | null {
  const q = normalize(message);
  if (!q) return null;
  const seed = q;

  if (/^(bye|goodbye|good bye|see you|that'?s all|that is all|we'?re done|we are done)\b/i.test(q)) {
    return {
      intent: "GOODBYE",
      text: variant(seed, [
        "Thanks for the conversation. We can pick it up whenever you want.",
        "Goodbye for now. I'll be here if you want to continue.",
        "Take care. You're welcome to come back to this anytime.",
      ]),
    };
  }

  if (/^(thanks|thank you|appreciate it|cheers)\b/i.test(q)) {
    return {
      intent: "SOCIAL_CONVERSATION",
      text: variant(seed, [
        "You're welcome.",
        "Glad that helped.",
        "Anytime.",
      ]),
    };
  }

  if (/^(repeat that|say that again|can you repeat|come again|pardon)\b/i.test(q)) {
    if (!thread.lastAssistant) {
      return { intent: "REPEAT_REQUEST", text: "I don't have a previous answer to repeat yet." };
    }
    return { intent: "REPEAT_REQUEST", text: thread.lastAssistant };
  }

  if (/^(how are you( doing)?( today)?|how's it going|how have you been|how're you)\b/i.test(q)) {
    return {
      intent: "SOCIAL_CONVERSATION",
      text: variant(seed, [
        "I'm doing well, and I'm ready when you are.",
        "I'm good. What would you like to talk through?",
        "All good on my side. Go ahead.",
      ]),
    };
  }

  if (/^(nice to meet you|good to meet you|pleased to meet you)\b/i.test(q)) {
    return {
      intent: "SOCIAL_CONVERSATION",
      text: "Nice to meet you too. I'm Tushant's portfolio assistant, not Tushant himself.",
    };
  }

  if (/^(what are you doing|what are you up to|what's up)\b/i.test(q)) {
    return {
      intent: "SOCIAL_CONVERSATION",
      text: "I'm here to talk through a question with you. I don't have a private task running in the background.",
    };
  }

  if (/^(who are you|what are you|what is your name|what's your name)\b/i.test(q)) {
    return {
      intent: "SOCIAL_CONVERSATION",
      text: "I'm Tushant's AI assistant for this portfolio. I can talk about his public work, and about the technology and product topics in my library. I'm not Tushant.",
    };
  }

  if (/^(hi|hello|hey|good morning|good afternoon|good evening)\b[.! ]*$/i.test(q)) {
    return {
      intent: "SOCIAL_CONVERSATION",
      text: variant(seed, [
        "Hello. I'm here.",
        "Hi. What would you like to talk about?",
        "Hey. Go ahead whenever you're ready.",
      ]),
    };
  }

  if (/^(ok|okay|right|exactly|got it|yeah|yep|yes|interesting|that'?s interesting|yeah exactly|fair enough)\b[.! ]*$/i.test(q)) {
    const point = topicLine(thread);
    if (!point) {
      return {
        intent: "SOCIAL_CONVERSATION",
        text: variant(seed, [
          "Alright.",
          "Got it.",
          "Right. Tell me where you want to take it.",
        ]),
      };
    }
    if (/interesting/i.test(q)) {
      return {
        intent: "SOCIAL_CONVERSATION",
        text: sentences("It is.", `The part that matters with ${entryById(thread.topicId)?.topic} is this.`, point),
      };
    }
    if (/exactly|right|yeah/i.test(q)) {
      return {
        intent: "SOCIAL_CONVERSATION",
        text: sentences("Right.", point),
      };
    }
    return {
      intent: "SOCIAL_CONVERSATION",
      text: `Alright. We can stay with ${entryById(thread.topicId)?.topic} or move on.`,
    };
  }

  return null;
}
