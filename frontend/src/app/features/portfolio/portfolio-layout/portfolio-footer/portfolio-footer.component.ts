import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { PortfolioDataService } from '../../services/portfolio-data.service';
import { PORTFOLIO_NAV_LINKS } from '../portfolio-nav-links.constants';

@Component({
  selector: 'app-portfolio-footer',
  imports: [RouterLink, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './portfolio-footer.component.html',
})
export class PortfolioFooterComponent {
  private readonly data = inject(PortfolioDataService);

  readonly profileName = input<string>('');
  readonly currentYear = input<number>(new Date().getFullYear());

  protected readonly pages = PORTFOLIO_NAV_LINKS;

  protected readonly profileLinks = computed(() => {
    const profile = this.data.profile();
    return [
      { label: 'LinkedIn', url: profile?.linkedin_url },
      { label: 'GitHub', url: profile?.github_url },
      { label: 'Instagram', url: profile?.instagram_url },
    ].filter((link) => !!link.url);
  });
  protected readonly email = computed(() => this.data.profile()?.email);

  protected scrollToTop(): void {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }
}
