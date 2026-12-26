import { TestBed } from '@angular/core/testing';
import { ApplicationRef, PLATFORM_ID, TransferState, makeStateKey } from '@angular/core';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { TranslateService } from './translate.service';
import { LoggerService } from './logger.service';
import { TRANSLATION_LOADER, TranslationLoader } from './translation-loader.token';

const MOCK_EN_TRANSLATIONS = {
  common: { save: 'Save', cancel: 'Cancel' },
  greeting: 'Hello {{ name }}',
};

const MOCK_ES_TRANSLATIONS = {
  common: { save: 'Guardar', cancel: 'Cancelar' },
  greeting: 'Hola {{ name }}',
};

describe('TranslateService', () => {
  let service: TranslateService;
  let loader: ReturnType<typeof vi.fn<TranslationLoader>>;
  let loggerWarnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    loader = vi.fn<TranslationLoader>(async (lang) =>
      lang === 'en' ? MOCK_EN_TRANSLATIONS : MOCK_ES_TRANSLATIONS,
    );
    TestBed.configureTestingModule({
      providers: [
        { provide: TRANSLATION_LOADER, useValue: loader },
        // On the server the constructor neither reads preferences nor loads a dictionary.
        { provide: PLATFORM_ID, useValue: 'server' },
      ],
    });

    service = TestBed.inject(TranslateService);
    loggerWarnSpy = vi.spyOn(TestBed.inject(LoggerService), 'warn');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('instant() returns the key when no translations are loaded', () => {
    expect(service.instant('common.save')).toBe('common.save');
  });

  it('instant() returns the key for a missing nested path', () => {
    expect(service.instant('does.not.exist')).toBe('does.not.exist');
  });

  it('after loading translations, instant() returns the correct value for a top-level key', async () => {
    await service.setLanguage('en');

    expect(service.instant('greeting')).toBe('Hello {{ name }}');
  });

  it('after loading translations, instant() returns the correct value for a nested key', async () => {
    await service.setLanguage('en');

    expect(service.instant('common.save')).toBe('Save');
    expect(service.instant('common.cancel')).toBe('Cancel');
  });

  it('instant() with params interpolates {{ param }} syntax', async () => {
    await service.setLanguage('en');

    expect(service.instant('greeting', { name: 'Bryan' })).toBe('Hello Bryan');
  });

  it('instant() returns the key when the resolved value is not a string (object node)', async () => {
    await service.setLanguage('en');

    // 'common' resolves to an object, not a string
    expect(service.instant('common')).toBe('common');
  });

  it('setLanguage() updates the currentLang signal', async () => {
    await service.setLanguage('en');

    expect(service.currentLang()).toBe('en');
  });

  it('setLanguage() with an unsupported language falls back to the default and warns', async () => {
    await service.setLanguage('fr');

    expect(loggerWarnSpy).toHaveBeenCalledWith(expect.stringContaining('"fr" is not supported'));
    expect(service.currentLang()).toBe('es');
  });

  it('setLanguage() does not reload already-cached translations', async () => {
    // Load 'en' once
    await service.setLanguage('en');

    await service.setLanguage('en');
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it('get() returns a computed signal that reflects the current translation', async () => {
    const computed = service.get('common.save');
    // No translations yet
    expect(computed()).toBe('common.save');

    await service.setLanguage('en');

    expect(computed()).toBe('Save');
  });

  it('loading signal is false after translations are loaded', async () => {
    expect(service.loading()).toBe(false);

    await service.setLanguage('en');

    expect(service.loading()).toBe(false);
  });

  it('version signal increments when new translations are loaded', async () => {
    const initialVersion = service.version();

    await service.setLanguage('en');

    expect(service.version()).toBe(initialVersion + 1);
  });

  it('supportedLanguages contains "es" and "en"', () => {
    expect(service.supportedLanguages).toContain('es');
    expect(service.supportedLanguages).toContain('en');
  });

  it('defaultLanguage is "es"', () => {
    expect(service.defaultLanguage).toBe('es');
  });

  it('keeps the last requested language when an earlier request resolves later', async () => {
    let resolveEnglish!: (data: typeof MOCK_EN_TRANSLATIONS) => void;
    loader.mockImplementationOnce(() => new Promise((resolve) => (resolveEnglish = resolve)));

    const slow = service.setLanguage('en');
    await service.setLanguage('es');
    resolveEnglish(MOCK_EN_TRANSLATIONS);
    await slow;

    expect(service.currentLang()).toBe('es');
  });

  it('loadForPrerender() hands over only the texts the page used', async () => {
    await service.loadForPrerender();
    service.instant('common.save');
    service.instant('does.not.exist');

    const state = JSON.parse(TestBed.inject(TransferState).toJson());
    expect(state['prerendered-texts']).toEqual({ 'common.save': 'Guardar' });
  });

  it('loadForPrerender() rejects when the dictionary cannot be loaded', async () => {
    loader.mockRejectedValueOnce(new Error('missing'));
    vi.spyOn(TestBed.inject(LoggerService), 'error').mockImplementation(() => {});

    await expect(service.loadForPrerender()).rejects.toThrow('Translations unavailable');
  });
});

describe('TranslateService hydrating a prerendered page', () => {
  it('starts in the prerendered language and switches to the preferred one once stable', async () => {
    localStorage.setItem('app_language', 'en');
    TestBed.configureTestingModule({
      providers: [
        { provide: PLATFORM_ID, useValue: 'browser' },
        { provide: TRANSLATION_LOADER, useValue: async () => MOCK_EN_TRANSLATIONS },
      ],
    });
    TestBed.inject(TransferState).set(makeStateKey<Record<string, string>>('prerendered-texts'), {
      'common.save': 'Guardar',
    });
    let becomeStable!: () => void;
    vi.spyOn(TestBed.inject(ApplicationRef), 'whenStable').mockReturnValue(
      new Promise((resolve) => (becomeStable = resolve)),
    );

    const service = TestBed.inject(TranslateService);
    await Promise.resolve();
    expect(service.currentLang()).toBe('es');
    expect(service.instant('common.save')).toBe('Guardar');

    becomeStable();
    await vi.waitFor(() => expect(service.currentLang()).toBe('en'));
    expect(service.instant('common.save')).toBe('Save');
    expect(document.documentElement.lang).toBe('en');
    localStorage.removeItem('app_language');
  });
});
