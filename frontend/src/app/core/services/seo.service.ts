import { Injectable, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Meta, Title } from '@angular/platform-browser';
import { APP_NAME } from '@shared/config/app_name';
import { summarizeText } from '@shared/utils/summarize-text.util';
import { environment } from '../../../environments/environment';
import { SeoMetaOptions, JsonLdSchema } from './seo.types';
import { buildProfilePageSchema as _buildProfilePageSchema } from './build-profile-page-schema.util';
import {
  buildPersonSchema as _buildPersonSchema,
  buildWebSiteSchema as _buildWebSiteSchema,
  buildBreadcrumbSchema as _buildBreadcrumbSchema,
  buildProjectSchema as _buildProjectSchema,
  buildExperienceSchema as _buildExperienceSchema,
  buildEducationSchema as _buildEducationSchema,
  buildEventSchema as _buildEventSchema,
} from './json-ld.builder';

/** Search results and link previews cut descriptions at around this length. */
const MAX_DESCRIPTION_LENGTH = 160;

@Injectable({ providedIn: 'root' })
export class SeoService {
  private meta = inject(Meta);
  private titleService = inject(Title);
  private document = inject(DOCUMENT);

  private defaultTitle = APP_NAME;
  private defaultDescription =
    'Professional portfolio showcasing projects, skills, and experience.';
  private siteUrl = environment.siteUrl;
  /** 1200x630 preview card for pages without an image of their own */
  private defaultImage = `${environment.siteUrl}${environment.socialImagePath}`;

  /**
   * Update page title and meta tags for SEO / Open Graph / Twitter Cards
   */
  updateMeta(options: SeoMetaOptions): void {
    const title = this.buildTitle(options);
    const description = summarizeText(
      options.description || this.defaultDescription,
      MAX_DESCRIPTION_LENGTH,
    );
    const url = options.url || this.siteUrl;
    const image = options.image || this.defaultImage;
    const robots = options.robots || 'index, follow';

    this.titleService.setTitle(title);

    // Standard meta
    this.meta.updateTag({ name: 'description', content: description });

    if (options.keywords) {
      this.meta.updateTag({ name: 'keywords', content: options.keywords });
    } else {
      this.meta.removeTag('name="keywords"');
    }

    if (options.author) {
      this.meta.updateTag({ name: 'author', content: options.author });
    }

    this.meta.updateTag({ name: 'robots', content: robots });

    // Open Graph
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:type', content: options.type || 'website' });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ property: 'og:site_name', content: this.defaultTitle });
    this.meta.updateTag({
      property: 'og:locale',
      content: options.locale || this.documentLocale(),
    });

    this.meta.updateTag({ property: 'og:image', content: image });
    this.meta.updateTag({ property: 'og:image:alt', content: title });
    if (image === this.defaultImage) {
      this.meta.updateTag({ property: 'og:image:width', content: '1200' });
      this.meta.updateTag({ property: 'og:image:height', content: '630' });
    } else {
      // CMS images come in any size, and a wrong size is worse than none.
      this.meta.removeTag('property="og:image:width"');
      this.meta.removeTag('property="og:image:height"');
    }

    // Twitter Card
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.meta.updateTag({ name: 'twitter:title', content: title });
    this.meta.updateTag({ name: 'twitter:description', content: description });
    this.meta.updateTag({ name: 'twitter:url', content: url });

    this.meta.updateTag({ name: 'twitter:image', content: image });
    this.meta.updateTag({ name: 'twitter:image:alt', content: title });

    // Canonical URL. A page kept out of the index must not point at one that is in it.
    if (robots.includes('noindex')) {
      this.document.querySelector('link[rel="canonical"]')?.remove();
    } else {
      this.setCanonicalUrl(url);
    }
  }

  /** Keep an unknown address, or the page of a deleted item, out of search results. */
  markNotFound(title: string, description?: string): void {
    this.updateMeta({ title, description, robots: 'noindex, follow' });
    this.removeJsonLd();
  }

  private documentLocale(): string {
    return this.document.documentElement.lang === 'en' ? 'en_US' : 'es_ES';
  }

