import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { TranslateService } from '@core/services/translate.service';
import { ContentSection, Image, SourceType } from '@core/models';
import { SECTION_KEY_OPTIONS } from '@shared/components/content-section-manager/section-key-options';
import { ImageLightboxComponent } from '@shared/components/image-lightbox/image-lightbox.component';
import { MarkdownPipe } from '@shared/pipes/markdown.pipe';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { PortfolioDataService } from '../../services/portfolio-data.service';
import { TocItem, groupContentSections } from '../../utils';
import { DetailTocComponent } from '../detail-toc/detail-toc.component';

const MIN_TOC_ITEMS = 2;

/**
 * Body of a detail page: every written section in reading order, with links to jump between them.
 * Page-specific sections (related projects, documents) are projected after the written ones; list
 * them in `extraItems` so they appear in the links too.
 */
@Component({
  selector: 'app-portfolio-content-sections',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The section bodies are HTML from the CMS, out of reach of scoped styles.
  encapsulation: ViewEncapsulation.None,
  imports: [DetailTocComponent, ImageLightboxComponent, MarkdownPipe, TranslatePipe],
  templateUrl: './portfolio-content-sections.component.html',
  styleUrl: './portfolio-content-sections.component.css',
  host: { class: 'block' },
})
export class PortfolioContentSectionsComponent {
  protected data = inject(PortfolioDataService);
  private translate = inject(TranslateService);

  sourceType = input.required<SourceType>();
  sourceId = input.required<number>();
  /** Text shown before the first section, usually the rest of the description. */
  intro = input('');
  extraItems = input<TocItem[]>([]);

  protected groups = computed(() =>
    groupContentSections(
      this.data.getContentSections(this.sourceType(), this.sourceId()),
      (key, sections) => this.labelOf(key, sections),
    ),
  );
  protected tocItems = computed<TocItem[]>(() => [
    ...this.groups().map(({ id, label }) => ({ id, label })),
    ...this.extraItems(),
  ]);
  protected hasToc = computed(() => this.tocItems().length >= MIN_TOC_ITEMS);

  protected lightboxImages = signal<Image[]>([]);
  protected lightboxStartIndex = signal(0);

  protected openLightbox(images: Image[], index: number): void {
    this.lightboxStartIndex.set(index);
    this.lightboxImages.set(images);
  }

  protected closeLightbox(): void {
    this.lightboxImages.set([]);
  }

  protected sectionImages(section: ContentSection): Image[] {
    return this.data.getAllImages('content_section', section.id);
  }

  /** A lone section names its group with its own title, which says more than the generic key. */
  private labelOf(key: string, sections: ContentSection[]): string {
    const ownTitle = this.data.getSectionTitle(sections[0]);
    if (sections.length === 1 && ownTitle) return ownTitle;
    const labelKey = SECTION_KEY_OPTIONS.find((option) => option.value === key)?.labelKey;
    return labelKey ? this.translate.instant(labelKey) : ownTitle || key.replace(/_/g, ' ');
  }
}
