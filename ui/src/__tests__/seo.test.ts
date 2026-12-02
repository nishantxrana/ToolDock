// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';
import { canonicalUrl, PAGES, pageMetaFor, SITE_ORIGIN } from '@/lib/pageMeta';
import { usePageMeta } from '@/lib/hooks/usePageMeta';
import { TOOLS } from '@/features/tools/registry';
import { MIGRATIONS } from '@/features/migrate/registry';

const root = resolve(__dirname, '../..');
const read = (f: string) => readFileSync(resolve(root, f), 'utf8');

describe('site name structured data', () => {
  it('declares the WebSite name ToolDock, matching the title and og:site_name', () => {
    const html = read('index.html');
    const json = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)![1]!;
    const data = JSON.parse(json) as Record<string, unknown>;
    expect(data).toEqual({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'ToolDock',
      alternateName: ['ToolDock for Azure DevOps'],
      url: `${SITE_ORIGIN}/`,
    });
    expect(html).toContain('<meta property="og:site_name" content="ToolDock" />');
    expect(/<title>ToolDock[:\s]/.test(html)).toBe(true);
  });
});

describe('sitemap and robots', () => {
  const sitemap = read('public/sitemap.xml');
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

  it('lists the home page and every routed page, and nothing else', () => {
    const expected = ['/', ...PAGES.map((p) => p.path)].map(canonicalUrl);
    expect([...locs].sort()).toEqual([...expected].sort());
    for (const t of TOOLS) expect(locs).toContain(canonicalUrl(t.path));
    for (const m of MIGRATIONS) expect(locs).toContain(canonicalUrl(m.path));
  });

  it('points robots at the sitemap and keeps crawlers off the proxy', () => {
    const robots = read('public/robots.txt');
    expect(robots).toContain(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`);
    for (const p of ['/ado/', '/vsrm/', '/jira/']) expect(robots).toContain(`Disallow: ${p}`);
  });
});

describe('per-page meta', () => {
  it('gives every page a unique ToolDock title and a description', () => {
    const titles = PAGES.map((p) => p.title);
    expect(new Set(titles).size).toBe(titles.length);
    for (const p of PAGES) {
      expect(p.title.endsWith(' · ToolDock')).toBe(true);
      expect(p.description.length).toBeGreaterThan(20);
    }
  });

  it('matches trailing slashes and leaves home and unknown paths alone', () => {
    expect(pageMetaFor('/connect/')?.path).toBe('/connect');
    expect(pageMetaFor('/')).toBeNull();
    expect(pageMetaFor('/nope')).toBeNull();
  });

  it('updates the title, description and canonical, and restores home', () => {
    document.head.innerHTML =
      '<title>ToolDock: home</title><meta name="description" content="Home text" /><link rel="canonical" href="https://tooldock.nishantxrana.com/" />';
    document.title = 'ToolDock: home';
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const Probe = ({ path }: { path: string }) => {
      usePageMeta(path);
      return null;
    };
    const root = createRoot(document.createElement('div'));
    const rerender = ({ path }: { path: string }) =>
      act(() => root.render(createElement(Probe, { path })));
    rerender({ path: '/' });
    const desc = () => document.head.querySelector('meta[name="description"]')!.getAttribute('content');
    const canon = () => document.head.querySelector('link[rel="canonical"]')!.getAttribute('href');

    rerender({ path: '/connect' });
    expect(document.title).toBe('Connect to Azure DevOps · ToolDock');
    expect(desc()).toContain('personal access token');
    expect(canon()).toBe(`${SITE_ORIGIN}/connect`);

    rerender({ path: '/' });
    expect(document.title).toBe('ToolDock: home');
    expect(desc()).toBe('Home text');
    expect(canon()).toBe(`${SITE_ORIGIN}/`);
    act(() => root.unmount());
  });
});
