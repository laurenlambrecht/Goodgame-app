// Strips emoji (and the invisible joiners and variation selectors around them) from text shown in the app.
const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}‍︎️⃣]/gu;

export function noEmoji(s: string) {
  return s.replace(EMOJI, '').replace(/\s{2,}/g, ' ').trim();
}
