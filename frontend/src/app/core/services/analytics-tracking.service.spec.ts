import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AnalyticsTrackingService } from './analytics-tracking.service';
import { SupabaseClientService } from './supabase-client.service';

describe('AnalyticsTrackingService', () => {
  const insert = vi.fn().mockResolvedValue({ error: null });
  const from = vi.fn().mockReturnValue({ insert });

  beforeEach(() => {
    const createStorage = (): Storage => {
      const values = new Map<string, string>();
      return {
        get length() {
          return values.size;
        },
        clear: () => values.clear(),
        getItem: (key) => values.get(key) ?? null,
        key: (index) => [...values.keys()][index] ?? null,
        removeItem: (key) => values.delete(key),
        setItem: (key, value) => values.set(key, value),
      };
    };

    vi.stubGlobal('localStorage', createStorage());
    vi.stubGlobal('sessionStorage', createStorage());
    insert.mockClear();
    from.mockClear();

    TestBed.configureTestingModule({
      providers: [
        AnalyticsTrackingService,
        { provide: PLATFORM_ID, useValue: 'browser' },
        {
          provide: SupabaseClientService,
          useValue: { client: { from } },
        },
      ],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('does not create a visitor session for a datacenter organization', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        country_name: 'United States',
        city: 'Des Moines',
        org: 'Microsoft Corporation',
      }),
    } as Response);

    const service = TestBed.inject(AnalyticsTrackingService);
    await service.initSession();

    expect(from).not.toHaveBeenCalled();
  });

  it('creates a visitor session for a residential network organization', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        country_name: 'Ecuador',
        city: 'Guayaquil',
        org: 'CORPORACION NACIONAL DE TELECOMUNICACIONES - CNT EP',
      }),
    } as Response);

    const service = TestBed.inject(AnalyticsTrackingService);
    await service.initSession();

    expect(from).toHaveBeenCalledWith('visitor_session');
  });
});
