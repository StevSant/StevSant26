import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LineIconComponent } from '@shared/components/line-icon';
import { DisclosureDirective } from '@shared/directives/disclosure.directive';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { PORTFOLIO_NAV_LINKS } from '../portfolio-nav-links.constants';

/** Desktop page links. */
@Component({
  selector: 'app-portfolio-navbar',
  imports: [RouterLink, RouterLinkActive, DisclosureDirective, LineIconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './portfolio-navbar.component.html',
  styleUrl: './portfolio-navbar.component.css',
})
export class PortfolioNavbarComponent {
  protected readonly primaryLinks = PORTFOLIO_NAV_LINKS.filter(({ isPrimary }) => isPrimary);
  protected readonly moreLinks = PORTFOLIO_NAV_LINKS.filter(({ isPrimary }) => !isPrimary);
}
