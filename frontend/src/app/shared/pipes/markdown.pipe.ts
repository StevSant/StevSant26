import { Pipe, PipeTransform, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { renderMarkdown } from '@shared/utils/render-markdown.util';

/** Renders CMS content-section bodies as HTML. See `renderMarkdown` for the supported syntax. */
@Pipe({
  name: 'markdown',
  standalone: true,
})
export class MarkdownPipe implements PipeTransform {
  private sanitizer = inject(DomSanitizer);

  transform(value: string | null | undefined): SafeHtml {
    if (!value) return '';
    // Safe to trust: renderMarkdown escapes the source before adding its own tags.
    return this.sanitizer.bypassSecurityTrustHtml(renderMarkdown(value));
  }
}
