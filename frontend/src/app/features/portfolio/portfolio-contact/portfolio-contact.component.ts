import { Component, DOCUMENT, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { PortfolioDataService } from '../services/portfolio-data.service';
import { CvService } from '../services/cv.service';
import { whenDataReady } from '../services/when-data-ready.util';
import { SeoService } from '@core/services/seo.service';
import { TranslateService } from '@core/services/translate.service';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { PortfolioPageComponent } from '../components/portfolio-page/portfolio-page.component';
import { LineIconComponent } from '@shared/components/line-icon';
import { SectionHeadingComponent } from '@shared/components/section-heading/section-heading.component';
import { copyText } from '@shared/utils/copy-text.util';
import { buildContactChannels } from './build-contact-channels.util';

type CopyTarget = 'email' | 'message';

/**
 * Ways to reach the owner. The form only prepares an email: the site has no mail backend, so the
 * visitor's own email app sends it, and the page says so rather than claiming a message was sent.
 */
@Component({
  selector: 'app-portfolio-contact',
  standalone: true,
  imports: [
    FormsModule,
    TranslatePipe,
    PortfolioPageComponent,
    LineIconComponent,
    SectionHeadingComponent,
  ],
  templateUrl: './portfolio-contact.component.html',
})
export class PortfolioContactComponent implements OnInit {
  protected data = inject(PortfolioDataService);
  protected cv = inject(CvService);
  private document = inject(DOCUMENT);
  private seoService = inject(SeoService);
  private translateService = inject(TranslateService);

  contactName = signal('');
  contactMessage = signal('');

  /** The draft was handed to the visitor's email app. Whether they sent it is unknown. */
  draftOpened = signal(false);
  copyResult = signal<{ target: CopyTarget; copied: boolean } | null>(null);

  channels = computed(() => buildContactChannels(this.data.profile()));

  openDraft(form: NgForm): void {
    const email = this.data.profile()?.email;
    if (!email) return;
    if (form.invalid) {
      form.control.markAllAsTouched();
      this.document.querySelector<HTMLElement>('form .ng-invalid')?.focus();
      return;
    }

    const subject = encodeURIComponent(
      this.translateService.instant('portfolio.contact.subject', {
        name: this.contactName().trim(),
      }),
    );
    const body = encodeURIComponent(this.contactMessage().trim());
    window.open(`mailto:${email}?subject=${subject}&body=${body}`, '_self');
    this.copyResult.set(null);
    this.draftOpened.set(true);
  }

  async copy(target: CopyTarget): Promise<void> {
    const text = target === 'email' ? this.data.profile()?.email : this.contactMessage();
    if (!text) return;
    this.copyResult.set({ target, copied: await copyText(text) });
  }

  constructor() {
    whenDataReady(this.data, () => this.updateSeo());
  }

  ngOnInit(): Promise<void> {
    return this.data.initialize();
  }

  private updateSeo(): void {
    const siteUrl = this.seoService.getSiteUrl();
    const locale = this.translateService.currentLang() === 'es' ? 'es_ES' : 'en_US';
    this.seoService.updateMeta({
      title: this.translateService.instant('seo.contact.title'),
      description: this.translateService.instant('seo.contact.description'),
      url: `${siteUrl}/contact`,
      locale,
      keywords: this.translateService.instant('seo.keywords.contact'),
    });
    this.seoService.setJsonLd(
      this.seoService.buildBreadcrumbSchema([
        { name: this.translateService.instant('seo.home.title'), url: siteUrl },
        { name: this.translateService.instant('seo.contact.title'), url: `${siteUrl}/contact` },
      ]),
    );
  }
}
