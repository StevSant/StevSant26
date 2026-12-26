import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PortfolioContactComponent } from './portfolio-contact.component';
import { buildContactChannels } from './build-contact-channels.util';
import { CvService } from '../services/cv.service';
import { PortfolioDataService } from '../services/portfolio-data.service';
import { Profile } from '@core/models';
import { ContactMessageService } from '@core/services/contact-message.service';
import { SeoService } from '@core/services/seo.service';
import { TranslateService } from '@core/services/translate.service';

describe('PortfolioContactComponent', () => {
  const send = vi.fn();

  beforeEach(() => {
    send.mockReset().mockResolvedValue('sent');
    TestBed.configureTestingModule({
      imports: [PortfolioContactComponent],
      providers: [
        {
          provide: PortfolioDataService,
          useValue: {
            loading: signal(true),
            isComplete: signal(false),
            profile: signal({ email: 'owner@example.com' }),
            initialize: vi.fn().mockResolvedValue(undefined),
          },
        },
        {
          provide: CvService,
          useValue: { preferred: signal(undefined), downloading: signal(false) },
        },
        { provide: ContactMessageService, useValue: { send } },
        { provide: SeoService, useValue: { getSiteUrl: () => '' } },
        {
          provide: TranslateService,
          useValue: { instant: (key: string) => key, version: () => 0, currentLang: () => 'en' },
        },
      ],
    });
  });

  async function submit(name: string, email: string, message: string) {
    const fixture = TestBed.createComponent(PortfolioContactComponent);
    fixture.componentInstance.contactName.set(name);
    fixture.componentInstance.contactEmail.set(email);
    fixture.componentInstance.contactMessage.set(message);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  it('sends the message, confirms it and clears the text', async () => {
    const fixture = await submit('Ana', 'ana@example.com', 'Hello');

    expect(send).toHaveBeenCalledExactlyOnceWith({
      name: 'Ana',
      email: 'ana@example.com',
      message: 'Hello',
      website: '',
    });
    expect(fixture.nativeElement.textContent).toContain('portfolio.contact.sent');
    expect(fixture.componentInstance.contactMessage()).toBe('');
    expect(fixture.nativeElement.textContent).not.toContain('portfolio.contact.messageRequired');
  });

  it('keeps the message and offers to copy it when sending fails', async () => {
    send.mockResolvedValue('failed');
    const fixture = await submit('Ana', 'ana@example.com', 'Hello');

    expect(fixture.nativeElement.textContent).toContain('portfolio.contact.failed');
    expect(fixture.nativeElement.textContent).toContain('portfolio.contact.copyMessage');
    expect(fixture.componentInstance.contactMessage()).toBe('Hello');
  });

  it('explains the hourly limit', async () => {
    send.mockResolvedValue('limited');
    const fixture = await submit('Ana', 'ana@example.com', 'Hello');

    expect(fixture.nativeElement.textContent).toContain('portfolio.contact.limited');
  });

  it('shows what is missing instead of sending', async () => {
    const fixture = await submit('', 'ana@example', '');

    expect(send).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('portfolio.contact.nameRequired');
    expect(fixture.nativeElement.textContent).toContain('portfolio.contact.emailRequired');
    expect(fixture.nativeElement.textContent).toContain('portfolio.contact.messageRequired');
  });
});

describe('buildContactChannels', () => {
  it('lists only the channels on the profile, with readable handles', () => {
    const profile = {
      linkedin_url: 'https://www.linkedin.com/in/someone/',
      whatsapp: '+593 99 000 0000',
      github_url: null,
      instagram_url: null,
    } as Profile;

    expect(buildContactChannels(profile)).toEqual([
      { name: 'LinkedIn', handle: 'someone', url: 'https://www.linkedin.com/in/someone/' },
      { name: 'WhatsApp', handle: '+593 99 000 0000', url: 'https://wa.me/593990000000' },
    ]);
  });
});
