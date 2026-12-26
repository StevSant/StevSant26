import { Injectable, computed, inject, signal } from '@angular/core';
import { AnalyticsTrackingService } from '@core/services/analytics-tracking.service';
import { TranslateService } from '@core/services/translate.service';
import { Document } from '@core/models';
import { downloadFile } from '@shared/utils/download-file.util';
import { PortfolioDataService } from './portfolio-data.service';

const FALLBACK_LABEL = 'CV';
const FALLBACK_FILE_NAME = 'CV.pdf';

/** Picks the CV to offer first and downloads any of them with tracking. */
@Injectable({ providedIn: 'root' })
export class CvService {
  private readonly data = inject(PortfolioDataService);
  private readonly analytics = inject(AnalyticsTrackingService);
  private readonly translate = inject(TranslateService);

  /**
   * Every CV, those in the visitor's language first. Within a language the pinned one leads, then
   * the dashboard order, then id: several share a position, and the default must not vary.
   */
  readonly documents = computed(() => {
    const lang = this.translate.currentLang();
    const isForeign = (cv: Document) => Number(cv.language?.code !== lang);
    return [...this.data.cvDocuments()].sort(
      (a, b) =>
        isForeign(a) - isForeign(b) ||
        Number(b.is_pinned) - Number(a.is_pinned) ||
        (a.position ?? Infinity) - (b.position ?? Infinity) ||
        a.id - b.id,
    );
  });

  /** The CV a single click should give this visitor. */
  readonly preferred = computed(() => this.documents().at(0));

  readonly downloading = signal(false);

  label(cv: Document): string {
    return (cv.label || cv.file_name || FALLBACK_LABEL).trim();
  }

  async download(cv: Document): Promise<void> {
    if (this.downloading()) return;
    this.downloading.set(true);
    void this.analytics.trackCvDownload({
      documentId: cv.id,
      fileName: cv.label || cv.file_name || FALLBACK_LABEL,
      language: cv.language?.name || undefined,
    });
    try {
      await downloadFile(cv.url, cv.file_name || FALLBACK_FILE_NAME);
    } finally {
      this.downloading.set(false);
    }
  }
}
