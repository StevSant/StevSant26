import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Shown in place of a list with nothing in it. Project a button or link that offers a way out. */
@Component({
  selector: 'app-empty-state',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="flex flex-col items-start gap-4 rounded-(--radius-md) border border-dashed border-(--color-border-secondary) p-6 sm:p-8"
    >
      <p class="max-w-[55ch] text-(--color-text-secondary)">{{ message() }}</p>
      <ng-content />
    </div>
  `,
})
export class EmptyStateComponent {
  message = input.required<string>();
}
