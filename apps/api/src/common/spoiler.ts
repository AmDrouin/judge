/**
 * Anti-spoiler rule, applied on the server so hidden text never reaches the
 * browser. Content flagged as a spoiler is visible only to its author and to
 * viewers who have logged the film at least once.
 */
export function spoilerHidden(input: {
  containsSpoilers: boolean;
  isAuthor: boolean;
  viewerHasSeen: boolean;
}): 'spoiler' | null {
  if (!input.containsSpoilers || input.isAuthor || input.viewerHasSeen) return null;
  return 'spoiler';
}
