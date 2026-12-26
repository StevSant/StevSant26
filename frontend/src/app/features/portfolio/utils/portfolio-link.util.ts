import { environment } from '../../../../environments/environment';

/**
 * Router commands for a public page, e.g. `portfolioLink('projects', 7)`.
 * Development builds mount the portfolio under `/portfolio`, so a hardcoded `/projects/7` would
 * fall through to the dashboard there.
 */
export function portfolioLink(...segments: (string | number)[]): (string | number)[] {
  return environment.production ? ['/', ...segments] : ['/', 'portfolio', ...segments];
}
