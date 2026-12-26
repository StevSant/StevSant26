import { PrerenderFallback, RenderMode, ServerRoute } from '@angular/ssr';
import { inject } from '@angular/core';
import { PortfolioDatasetLoader } from './features/portfolio/services/portfolio-dataset-loader.service';

/** One page per item published at build time. Later items are rendered in the browser. */
function prerenderDetails(
  path: string,
  table: 'projects' | 'experiences' | 'competitions' | 'events',
): ServerRoute {
  return {
    path,
    renderMode: RenderMode.Prerender,
    fallback: PrerenderFallback.Client,
    getPrerenderParams: async () => {
      const dataset = await inject(PortfolioDatasetLoader).loadForPrerender();
      return dataset[table].map(({ id }) => ({ id: String(id) }));
    },
  };
}

export const serverRoutes: ServerRoute[] = [
  // Auth
  {
    path: 'login',
    renderMode: RenderMode.Prerender,
  },
  // Dashboard — protected, no SSR needed
  {
    path: 'dashboard/**',
    renderMode: RenderMode.Client,
  },
  // Portfolio — static list pages (prerender for SEO)
  {
    path: '',
    renderMode: RenderMode.Prerender,
  },
  {
    path: 'projects',
    renderMode: RenderMode.Prerender,
  },
  {
    path: 'experience',
    renderMode: RenderMode.Prerender,
  },
  {
    path: 'skills',
    renderMode: RenderMode.Prerender,
  },
  {
    path: 'education',
    renderMode: RenderMode.Prerender,
  },
  {
    path: 'competitions',
    renderMode: RenderMode.Prerender,
  },
  {
    path: 'events',
    renderMode: RenderMode.Prerender,
  },
  {
    path: 'contact',
    renderMode: RenderMode.Prerender,
  },
  prerenderDetails('projects/:id', 'projects'),
  prerenderDetails('experience/:id', 'experiences'),
  prerenderDetails('competitions/:id', 'competitions'),
  prerenderDetails('events/:id', 'events'),
  // Published as 404.html by scripts/finalize-build.js
  {
    path: 'not-found',
    renderMode: RenderMode.Prerender,
  },
  // Referrer links and unknown URLs
  {
    path: '**',
    renderMode: RenderMode.Client,
  },
];
