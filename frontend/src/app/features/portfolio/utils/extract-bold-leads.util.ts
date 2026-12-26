const BOLD_LEAD = /^\s*(?:[-•]|\d+[.)])\s+\*\*(.+?)[.:]\*\*/gm;

/**
 * The bold opening of each list item in a content section, when it stands as a title of its own:
 * `• **Horizontal scaling.** From one instance…` gives `Horizontal scaling`, while
 * `• **AWS** service integration` is part of a sentence and is skipped.
 */
export function extractBoldLeads(markdown: string): string[] {
  const text = markdown.replace(/\\n/g, '\n');
  return [...text.matchAll(BOLD_LEAD)].map((match) => match[1].trim());
}
