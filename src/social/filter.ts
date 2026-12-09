import { englishDataset, englishRecommendedTransformers, RegExpMatcher } from 'obscenity';

// Catches slurs and explicit words (including l33t-speak spellings) before they're posted.
// App Store guideline 1.2 asks apps with chat and user posts to filter objectionable content.
// "dick" is left out because it blocks common names and places (Dickinson, Moby Dick).
const matcher = new RegExpMatcher({
  ...englishDataset.removePhrasesIf((p) => p.metadata?.originalWord === 'dick').build(),
  ...englishRecommendedTransformers,
});

export const isObjectionable = (...texts: (string | undefined)[]) => texts.some((t) => !!t && matcher.hasMatch(t));

export const FILTER_MSG = 'Keep it friendly. That has a word GoodGame doesn’t allow.';

// Throws the friendly message if any text has a blocked word.
export function assertClean(...texts: (string | undefined)[]) {
  if (isObjectionable(...texts)) throw new Error(FILTER_MSG);
}
