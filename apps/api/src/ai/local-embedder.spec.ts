import { localEmbedding, tokenize } from './local-embedder.js';

const cosine = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i]!, 0);

describe('localEmbedding', () => {
  it('drops accents, short words and stopwords', () => {
    expect(tokenize('Les Heures Ambrées et un phare')).toEqual(['heures', 'ambrees', 'phare']);
  });

  it('returns a unit vector of 256 dimensions', () => {
    const v = localEmbedding([['station spatiale ingénieure', 1]]);
    expect(v).toHaveLength(256);
    expect(cosine(v, v)).toBeCloseTo(1);
  });

  it('puts texts sharing words closer than unrelated texts', () => {
    const space = localEmbedding([['station spatiale orbite ingénieure', 1]]);
    const space2 = localEmbedding([['orbite station retour terre', 1]]);
    const comedy = localEmbedding([['boulangerie grand-mère mensonges week-end', 1]]);
    expect(cosine(space, space2)).toBeGreaterThan(cosine(space, comedy));
  });
});
