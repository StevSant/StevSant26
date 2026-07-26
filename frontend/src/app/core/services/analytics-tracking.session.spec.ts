import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AnalyticsTrackingService } from './analytics-tracking.service';
import { SupabaseClientService } from './supabase-client.service';
import { SESSION_INACTIVITY_TIMEOUT_MS } from '@shared/config/analytics.config';

/**
 * Session identity is shared across every tab of a browser, so these tests
 * simulate multiple tabs as multiple service instances backed by one
 * localStorage — the real-world shape of the "same person counted twice" bug.
 */
describe('AnalyticsTrackingService — cross-tab session identity', () => {
  const insert = vi.fn().mockResolvedValue({ error: null });
  const from = vi.fn().mockReturnValue({ insert });
  const rpc = vi.fn().mockResolvedValue({ error: null, data: 1 });
  const getSession = vi.fn().mockResolvedValue({ data: { session: null } });

  /** One shared store standing in for the browser-wide localStorage. */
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

  beforeEach(() => {
    vi.stubGlobal('localStorage', createStorage());
    vi.stubGlobal('sessionStorage', createStorage());
    insert.mockClear();
    from.mockClear();
    rpc.mockClear();
    getSession.mockClear().mockResolvedValue({ data: { session: null } });

    // Residential ISP so the datacenter bot filter does not short-circuit init.
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ country_name: 'Ecuador', city: 'Manta', org: 'Telconet S.A' }),
    } as Response);

    TestBed.configureTestingModule({
      providers: [
        { provide: PLATFORM_ID, useValue: 'browser' },
        {
          provide: SupabaseClientService,
          useValue: { client: { from, rpc, auth: { getSession } } },
        },
      ],
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  /** Build an independent service instance, standing in for a separate tab. */
  function newTab(): AnalyticsTrackingService {
    return TestBed.runInInjectionContext(() => new AnalyticsTrackingService());
  }

  it('reuses the existing session when a second tab opens', async () => {
    await newTab().initSession();
    expect(insert).toHaveBeenCalledTimes(1);
    const firstSessionId = insert.mock.calls[0][0].id;

    await newTab().initSession();

    // The second tab must join the same session, not insert another one.
    expect(insert).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith(
      'touch_session',
      expect.objectContaining({ p_session_id: firstSessionId }),
    );
  });

  it('starts a new session once the inactivity window has elapsed', async () => {
    await newTab().initSession();
    expect(insert).toHaveBeenCalledTimes(1);

    // Age the stored activity stamp past the inactivity window.
    localStorage.setItem(
      'analytics_session_activity',
      (Date.now() - SESSION_INACTIVITY_TIMEOUT_MS - 1000).toString(),
    );

    await newTab().initSession();

    expect(insert).toHaveBeenCalledTimes(2);
    expect(insert.mock.calls[1][0].id).not.toBe(insert.mock.calls[0][0].id);
  });

  it('persists session state in localStorage so tabs share it', async () => {
    await newTab().initSession();

    // sessionStorage is per-tab: storing the session there is what made a second
    // tab register as a separate visitor. It must live in localStorage instead.
    expect(localStorage.getItem('analytics_session_id')).toBeTruthy();
    expect(sessionStorage.getItem('analytics_session_id')).toBeNull();
  });

  it('ends the session only when the last tab closes', async () => {
    const tabA = newTab();
    const tabB = newTab();
    await tabA.initSession();
    await tabB.initSession();

    // Each real tab owns its own window, so capture each instance's pagehide
    // handler and fire them independently rather than dispatching once globally.
    const closeTab = (tab: AnalyticsTrackingService): (() => void) => {
      let handler: EventListener | undefined;
      const spy = vi
        .spyOn(window, 'addEventListener')
        .mockImplementation((type: string, fn: EventListenerOrEventListenerObject) => {
          if (type === 'pagehide') handler = fn as EventListener;
        });
      tab.setupPageLifecycleListeners();
      spy.mockRestore();
      return () => handler?.(new Event('pagehide'));
    };

    const closeA = closeTab(tabA);
    const closeB = closeTab(tabB);

    const endSessionCalls = () =>
      vi
        .mocked(globalThis.fetch)
        .mock.calls.filter((call) => String(call[0]).includes('end_session')).length;

    // First tab closing: the other tab is still open, so the session lives on.
    closeA();
    expect(endSessionCalls()).toBe(0);

    // Last tab closing: presence must drop immediately.
    closeB();
    expect(endSessionCalls()).toBe(1);
  });

  it('keeps the same visitor_hash across tabs', async () => {
    await newTab().initSession();
    localStorage.removeItem('analytics_session_id');
    await newTab().initSession();

    expect(insert.mock.calls[1][0].visitor_hash).toBe(insert.mock.calls[0][0].visitor_hash);
  });

  it('does not track the owner while the dashboard is signed in', async () => {
    getSession.mockResolvedValue({ data: { session: { user: { id: 'owner' } } } });

    await newTab().initSession();

    expect(insert).not.toHaveBeenCalled();
    expect(localStorage.getItem('analytics_session_id')).toBeNull();
  });

  it('keeps excluding the owner after signing out of the dashboard', async () => {
    getSession.mockResolvedValue({ data: { session: { user: { id: 'owner' } } } });
    await newTab().initSession();

    // Signed out: no auth session, but still the owner's browser.
    getSession.mockResolvedValue({ data: { session: null } });
    await newTab().initSession();

    expect(insert).not.toHaveBeenCalled();
  });

  it('resumes tracking the owner browser when ?tracking=on is used', async () => {
    localStorage.setItem('analytics_exclude_owner', '1');
    const search = vi.spyOn(window, 'location', 'get');
    search.mockReturnValue({ ...window.location, search: '?tracking=on' } as Location);

    await newTab().initSession();

    expect(insert).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('analytics_exclude_owner')).toBeNull();
  });
});
