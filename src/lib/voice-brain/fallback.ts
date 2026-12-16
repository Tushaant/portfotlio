import { cms } from "../cms";
import { sentences, variant } from "./text";

export function contactSentence() {
  const email = cms.resume.email?.trim() ?? "";
  const phone = cms.resume.phone?.trim() ?? "";
  if (email && phone) {
    return `You can reach Tushant at ${email} or ${phone}, the contact details listed in his portfolio.`;
  }
  if (email) return `You can reach Tushant at ${email}, the email listed in his portfolio.`;
  if (phone) return `You can reach Tushant at ${phone}, the phone number listed in his portfolio.`;
  return "You can use the contact section on his portfolio.";
}

export function outsideAnswer(seed: string, alreadyOffered = false) {
  if (alreadyOffered) {
    return variant(`${seed} again`, [
      "I still don't have verified information on that, so I won't invent it.",
      "That's another topic I can't cover from the verified library.",
      "I don't have a reliable source for that either, so I won't guess.",
    ]);
  }
  const contact = contactSentence();
  return variant(seed, [
    `I don't have verified information about that topic at the moment. I don't want to guess. ${contact}`,
    `That sits outside the portfolio records and the curated technology and product library, so I won't invent an answer. ${contact}`,
    `I don't have reliable coverage for that, and I won't make something up. ${contact}`,
  ]);
}

export function ambiguousAnswer(seed: string) {
  return variant(seed, [
    "Sure. Which part should I explain?",
    "I can do that. Which part do you want me to take?",
    "Happy to. What should I focus on?",
  ]);
}

export function partialAnswer(known: string, seed: string) {
  return sentences(
    variant(seed, [
      `I can explain ${known}.`,
      `The part I can speak to is ${known}.`,
    ]),
    "I don't have verified coverage for the rest of that, so I won't guess at it.",
  );
}

export function enforceThirdPerson(text: string) {
  return text
    .replace(/\bI have worked\b/g, "He has worked")
    .replace(/\bI've worked\b/g, "He has worked")
    .replace(/\bI led\b/g, "He led")
    .replace(/\bI built\b/g, "He built")
    .replace(/\bMy experience includes\b/g, "His experience includes")
    .replace(/\bI am Tushant Sharma\b/g, "This assistant represents Tushant Sharma")
    .replace(/\bI am Tushant\b/g, "This assistant represents Tushant");
}
