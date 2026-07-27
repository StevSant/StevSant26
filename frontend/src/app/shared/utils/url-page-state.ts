import { inject, Signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';

/** Pagination state read from and written to `?page=N`. */
export interface UrlPageState {
  /** The requested page, never below 1. Callers clamp it against their own total. */
  page: Signal<number>;
  /** Navigates to a page. Page 1 is the bare URL, so the first page has one address. */
  goToPage: (page: number, replaceUrl?: boolean) => void;
}

/**
 * Keeps list pagination in the URL instead of component state, so a page can be
 * linked, bookmarked, reached with the back button, and crawled.
 *
 * Must be called from an injection context — a component field initializer.
 */
export function urlPageState(): UrlPageState {
  const route = inject(ActivatedRoute);
  const router = inject(Router);

  const page = toSignal(
    route.queryParamMap.pipe(
      map((params) => {
        const parsed = Number(params.get('page'));
        return Number.isInteger(parsed) && parsed > 1 ? parsed : 1;
      }),
    ),
    { initialValue: 1 },
  );

  const goToPage = (target: number, replaceUrl = false): void => {
    if (target === page()) return;
    void router.navigate([], {
      relativeTo: route,
      queryParams: { page: target > 1 ? target : null },
      queryParamsHandling: 'merge',
      replaceUrl,
    });
  };

  return { page, goToPage };
}
