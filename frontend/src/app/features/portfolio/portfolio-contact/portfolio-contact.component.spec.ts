import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PortfolioContactComponent } from './portfolio-contact.component';
import { buildContactChannels } from './build-contact-channels.util';
import { CvService } from '../services/cv.service';
import { PortfolioDataService } from '../services/portfolio-data.service';
import { Profile } from '@core/models';
import { SeoService } from '@core/services/seo.service';
import { TranslateService } from '@core/services/translate.service';

describe('PortfolioContactComponent', () => {
  const open = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('open', open.mockReset());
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
        { provide: SeoService, useValue: { getSiteUrl: () => '' } },
        {
          provide: TranslateService,
          useValue: { instant: (key: string) => key, version: () => 0, currentLang: () => 'en' },
        },
      ],
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  async function submit(name: string, message: string) {
    const fixture = TestBed.createComponent(PortfolioContactComponent);
    fixture.componentInstance.contactName.set(name);
    fixture.componentInstance.contactMessage.set(message);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    return fixture;
  }

  it('hands the message to the email app and says it is not sent yet', async () => {
    const fixture = await submit('Ana', 'Hello & welcome');

    expect(open).toHaveBeenCalledOnce();
    expect(open.mock.calls[0][0]).toContain('mailto:owner@example.com?subject=');
    expect(open.mock.calls[0][0]).toContain('body=Hello%20%26%20welcome');
    expect(fixture.nativeElement.textContent).toContain('portfolio.contact.draftOpened');
  });

  it('shows what is missing instead of opening an empty email', async () => {
    const fixture = await submit('', '');

    expect(open).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('portfolio.contact.nameRequired');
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
