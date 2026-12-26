import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LanguageSelectorComponent } from '@shared/components/language-selector/language-selector.component';
import { LineIconComponent } from '@shared/components/line-icon';
import { ThemeToggleComponent } from '@shared/components/theme-toggle/theme-toggle.component';
import { TrackInterestDirective } from '@shared/directives/track-interest.directive';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { CvService } from '../../services/cv.service';
import { PortfolioCvListComponent } from '../portfolio-cv-menu/portfolio-cv-list.component';
import { PORTFOLIO_NAV_LINKS } from '../portfolio-nav-links.constants';
import { PortfolioPaletteTriggerComponent } from '../portfolio-palette/portfolio-palette-trigger.component';

@Component({
  selector: 'app-portfolio-mobile-menu',
  imports: [
    LanguageSelectorComponent,
    LineIconComponent,
    PortfolioCvListComponent,
    PortfolioPaletteTriggerComponent,
    RouterLink,
    RouterLinkActive,
    ThemeToggleComponent,
    TrackInterestDirective,
    TranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './portfolio-mobile-menu.component.html',
  styleUrl: './portfolio-mobile-menu.component.css',
})
export class PortfolioMobileMenuComponent {
  protected readonly cv = inject(CvService);
  protected readonly links = PORTFOLIO_NAV_LINKS;

  readonly closeMobileMenu = output<void>();
}
