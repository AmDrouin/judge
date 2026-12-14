import { EMBEDDING_DIMENSIONS } from '@judge/db';

const STOPWORDS = new Set(
  'les des une un le la de du et en au aux pour par sur dans qui que quoi est son ses sa leur leurs avec sans mais plus tout tous cette ces ce elle il ils elles nous vous je tu on pas ne se ses the and for with film films'.split(
    ' ',
  ),
);

function fnv1a(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function tokenize(text: string): string[] {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
}

/**
 * Offline stand-in for a real embedding model ("feature hashing"): every word
 * lands in one of 256 buckets, so texts sharing words get close vectors.
 * Good enough to demo similar films and the agent without a GPU; swap in a
 * real model by setting EMBEDDINGS_BASE_URL.
 */
export function localEmbedding(weighted: [text: string, weight: number][]): number[] {
  const v = Array.from({ length: EMBEDDING_DIMENSIONS }, () => 0);
  for (const [text, weight] of weighted) {
    for (const token of tokenize(text)) {
      const h = fnv1a(token);
      v[h % EMBEDDING_DIMENSIONS]! += (h & 0x100 ? 1 : -1) * weight;
    }
  }
  const norm = Math.hypot(...v) || 1;
  return v.map((x) => x / norm);
}
