import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CrudService } from '@core/services/crud.service';
import { LoggerService } from '@core/services/logger.service';
import { PortfolioDatasetLoader } from './portfolio-dataset-loader.service';

type TableResult = { data: unknown; error: { message: string } | null };

describe('PortfolioDatasetLoader', () => {
  let results: Record<string, TableResult>;
  let loader: PortfolioDatasetLoader;
  let requests: string[];
  let clauses: string[];

  beforeEach(() => {
    results = {};
    requests = [];
    clauses = [];
    const from = (table: string) => {
      const query = {
        select: () => query,
        eq: (column: string, value: unknown) => {
          clauses.push(`${table} where ${column}=${value}`);
          return query;
        },
        order: (column: string) => {
          clauses.push(`${table} by ${column}`);
          return query;
        },
        limit: () => query,
        then: (resolve: (result: TableResult) => unknown) => {
          requests.push(table);
          return Promise.resolve(results[table] ?? { data: [{ id: 1 }], error: null }).then(
            resolve,
          );
        },
      };
      return query;
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: CrudService, useValue: { from } },
        { provide: LoggerService, useValue: { warn: vi.fn() } },
      ],
    });
    loader = TestBed.inject(PortfolioDatasetLoader);
  });

  it('load() orders projects that share a position by date', async () => {
    await loader.load();
    expect(clauses.filter((clause) => clause.startsWith('project by'))).toEqual([
      'project by is_pinned',
      'project by position',
      'project by created_at',
    ]);
  });

  it('load() skips archived skill usages', async () => {
    await loader.load();
    expect(clauses).toContain('skill_usages where is_archived=false');
  });

  it('load() leaves out a table that failed', async () => {
    vi.useFakeTimers();
    results['event'] = { data: null, error: { message: 'down' } };
    const loading = loader.load();
    await vi.runAllTimersAsync();
    const dataset = await loading;
    vi.useRealTimers();
    expect(dataset).not.toHaveProperty('events');
    expect(dataset.projects).toEqual([{ id: 1 }]);
  });

  it('load() retries only the table that failed', async () => {
    vi.useFakeTimers();
    results['event'] = { data: null, error: { message: 'down' } };
    const loading = loader.load();
    await vi.advanceTimersByTimeAsync(0);
    delete results['event'];
    await vi.runAllTimersAsync();
    const dataset = await loading;
    vi.useRealTimers();
    expect(dataset.events).toEqual([{ id: 1 }]);
    expect(requests.filter((table) => table === 'event')).toHaveLength(2);
    expect(requests.filter((table) => table === 'project')).toHaveLength(1);
  });

  it('loadForPrerender() rejects, naming the table, when one fails', async () => {
    results['event'] = { data: null, error: { message: 'down' } };
    await expect(loader.loadForPrerender()).rejects.toThrow('events: down');
  });

  it('loadForPrerender() rejects when there is no profile', async () => {
    results['profile'] = { data: [], error: null };
    await expect(loader.loadForPrerender()).rejects.toThrow('profile');
  });
});
