/**
 * First part of a CMS title written as "Main – detail", without emojis:
 * "1st place 🥇 – 2026 edition" → "1st place".
 */
export function getHeadlinePart(text: string): string {
  return text
    .split(/\s+[–—-]\s+/)[0]
    .replace(/\p{Extended_Pictographic}|\uFE0F/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}