  private buildTitle({ title, isFullTitle }: SeoMetaOptions): string {
    if (!title) return this.defaultTitle;
    return isFullTitle ? title : `${title} | ${this.defaultTitle}`;
  }

  /**
   * Set canonical URL link tag. Runs during SSR/prerender as well as in the
   * browser so the served HTML always carries a canonical link. Query params
   * and hash fragments are stripped to avoid duplicate-content signals.
   */
  private setCanonicalUrl(url: string): void {
    const canonicalUrl = url.split('#')[0].split('?')[0];

    let link: HTMLLinkElement | null = this.document.querySelector('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', canonicalUrl);
  }

  /**
   * Update the HTML lang attribute
   */
  updateLang(lang: string): void {
    this.document.documentElement.lang = lang;
  }

  /**
   * Add JSON-LD structured data to the page
   */
  setJsonLd(schema: JsonLdSchema | JsonLdSchema[]): void {
    this.removeJsonLd();

    const schemas = Array.isArray(schema) ? schema : [schema];
    for (const s of schemas) {
      const script = this.document.createElement('script');
      script.setAttribute('type', 'application/ld+json');
      script.classList.add('seo-jsonld');
      // CMS text must not be able to close the script element in prerendered HTML.
      script.textContent = JSON.stringify(s).replace(/</g, '\\u003c');
      this.document.head.appendChild(script);
    }
  }

  /**
   * Build a Person JSON-LD schema
   */
  buildPersonSchema(options: Parameters<typeof _buildPersonSchema>[1]): JsonLdSchema {
    return _buildPersonSchema(this.siteUrl, options);
  }

  /**
   * Build a ProfilePage JSON-LD schema about the given Person
   */
  buildProfilePageSchema(options: Parameters<typeof _buildProfilePageSchema>[0]): JsonLdSchema {
    return _buildProfilePageSchema(options);
  }

  /**
   * Build a WebSite JSON-LD schema
   */
  buildWebSiteSchema(name: string): JsonLdSchema {
    return _buildWebSiteSchema(this.siteUrl, name);
  }

  /**
   * Build a BreadcrumbList JSON-LD schema
   */
  buildBreadcrumbSchema(items: { name: string; url: string }[]): JsonLdSchema {
    return _buildBreadcrumbSchema(items);
  }

  /**
   * Build a CreativeWork (Project) JSON-LD schema
   */
  buildProjectSchema(options: {
    name: string;
    description?: string;
    url?: string;
    image?: string | null;
    dateCreated?: string | null;
    author?: string;
    keywords?: string[];
  }): JsonLdSchema {
    return _buildProjectSchema(options);
  }

  /**
   * Build an Organization/Experience JSON-LD schema
   */
  buildExperienceSchema(options: {
    personName: string;
    roleName: string;
    companyName: string;
    startDate?: string | null;
    endDate?: string | null;
    description?: string;
  }): JsonLdSchema {
    return _buildExperienceSchema(options);
  }

  /**
   * Build an EducationalOccupationalCredential JSON-LD
   */
  buildEducationSchema(options: {
    name: string;
    institution: string;
    startDate?: string | null;
    endDate?: string | null;
    description?: string;
  }): JsonLdSchema {
    return _buildEducationSchema(options);
  }

  /**
   * Build an Event JSON-LD schema
   */
  buildEventSchema(options: {
    name: string;
    description?: string;
    startDate?: string | null;
    url?: string;
    image?: string | null;
  }): JsonLdSchema {
    return _buildEventSchema(options);
  }

  /**
   * Get the base site URL
   */
  getSiteUrl(): string {
    return this.siteUrl;
  }

  /**
   * Reset to default meta tags
   */
  resetMeta(): void {
    this.updateMeta({});
    this.removeJsonLd();
  }

  /**
   * Remove all JSON-LD scripts
   */
  private removeJsonLd(): void {
    const existing = this.document.querySelectorAll(
      'script[type="application/ld+json"].seo-jsonld',
    );
    existing.forEach((el) => el.remove());
  }
}
