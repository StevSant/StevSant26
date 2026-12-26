import {
  ApplicationRef,
  Injectable,
  PLATFORM_ID,
  TransferState,
  computed,
  inject,
  makeStateKey,
  signal,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { LoggerService } from './logger.service';
import { TRANSLATION_LOADER } from './translation-loader.token';

export type TranslationData = Record<string, unknown>;

const STORAGE_KEY = 'app_language';
const DEFAULT_LANG = 'es';
const SUPPORTED_LANGS = ['es', 'en'];

/** Texts used by a prerendered page, by key, in the default language. */
const PRERENDERED_TEXTS_KEY = makeStateKey<Record<string, string>>('prerendered-texts');

@Injectable({
  providedIn: 'root',
})
export class TranslateService {
  private loadDictionary = inject(TRANSLATION_LOADER);
  private isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private appRef = inject(ApplicationRef);
  private transferState = inject(TransferState);
  private document = inject(DOCUMENT);
  private logger = inject(LoggerService);

  private translations = signal<Map<string, TranslationData>>(new Map());
  private currentLangSignal = signal<string>(DEFAULT_LANG);
  private loadingSignal = signal<boolean>(false);
  private translationsVersion = signal<number>(0);

  /** Default-language texts that let a prerendered page hydrate before its dictionary loads. */
  private prerenderedTexts: Record<string, string> = {};
  /** Identifies the latest language request, so a slower earlier one cannot override it. */
  private latestRequest = 0;

  /** Current language code */
  readonly currentLang = this.currentLangSignal.asReadonly();

  /** Whether translations are loading */
  readonly loading = this.loadingSignal.asReadonly();

  /** Version counter that increments when translations change - useful for reactivity */
  readonly version = this.translationsVersion.asReadonly();

  /** Supported languages */
  readonly supportedLanguages = SUPPORTED_LANGS;

  /** Default language */
  readonly defaultLanguage = DEFAULT_LANG;

  constructor() {
    if (this.isBrowser) {
      this.initializeInBrowser();
    }
  }

  /**
   * A prerendered page is always in the default language and has to hydrate in it, so a visitor who
   * prefers another one is switched right after hydration instead of before.
   */
  private initializeInBrowser(): void {
    const preferredLang = this.resolvePreferredLanguage();
    const prerenderedTexts = this.transferState.get(PRERENDERED_TEXTS_KEY, null);
    if (!prerenderedTexts) {
      void this.setLanguage(preferredLang);
      return;
    }

    this.transferState.remove(PRERENDERED_TEXTS_KEY);
    this.prerenderedTexts = prerenderedTexts;
    void this.switchLanguage(preferredLang, this.appRef.whenStable());
  }

  private resolvePreferredLanguage(): string {
    const savedLang = localStorage.getItem(STORAGE_KEY);
    const browserLang = navigator.language?.split('-')[0];
    return savedLang || (SUPPORTED_LANGS.includes(browserLang) ? browserLang : DEFAULT_LANG);
  }

  /**
   * Load the default language before rendering on the server, and hand the browser the texts the
   * page ends up using.
   */
  async loadForPrerender(): Promise<void> {
    await this.setLanguage(DEFAULT_LANG);
    if (!this.translations().has(DEFAULT_LANG)) {
      throw new Error('Translations unavailable for prerendering');
    }
    this.transferState.onSerialize(PRERENDERED_TEXTS_KEY, () => this.prerenderedTexts);
  }

  /**
   * Set the current language and load translations if needed
   */
  async setLanguage(lang: string): Promise<void> {
    await this.switchLanguage(lang);
  }

  private async switchLanguage(lang: string, readiness?: Promise<void>): Promise<void> {
    if (!SUPPORTED_LANGS.includes(lang)) {
      this.logger.warn(`Language "${lang}" is not supported. Using default.`);
      lang = DEFAULT_LANG;
    }

    const request = ++this.latestRequest;
    await Promise.all([this.loadTranslations(lang), readiness]);
    if (request !== this.latestRequest) return;

    this.currentLangSignal.set(lang);
    this.document.documentElement.lang = lang;

    if (this.isBrowser) {
      localStorage.setItem(STORAGE_KEY, lang);
    }
  }

  /**
   * Load translations for a specific language
   */
  private async loadTranslations(lang: string): Promise<void> {
    if (this.translations().has(lang)) {
      return;
    }

    this.loadingSignal.set(true);

    try {
      const data = await this.loadDictionary(lang);
      this.translations.update((map) => new Map(map).set(lang, data));

      // Increment version to trigger reactivity
      this.translationsVersion.update((v) => v + 1);
    } catch (error) {
      this.logger.error(`Failed to load translations for "${lang}":`, error);
    } finally {
      this.loadingSignal.set(false);
    }
  }

  /**
   * Get a translation by key path (e.g., "common.save")
   * Supports interpolation with {{ param }} syntax
   */
  instant(key: string, params?: Record<string, string | number>): string {
    const lang = this.currentLangSignal();
    const langTranslations = this.translations().get(lang);

    const value = langTranslations
      ? this.getNestedValue(langTranslations, key)
      : this.prerenderedTexts[key];

    if (typeof value !== 'string') {
      return key;
    }

    if (!this.isBrowser) {
      this.prerenderedTexts[key] = value;
    }

    if (params) {
      return this.interpolate(value, params);
    }

    return value;
  }

  /**
   * Create a computed signal for a translation key
   * This will automatically update when language changes
   */
  get(key: string, params?: Record<string, string | number>) {
    return computed(() => this.instant(key, params));
  }

  /**
   * Get nested value from object by dot-notation path
   */
  private getNestedValue(obj: TranslationData, path: string): unknown {
    return path.split('.').reduce((current: unknown, key) => {
      if (current && typeof current === 'object' && key in current) {
        return (current as Record<string, unknown>)[key];
      }
      return undefined;
    }, obj);
  }

  /**
   * Interpolate parameters in translation string
   */
  private interpolate(str: string, params: Record<string, string | number>): string {
    return str.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key) => {
      return params[key]?.toString() ?? `{{${key}}}`;
    });
  }
}
