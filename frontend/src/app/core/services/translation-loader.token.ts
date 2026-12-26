import { InjectionToken } from '@angular/core';
import type { TranslationData } from './translate.service';

/** Loads one language's dictionary. */
export type TranslationLoader = (lang: string) => Promise<TranslationData>;

/**
 * Dictionaries are bundled as lazy chunks rather than fetched from /assets: the content hash in the
 * file name keeps long-lived caches from serving old texts, and prerendering needs no HTTP server.
 */
export const TRANSLATION_LOADER = new InjectionToken<TranslationLoader>('TRANSLATION_LOADER', {
  providedIn: 'root',
  factory: () => async (lang) => {
    const dictionary =
      lang === 'en'
        ? await import('../../../assets/i18n/en.json')
        : await import('../../../assets/i18n/es.json');
    return dictionary.default as TranslationData;
  },
});
