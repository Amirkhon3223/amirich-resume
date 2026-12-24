import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { SiteConfig } from '../config/site.config';
import type { PageMetaInterface, StructuredNodeType } from '../interfaces/shared/page-meta.interfaces';

const STRUCTURED_DATA = 'script[type="application/ld+json"]';

@Injectable({ providedIn: 'root' })
export class PageMetaService {
  private readonly document = inject(DOCUMENT);
  private readonly meta = inject(Meta);
  private readonly title = inject(Title);

  public apply({ title, description, path, image, graph }: PageMetaInterface): void {
    const url = `${SiteConfig.origin}${path}`;

    this.title.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ property: 'og:image', content: `${SiteConfig.origin}${image.path}` });
    this.meta.updateTag({ property: 'og:image:alt', content: image.alt });
    this.document.querySelector('link[rel="canonical"]')?.setAttribute('href', url);
    this.describe(graph);
  }

  private describe(graph: readonly StructuredNodeType[]): void {
    const { document } = this;
    const script = document.querySelector(STRUCTURED_DATA) ?? document.head.appendChild(document.createElement('script'));
    script.setAttribute('type', 'application/ld+json');
    script.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
  }
}
