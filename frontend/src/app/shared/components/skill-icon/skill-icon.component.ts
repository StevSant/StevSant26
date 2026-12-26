import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ImgFallbackDirective } from '@shared/directives/img-fallback.directive';
import { getSkillIconPath } from '@shared/utils/skill-icons';

/**
 * Decorative icon for a skill. Known skills use a self-hosted glyph in the current text colour, so
 * it stays visible on every theme; others fall back to the URL stored in the CMS, or render nothing.
 *
 * Size it with a class on the host: `<app-skill-icon class="size-4" name="Python" />`.
 */
@Component({
  selector: 'app-skill-icon',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ImgFallbackDirective],
  template: `
    @if (glyph(); as path) {
      <span class="glyph" [style.mask-image]="path" [style.-webkit-mask-image]="path"></span>
    } @else if (iconUrl()) {
      <img
        [src]="iconUrl()"
        appImgFallback
        alt=""
        loading="lazy"
        class="h-full w-full object-contain"
      />
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
    }
    :host:empty {
      display: none;
    }
    .glyph {
      width: 100%;
      height: 100%;
      background-color: currentColor;
      mask: center / contain no-repeat;
    }
  `,
  host: { 'aria-hidden': 'true', '[class.hidden]': '!glyph() && !iconUrl()' },
})
export class SkillIconComponent {
  name = input.required<string>();
  /** Icon URL from the CMS, used only when there is no self-hosted glyph. */
  iconUrl = input<string | null>(null);

  protected glyph = computed(() => {
    const path = getSkillIconPath(this.name());
    return path ? `url("${path}")` : null;
  });
}
