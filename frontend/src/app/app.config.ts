import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  APP_INITIALIZER,
  PLATFORM_ID,
  isDevMode,
} from '@angular/core';
import { provideRouter, withViewTransitions } from '@angular/router';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { isPlatformBrowser } from '@angular/common';
import { MAT_ICON_DEFAULT_OPTIONS } from '@angular/material/icon';
import { provideServiceWorker } from '@angular/service-worker';

import { routes } from './app.routes';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';

/**
 * Captures referral/campaign query params before Angular's router
 * strips them via redirects (e.g. / → /dashboard in dev mode, or SSR 302).
 * Stores in a cookie (survives redirects) with 5 min TTL.
 */
function captureAnalyticsRef(platformId: object) {
  return () => {
    if (!isPlatformBrowser(platformId)) return;
    try {
      const params = new URLSearchParams(window.location.search);
      const ref = params.get('ref') || params.get('utm_source');
      if (ref) {
        document.cookie =
          'analytics_ref=' + encodeURIComponent(ref) + ';path=/;max-age=300;SameSite=Lax';
      }

      const attribution = {
        source: params.get('utm_source') || params.get('ref'),
        medium: params.get('utm_medium'),
        campaign: params.get('utm_campaign'),
        content: params.get('utm_content'),
      };
      if (Object.values(attribution).some(Boolean)) {
        document.cookie =
          'analytics_attribution=' +
          encodeURIComponent(JSON.stringify(attribution)) +
          ';path=/;max-age=900;SameSite=Lax';
      }
    } catch {
      /* ignore */
    }
  };
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withViewTransitions()),
    provideClientHydration(withEventReplay()),
    provideHttpClient(withFetch()),
    {
      provide: APP_INITIALIZER,
      useFactory: captureAnalyticsRef,
      deps: [PLATFORM_ID],
      multi: true,
    },
    {
      provide: MAT_ICON_DEFAULT_OPTIONS,
      useValue: { fontSet: 'material-symbols-outlined' },
    },
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
