/** "Manta" + "EC" → "Manta, Ecuador", with the country named in the given language. */
export function formatLocation(
  city: string | null | undefined,
  countryCode: string | null | undefined,
  lang: string,
): string {
  return [city, countryName(countryCode, lang)].filter(Boolean).join(', ');
}

function countryName(countryCode: string | null | undefined, lang: string): string {
  if (!countryCode) return '';
  const code = countryCode.toUpperCase();
  try {
    return new Intl.DisplayNames([lang], { type: 'region' }).of(code) ?? code;
  } catch {
    return code; // Not a valid region code: show it as it was typed.
  }
}
