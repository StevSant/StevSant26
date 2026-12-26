import { effect } from '@angular/core';
import { PortfolioDataService } from './portfolio-data.service';

/**
 * Runs `update` once portfolio data is available and again whenever a signal it reads changes, such
 * as the language or refreshed content. Call from an injection context.
 */
export function whenDataReady(
  data: Pick<PortfolioDataService, 'loading'>,
  update: () => void,
): void {
  effect(() => {
    if (!data.loading()) update();
  });
}
