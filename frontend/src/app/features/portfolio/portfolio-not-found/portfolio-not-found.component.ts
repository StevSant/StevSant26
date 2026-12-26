import { Component, effect, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { SeoService } from '@core/services/seo.service';
import { TranslateService } from '@core/services/translate.service';
import { PortfolioPageComponent } from '../components/portfolio-page/portfolio-page.component';
import { portfolioLink } from '../utils';

/** Shown for unknown addresses and for entries that no longer exist. */
@Component({
  selector: 'app-portfolio-not-found',
  standalone: true,
  imports: [RouterLink, TranslatePipe, PortfolioPageComponent],
  templateUrl: './portfolio-not-found.component.html',
})
export class PortfolioNotFoundComponent {
  private seoService = inject(SeoService);
  private translate = inject(TranslateService);

  protected readonly path = inject(Router).url.split(/[?#]/)[0];
  protected readonly links = [
    { labelKey: 'portfolio.nav.projects', link: portfolioLink('projects') },
    { labelKey: 'portfolio.nav.experience', link: portfolioLink('experience') },
    { labelKey: 'portfolio.nav.contact', link: portfolioLink('contact') },
  ];

  constructor() {
    effect(() =>
      this.seoService.markNotFound(
        this.translate.instant('portfolio.notFound.title'),
        this.translate.instant('portfolio.notFound.message'),
      ),
    );
  }
}
