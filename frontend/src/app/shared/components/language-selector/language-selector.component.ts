import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { TranslateService } from '@core/services/translate.service';
import { APP_LANGUAGES } from '@shared/config/app-languages.constants';
import { DisclosureDirective } from '@shared/directives/disclosure.directive';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { LineIconComponent } from '../line-icon';

@Component({
  selector: 'app-language-selector',
  imports: [NgTemplateOutlet, DisclosureDirective, LineIconComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './language-selector.component.html',
  styleUrl: '../preference-picker.css',
})
export class LanguageSelectorComponent {
  protected readonly translateService = inject(TranslateService);

  /** Lists the options in place instead of behind a dropdown, for use inside another menu. */
  readonly inline = input(false);

  protected readonly languages = APP_LANGUAGES;
}
