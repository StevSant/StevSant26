import {
  afterNextRender,
  Component,
  DOCUMENT,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { PortfolioDataService } from '../services/portfolio-data.service';
import { CvService } from '../services/cv.service';
import { whenDataReady } from '../services/when-data-ready.util';
import {
  ContactMessageResult,
  ContactMessageService,
} from '@core/services/contact-message.service';
import { SeoService } from '@core/services/seo.service';
import { TranslateService } from '@core/services/translate.service';
import { TranslatePipe } from '@shared/pipes/translate.pipe';
import { PortfolioPageComponent } from '../components/portfolio-page/portfolio-page.component';
import { LineIconComponent } from '@shared/components/line-icon';
import { SectionHeadingComponent } from '@shared/components/section-heading/section-heading.component';
import { copyText } from '@shared/utils/copy-text.util';
import { buildContactChannels } from './build-contact-channels.util';

type CopyTarget = 'email' | 'message';

/** Ways to reach the owner, and a form that sends a message from the page. */
@Component({
  selector: 'app-portfolio-contact',
  standalone: true,
  imports: [
    FormsModule,
    NgTemplateOutlet,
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
  private contactMessages = inject(ContactMessageService);

  contactName = signal('');
  contactEmail = signal('');
  contactMessage = signal('');
  /** Hidden field that only bots fill in. */
  website = signal('');

  /** Same rule as the database check on contact_message.sender_email. */
  protected readonly emailPattern = '[^@\\s?&%=,;:<>"]+@[^@\\s?&%=,;:<>"]+\\.[^@\\s?&%=,;:<>"]+';

  /** Before hydration a submit would reload the page with the message in the URL. */
  ready = signal(false);
  sending = signal(false);
  result = signal<ContactMessageResult | null>(null);
  copyResult = signal<{ target: CopyTarget; copied: boolean } | null>(null);

  channels = computed(() => buildContactChannels(this.data.profile()));

  async send(form: NgForm): Promise<void> {
    if (this.sending()) return;
    if (form.invalid) {
      form.control.markAllAsTouched();
      this.document.querySelector<HTMLElement>('form .ng-invalid')?.focus();
      return;
    }

    this.copyResult.set(null);
    this.result.set(null);
    this.sending.set(true);
    const result = await this.contactMessages.send({
      name: this.contactName(),
      email: this.contactEmail(),
      message: this.contactMessage(),
      website: this.website(),
    });
    this.sending.set(false);
    this.result.set(result);
    if (result === 'sent') {
      this.contactMessage.set('');
      form.controls['message'].reset('');
    }
  }

  async copy(target: CopyTarget): Promise<void> {
    const text = target === 'email' ? this.data.profile()?.email : this.contactMessage();
    if (!text) return;
    this.copyResult.set({ target, copied: await copyText(text) });
  }

  constructor() {
    afterNextRender(() => this.ready.set(true));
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
