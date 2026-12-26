import {
  ApplicationConfig,
  inject,
  mergeApplicationConfig,
  provideAppInitializer,
} from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';
import { TranslateService } from './core/services/translate.service';
import { PortfolioDataService } from './features/portfolio/services/portfolio-data.service';

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    // Everything is in memory before the first render, so prerendered pages need no async waits.
    provideAppInitializer(async () => {
      const translate = inject(TranslateService);
      const portfolioData = inject(PortfolioDataService);
      await Promise.all([translate.loadForPrerender(), portfolioData.initialize()]);
    }),
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
