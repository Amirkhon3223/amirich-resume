import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { SiteConfig } from '../config/site.config';
import type { PageMetaInterface } from '../interfaces/shared/page-meta.interfaces';

@Injectable({ providedIn: 'root' })
export class PageMetaService {
  private readonly document = inject(DOCUMENT);
  private readonly meta = inject(Meta);
  private readonly title = inject(Title);

  public apply({ title, description, path }: PageMetaInterface): void {
    const url = `${SiteConfig.origin}${path}`;

    this.title.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.document.querySelector('link[rel="canonical"]')?.setAttribute('href', url);
  }
}
