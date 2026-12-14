import { spoilerHidden } from './spoiler.js';

describe('spoilerHidden', () => {
  it('shows content without spoilers to everybody', () => {
    expect(
      spoilerHidden({ containsSpoilers: false, isAuthor: false, viewerHasSeen: false }),
    ).toBeNull();
  });

  it('hides spoilers from viewers who have not seen the film', () => {
    expect(spoilerHidden({ containsSpoilers: true, isAuthor: false, viewerHasSeen: false })).toBe(
      'spoiler',
    );
  });

  it('shows spoilers to viewers who have seen the film', () => {
    expect(
      spoilerHidden({ containsSpoilers: true, isAuthor: false, viewerHasSeen: true }),
    ).toBeNull();
  });

  it('always shows authors their own text', () => {
    expect(
      spoilerHidden({ containsSpoilers: true, isAuthor: true, viewerHasSeen: false }),
    ).toBeNull();
  });
});
