import { Injectable, inject, isDevMode } from '@angular/core';
import { CrudService } from '@core/services/crud.service';
import { LoggerService } from '@core/services/logger.service';
import { PortfolioDataset } from './portfolio-dataset.model';

type TableQuery = PromiseLike<{ data: unknown; error?: { message: string } | null }>;

const PRERENDER_ATTEMPTS = 4;
const PRERENDER_RETRY_DELAY_MS = 1500;
const LIVE_ATTEMPTS = 3;
const LIVE_RETRY_DELAY_MS = 600;

/** One fetch serves every page a prerender worker renders. */
let prerenderCache: Promise<PortfolioDataset> | undefined;

/** Fetches every public portfolio table in a single parallel round trip. */
@Injectable({ providedIn: 'root' })
export class PortfolioDatasetLoader {
  private crud = inject(CrudService);
  private logger = inject(LoggerService);

  /**
   * Retries the tables that fail. Those that keep failing are logged and left out, so callers can
   * keep what they already have.
   */
  async load(): Promise<Partial<PortfolioDataset>> {
    let { dataset, failures } = await this.fetchTables();
    for (let attempt = 1; attempt < LIVE_ATTEMPTS && failures.length > 0; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, LIVE_RETRY_DELAY_MS * attempt));
      const retried = await this.fetchTables(Object.keys(dataset));
      dataset = { ...dataset, ...retried.dataset };
      failures = retried.failures;
    }
    if (failures.length > 0) {
      this.logger.warn(`Portfolio tables not loaded: ${failures.join('; ')}`);
    }
    return dataset;
  }

  /**
   * Complete dataset for prerendering. Rejects when Supabase stays unavailable, which fails the
   * build: the host then keeps serving the previous deployment instead of publishing empty pages.
   */
  loadForPrerender(): Promise<PortfolioDataset> {
    if (isDevMode()) return this.fetchComplete(1);
    prerenderCache ??= this.fetchComplete(PRERENDER_ATTEMPTS);
    return prerenderCache;
  }

  private async fetchComplete(attempts: number): Promise<PortfolioDataset> {
    let reason = '';
    for (let attempt = 1; attempt <= attempts; attempt++) {
      const { dataset, failures } = await this.fetchTables();
      if (failures.length === 0 && dataset.profiles?.length) {
        return dataset as PortfolioDataset;
      }
      reason = failures.join('; ') || 'the profile table returned no rows';
      if (attempt < attempts) {
        await new Promise((resolve) => setTimeout(resolve, PRERENDER_RETRY_DELAY_MS * attempt));
      }
    }
    throw new Error(`Portfolio data unavailable for prerendering: ${reason}`);
  }

  private async fetchTables(loadedKeys: string[] = []): Promise<{
    dataset: Partial<PortfolioDataset>;
    failures: string[];
  }> {
    const failures: string[] = [];
    const entries = await Promise.all(
      Object.entries(this.buildQueries()).map(async ([key, query]) => {
        // Queries are lazy: one that is never awaited sends no request.
        if (loadedKeys.includes(key)) return null;
        try {
          const { data, error } = await query;
          if (data && !error) return [key, data] as const;
          failures.push(`${key}: ${error?.message ?? 'no data'}`);
        } catch (error) {
          failures.push(`${key}: ${error instanceof Error ? error.message : String(error)}`);
        }
        return null;
      }),
    );
    const dataset = Object.fromEntries(entries.filter((entry) => entry !== null));
    return { dataset: dataset as Partial<PortfolioDataset>, failures };
  }

  /** Translations carry only the language code, the single field translation lookup needs. */
  private buildQueries(): Record<keyof PortfolioDataset, TableQuery> {
    const translated = (table: string) => `translations:${table}(*, language:language(code))`;
    const active = (table: string, columns: string) =>
      this.crud.from(table).select(columns).eq('is_archived', false);

    return {
      profiles: this.crud
        .from('profile')
        .select(`*, ${translated('profile_translation')}`)
        .limit(1),
      projects: active('project', `*, ${translated('project_translation')}`)
        .order('is_pinned', { ascending: false })
        .order('position', { ascending: true })
        // Positions repeat; without this, tied projects change places between loads.
        .order('created_at', { ascending: false }),
      experiences: active('experience', `*, ${translated('experience_translation')}`).order(
        'start_date',
        { ascending: false },
      ),
      educations: active('education', `*, ${translated('education_translation')}`).order(
        'start_date',
        { ascending: false },
      ),
      competitions: active('competitions', `*, ${translated('competitions_translation')}`).order(
        'date',
        { ascending: false },
      ),
      events: active('event', `*, ${translated('event_translation')}`).order('assisted_at', {
        ascending: false,
      }),
      skills: this.crud
        .from('skill')
        .select(
          `*, ${translated('skill_translation')}, category:skill_category(*, ${translated('skill_category_translation')})`,
        )
        .order('position', { ascending: true }),
      skillUsages: active('skill_usages', '*').order('position', { ascending: true }),
      images: active('image', '*').order('position', { ascending: true }),
      contentSections: active(
        'content_section',
        `*, ${translated('content_section_translation')}`,
      ).order('position', { ascending: true }),
      documents: active(
        'document',
        `*, language:language(*), ${translated('document_translation')}`,
      ).order('position', { ascending: true }),
    };
  }
}
