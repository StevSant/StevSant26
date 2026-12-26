import { Injectable, linkedSignal, signal, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Language, DEFAULT_LANGUAGE_CODE, getTranslation } from '../models';
import { LoggerService } from './logger.service';
import { CrudService } from './crud.service';
import { TranslateService } from './translate.service';

const LANGUAGE_STORAGE_KEY = 'portfolio_language';

/**
 * Service to manage the current language and translations
 * Following Clean Architecture as an infrastructure adapter
 */
@Injectable({ providedIn: 'root' })
export class LanguageService {
  private platformId = inject(PLATFORM_ID);
  private crudService = inject(CrudService);
  private logger = inject(LoggerService);

  private translateService = inject(TranslateService);

  /** Content language. Follows the interface language so both always switch together. */
  currentLanguageCode = linkedSignal<string>(() => this.translateService.currentLang());

  // Available languages from database
  supportedLanguages = signal<Language[]>([]);

  // Loading state
  loading = signal<boolean>(true);

  readonly defaultLanguageCode = DEFAULT_LANGUAGE_CODE;

  constructor() {
    this.initialize();
  }

  /**
   * Initialize the service - load the languages available for content
   */
  private async initialize(): Promise<void> {
    // Only load from database in browser environment
    if (isPlatformBrowser(this.platformId)) {
      await this.loadLanguages();
    }
    this.loading.set(false);
  }

  /**
   * Load available languages from the database
   */
  async loadLanguages(): Promise<void> {
    try {
      const { data, error } = await this.crudService.getAll<Language>('language', 'id', true);
      if (error) {
        this.logger.error('Error loading languages:', error);
        return;
      }
      if (data) {
        this.supportedLanguages.set(data);
      }
    } catch (err) {
      this.logger.error('Error loading languages:', err);
    }
  }

  /**
   * Check if a language code is valid (exists in supported languages)
   */
  private isValidLanguage(langCode: string): boolean {
    return this.supportedLanguages().some((l) => l.code === langCode);
  }

  /**
   * Set the current language
   */
  setLanguage(languageCode: string): void {
    // If supported languages are loaded, validate; otherwise accept 'es' and 'en' as known codes
    const isValid =
      this.supportedLanguages().length > 0
        ? this.isValidLanguage(languageCode)
        : ['es', 'en'].includes(languageCode);

    if (isValid) {
      this.currentLanguageCode.set(languageCode);
      if (isPlatformBrowser(this.platformId)) {
        localStorage.setItem(LANGUAGE_STORAGE_KEY, languageCode);
      }
    }
  }

  /**
   * Get the current language object
   */
  getCurrentLanguage(): Language | undefined {
    return this.supportedLanguages().find((l) => l.code === this.currentLanguageCode());
  }

  /**
   * Get translation from an entity's translations array
   */
  getTranslation<T extends { language?: Language }>(translations: T[] | undefined): T | undefined {
    return getTranslation(translations, this.currentLanguageCode(), this.defaultLanguageCode);
  }

  /**
   * Get the display name of the current language
   */
  getCurrentLanguageName(): string {
    const lang = this.getCurrentLanguage();
    return lang?.name || this.currentLanguageCode();
  }
}
