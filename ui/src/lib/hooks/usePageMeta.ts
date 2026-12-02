import { useEffect } from 'react';
import { canonicalUrl, pageMetaFor } from '@/lib/pageMeta';

/** The home page's tags, read once from index.html so they live in one place. */
let homeMeta: { title: string; description: string } | null = null;

function tag(selector: string, create: () => HTMLElement): HTMLElement {
  return document.head.querySelector<HTMLElement>(selector) ?? document.head.appendChild(create());
}

/** Keep <title>, the meta description and the canonical link in step with the route. */
export function usePageMeta(pathname: string): void {
  useEffect(() => {
    const description = tag('meta[name="description"]', () => {
      const m = document.createElement('meta');
      m.setAttribute('name', 'description');
      return m;
    });
    const canonical = tag('link[rel="canonical"]', () => {
      const l = document.createElement('link');
      l.setAttribute('rel', 'canonical');
      return l;
    });
    homeMeta ??= { title: document.title, description: description.getAttribute('content') ?? '' };

    const meta = pageMetaFor(pathname);
    document.title = meta?.title ?? homeMeta.title;
    description.setAttribute('content', meta?.description ?? homeMeta.description);
    canonical.setAttribute('href', canonicalUrl(meta?.path ?? '/'));
  }, [pathname]);
}
