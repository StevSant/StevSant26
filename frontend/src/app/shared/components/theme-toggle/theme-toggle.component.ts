import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ThemeService } from '@core/services/theme.service';
import { AVAILABLE_THEMES } from '@core/services/theme.constants';
import { THEME_ICONS } from '@shared/config/theme-icons.constants';
import { DisclosureDirective } from '@shared/directives/disclosure.directive';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { LineIconComponent } from '../line-icon';

@Component({
  selector: 'app-theme-toggle',
  imports: [NgTemplateOutlet, DisclosureDirective, LineIconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './theme-toggle.component.html',
  styleUrl: '../preference-picker.css',
})
export class ThemeToggleComponent {
  protected readonly themeService = inject(ThemeService);

  /** Lists the options in place instead of behind a dropdown, for use inside another menu. */
  readonly inline = input(false);

  protected readonly themes = AVAILABLE_THEMES;
  protected readonly icons = THEME_ICONS;
  protected readonly currentIcon = computed(() => {
    const current = this.themes.find(({ id }) => id === this.themeService.currentTheme());
    return THEME_ICONS[current?.iconType ?? 'moon'];
  });
}
