import { questions, type Question } from "./questions";

const SPICY_EVERY = 8;

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Shuffled questions, unseen ones first, with an occasional spicy one. */
export function buildDeck(seen: string[]): Question[] {
  const seenIds = new Set(seen);
  const pool = shuffle(questions);
  pool.sort((a, b) => Number(seenIds.has(a.id)) - Number(seenIds.has(b.id)));

  const deck = pool.filter((q) => !q.spicy);
  const hot = pool.filter((q) => q.spicy);
  for (let start = 0; start < deck.length && hot.length; start += SPICY_EVERY) {
    const offset = Math.floor(Math.random() * SPICY_EVERY);
    deck.splice(start + offset, 0, hot.shift()!);
  }
  return deck;
}
