export function normalize(value: string) {
  return value
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9+.#/\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const STOP = new Set([
  "the", "and", "for", "with", "that", "this", "from", "have", "has", "was", "were", "are", "you",
  "your", "about", "what", "when", "where", "which", "who", "how", "can", "could", "would", "should",
  "tell", "please", "any", "all", "into", "over", "than", "then", "also", "just", "like", "some",
  "more", "most", "does", "did", "give", "show", "explain", "its", "it's", "into", "onto", "out",
  "not", "but", "too", "very", "really", "there", "here", "will", "let", "our", "his", "her", "him",
  "she", "they", "them", "those", "these", "why", "need", "needed", "using", "used", "use", "between",
  "versus", "different", "difference", "compare", "comparison", "from", "into", "than", "then",
]);

export function contentTokens(value: string) {
  return normalize(value)
    .split(" ")
    .filter((token) => token.length > 2 && !STOP.has(token));
}

export function hasPhrase(query: string, phrase: string) {
  const q = ` ${normalize(query)} `;
  const p = normalize(phrase);
  if (p.length < 2) return false;
  return q.includes(` ${p} `);
}

export function variant(seed: string, options: string[]) {
  if (!options.length) return "";
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 33 + seed.charCodeAt(i)) >>> 0;
  return options[hash % options.length] ?? options[0];
}

export function sentences(...parts: Array<string | undefined>) {
  return parts
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}
