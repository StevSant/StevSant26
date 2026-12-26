import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Document } from '@core/models';
import { AnalyticsTrackingService } from '@core/services/analytics-tracking.service';
import { TranslateService } from '@core/services/translate.service';
import { PortfolioDataService } from '../../services/portfolio-data.service';
import { PortfolioCommands } from './portfolio-commands.service';

const CV_ES = {
  id: 12,
  label: 'Desarrollador backend',
  file_name: 'cv-es.pdf',
  url: 'https://files.test/es.pdf',
  language: { id: 1, code: 'es', name: 'Español' },
} as Document;
const CV_EN = {
  ...CV_ES,
  id: 11,
  file_name: 'cv-en.pdf',
  language: { id: 2, code: 'en', name: 'English' },
} as Document;

describe('PortfolioCommands', () => {
  const analytics = {
    trackCvDownload: vi.fn().mockResolvedValue(undefined),
    trackElementEngagement: vi.fn(),
  };
  const router = { navigate: vi.fn().mockResolvedValue(true) };
  const route = {};
  let commands: PortfolioCommands;

  const run = (id: string) =>
    commands
      .items()
      .find((item) => item.id === id)!
      .run();

  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    vi.stubGlobal('open', vi.fn());
    TestBed.configureTestingModule({
      providers: [
        PortfolioCommands,
        { provide: AnalyticsTrackingService, useValue: analytics },
        { provide: Router, useValue: router },
        { provide: ActivatedRoute, useValue: route },
        {
          provide: TranslateService,
          useValue: { currentLang: signal('es'), instant: (key: string) => key },
        },
        {
          provide: PortfolioDataService,
          useValue: {
            profile: signal(null),
            cvDocuments: signal([CV_EN, CV_ES]),
            projects: signal([{ id: 22, translations: [] }]),
            experiences: signal([]),
            skillCategories: signal([]),
            getEntityTranslation: () => 'HireSense',
            getSkillUsages: () => [],
          },
        },
      ],
    });
    commands = TestBed.inject(PortfolioCommands);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('suggests only the CV in the current language', () => {
    const suggested = commands.items().filter((item) => item.suggested && item.icon === 'download');
    expect(suggested.map(({ id }) => id)).toEqual(['cv-download-12']);
  });

  it('tracks a CV download like the navbar button does', async () => {
    await run('cv-download-11');
    expect(analytics.trackCvDownload).toHaveBeenCalledExactlyOnceWith({
      documentId: 11,
      fileName: 'Desarrollador backend',
      language: 'English',
    });
    expect(analytics.trackElementEngagement).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ elementType: 'cta', elementKey: 'cv', clickCount: 1 }),
    );
  });

  it('navigates relative to the layout, so it works under any prefix', () => {
    run('project-22');
    expect(router.navigate).toHaveBeenCalledWith(['projects', 22], { relativeTo: route });
    run('contact');
    expect(router.navigate).toHaveBeenCalledWith(['contact'], { relativeTo: route });
  });
});
