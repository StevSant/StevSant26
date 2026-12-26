import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Document } from '@core/models';
import { AnalyticsTrackingService } from '@core/services/analytics-tracking.service';
import { TranslateService } from '@core/services/translate.service';
import { CvService } from './cv.service';
import { PortfolioDataService } from './portfolio-data.service';

function cv(id: number, code: string, overrides: Partial<Document> = {}): Document {
  return {
    id,
    label: `CV ${id}`,
    file_name: `cv-${id}.pdf`,
    url: `https://files.test/${id}.pdf`,
    position: 3,
    is_pinned: false,
    language: { id: code === 'es' ? 1 : 2, code, name: code },
    ...overrides,
  } as Document;
}

describe('CvService', () => {
  const lang = signal('es');
  const documents = signal<Document[]>([]);
  const trackCvDownload = vi.fn().mockResolvedValue(undefined);
  let service: CvService;

  beforeEach(() => {
    lang.set('es');
    documents.set([cv(14, 'es'), cv(13, 'en'), cv(12, 'es'), cv(11, 'en')]);
    TestBed.configureTestingModule({
      providers: [
        { provide: PortfolioDataService, useValue: { cvDocuments: documents } },
        { provide: TranslateService, useValue: { currentLang: lang } },
        { provide: AnalyticsTrackingService, useValue: { trackCvDownload } },
      ],
    });
    service = TestBed.inject(CvService);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('offers the CV in the current language and keeps the others', () => {
    expect(service.documents().map(({ id }) => id)).toEqual([12, 14, 11, 13]);
    lang.set('en');
    expect(service.documents().map(({ id }) => id)).toEqual([11, 13, 12, 14]);
  });

  it('prefers a pinned CV within the language', () => {
    documents.set([cv(12, 'es'), cv(14, 'es', { is_pinned: true })]);
    expect(service.preferred()?.id).toBe(14);
  });

  it('falls back to another language when there is no match', () => {
    documents.set([cv(11, 'en')]);
    expect(service.preferred()?.id).toBe(11);
  });

  it('tracks each download', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    vi.stubGlobal('open', vi.fn());
    await service.download(service.preferred()!);
    expect(trackCvDownload).toHaveBeenCalledExactlyOnceWith({
      documentId: 12,
      fileName: 'CV 12',
      language: 'es',
    });
    expect(service.downloading()).toBe(false);
  });
});
