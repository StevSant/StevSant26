import { TestBed } from '@angular/core/testing';
import { PLATFORM_ID, TransferState, makeStateKey, signal } from '@angular/core';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PortfolioDataService } from './portfolio-data.service';
import { CrudService } from '@core/services/crud.service';
import { LanguageService } from '@core/services/language.service';
import { EMPTY_PORTFOLIO_DATASET } from './empty-portfolio-dataset.const';
import { PortfolioDatasetLoader } from './portfolio-dataset-loader.service';
import { PortfolioDataset } from './portfolio-dataset.model';

class MockQuery {
  private result = { data: [] as any[] };

  select = vi.fn().mockReturnThis();
  eq = vi.fn().mockReturnThis();
  order = vi.fn().mockReturnThis();
  limit = vi.fn().mockReturnThis();
  single = vi.fn().mockReturnThis();

  then<TResult1 = { data: any[] }, TResult2 = never>(
    onfulfilled?: ((value: { data: any[] }) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return Promise.resolve(this.result).then(onfulfilled, onrejected);
  }
}

class MockCrudService {
  private calls = new Map<string, number>();
  from = vi.fn((table: string) => {
    this.calls.set(table, (this.calls.get(table) ?? 0) + 1);
    return new MockQuery();
  });

  getCallCount(table: string): number {
    return this.calls.get(table) ?? 0;
  }
}

class MockLanguageService {
  currentLanguageCode = signal('es');
}

describe('PortfolioDataService', () => {
  let service: PortfolioDataService;
  let mockCrudService: MockCrudService;

  beforeEach(() => {
    mockCrudService = new MockCrudService();

    TestBed.configureTestingModule({
      providers: [
        PortfolioDataService,
        { provide: CrudService, useValue: mockCrudService },
        { provide: LanguageService, useClass: MockLanguageService },
        { provide: PLATFORM_ID, useValue: 'browser' },
      ],
    });

    service = TestBed.inject(PortfolioDataService);
  });

  it('runs initialization only once for concurrent callers', async () => {
    const first = service.initialize();
    const second = service.initialize();

    await Promise.all([first, second]);

    expect(mockCrudService.getCallCount('profile')).toBe(1);
    expect(mockCrudService.getCallCount('project')).toBe(1);
    expect(mockCrudService.getCallCount('skill')).toBe(1);
    expect(mockCrudService.getCallCount('content_section')).toBe(1);
  });
});

describe('PortfolioDataService with a dataset', () => {
  const DATASET = {
    ...EMPTY_PORTFOLIO_DATASET,
    profiles: [{ id: 'p' }],
    projects: [
      { id: 1, parent_project_id: null },
      { id: 2, parent_project_id: 1 },
    ],
    skills: [
      { id: 10, skill_category_id: 5, is_archived: false, category: { id: 5 }, translations: [] },
      { id: 11, skill_category_id: 5, is_archived: true, category: { id: 5 }, translations: [] },
    ],
    skillUsages: [
      { id: 1, skill_id: 10, source_type: 'project', source_id: 1, level: 2, is_archived: false },
      { id: 2, skill_id: 10, source_type: 'project', source_id: 2, level: 4, is_archived: true },
      { id: 3, skill_id: 11, source_type: 'project', source_id: 1, level: 5, is_archived: false },
    ],
    images: [
      { id: 1, source_type: 'profile', source_id: null, url: 'avatar' },
      { id: 2, source_type: 'project', source_id: 1, url: 'cover' },
      { id: 3, source_type: 'project', source_id: 1, url: 'second' },
    ],
    documents: [{ id: 1, source_type: 'profile', source_id: null }],
  } as unknown as PortfolioDataset;

  let load: ReturnType<typeof vi.fn>;

  function createService(platform: string, prerendered?: PortfolioDataset): PortfolioDataService {
    load = vi.fn().mockResolvedValue(DATASET);
    TestBed.configureTestingModule({
      providers: [
        { provide: PortfolioDatasetLoader, useValue: { load, loadForPrerender: load } },
        { provide: LanguageService, useClass: MockLanguageService },
        { provide: PLATFORM_ID, useValue: platform },
      ],
    });
    if (prerendered) {
      TestBed.inject(TransferState).set(
        makeStateKey<PortfolioDataset>('portfolio-dataset'),
        prerendered,
      );
    }
    return TestBed.inject(PortfolioDataService);
  }

  it('derives the public view from the raw rows', async () => {
    const service = createService('browser');
    expect(service.loading()).toBe(true);
    await service.initialize();

    expect(service.loading()).toBe(false);
    expect(service.isComplete()).toBe(true);
    expect(service.projects().map((p) => p.id)).toEqual([1]);
    expect(service.getSubProjects(1).map((p) => p.id)).toEqual([2]);
    expect(service.avatarUrl()).toBe('avatar');
    expect(service.getFirstImageUrl('project', 1)).toBe('cover');
    expect(service.cvDocuments()).toHaveLength(1);
    // The archived skill is hidden from the list but still named where it was used.
    expect(service.skillCategories()[0].skills.map((s) => s.id)).toEqual([10]);
    expect(service.skillCategories()[0].skills[0].calculatedLevel).toBe(4);
    expect(service.getSkillUsages('project', 1).map((u) => u.skill?.id)).toEqual([10, 11]);
    expect(service.getSkillUsages('project', 2)).toEqual([]);
  });

  it('renders prerendered data at once and then refreshes it', async () => {
    const stale = { ...DATASET, projects: [DATASET.projects[0]] };
    const service = createService('browser', stale);

    expect(service.loading()).toBe(false);
    expect(service.isComplete()).toBe(false);
    expect(service.getProjectById(2)).toBeUndefined();

    await service.initialize();
    await vi.waitFor(() => expect(service.isComplete()).toBe(true));
    expect(load).toHaveBeenCalledTimes(1);
    expect(service.getProjectById(2)?.id).toBe(2);
  });

  it('keeps prerendered data when the refresh fails', async () => {
    const service = createService('browser', DATASET);
    load.mockResolvedValue({});

    await service.initialize();
    await vi.waitFor(() => expect(load).toHaveBeenCalled());
    await Promise.resolve();

    expect(service.projects()).toHaveLength(1);
    expect(service.isComplete()).toBe(false);
  });

  it('reports a failed first load and recovers on retry', async () => {
    const service = createService('browser');
    load.mockResolvedValueOnce({ projects: DATASET.projects });

    await service.initialize();
    expect(service.loading()).toBe(false);
    expect(service.hasLoadFailed()).toBe(true);
    expect(service.projects()).toHaveLength(1);

    await service.retryLoad();
    expect(service.hasLoadFailed()).toBe(false);
    expect(service.isComplete()).toBe(true);
  });

  it('embeds the dataset in the prerendered page', async () => {
    const service = createService('server');
    await service.initialize();
    const state = JSON.parse(TestBed.inject(TransferState).toJson());
    expect(state['portfolio-dataset'].projects).toHaveLength(2);
  });
});
