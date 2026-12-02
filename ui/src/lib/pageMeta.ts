import { APP_NAME } from '@/lib/constants';
import { TOOLS } from '@/features/tools/registry';
import { MIGRATIONS } from '@/features/migrate/registry';

/** The live site. Canonical links always point here, whatever host serves the page. */
export const SITE_ORIGIN = 'https://tooldock.nishantxrana.com';

export interface PageMeta {
  /** Path the page is canonical at, e.g. "/tools/variable-search". */
  path: string;
  title: string;
  description: string;
}

const suffix = (name: string) => `${name} · ${APP_NAME}`;

/** Every page with its own meta. The home page ("/") keeps the tags in index.html. */
export const PAGES: readonly PageMeta[] = [
  {
    path: '/connect',
    title: suffix('Connect to Azure DevOps'),
    description:
      'Connect ToolDock to your Azure DevOps organization with a personal access token. The token stays in your browser’s memory and is sent only to Azure DevOps.',
  },
  ...TOOLS.map((t) => ({ path: t.path, title: suffix(t.title), description: t.description })),
  {
    path: '/migrate',
    title: suffix('Migrate'),
    description:
      'Move variable groups, repos, pipelines and Boards work items between Azure DevOps projects or organizations, or bring Jira issues into Azure Boards. Runs in your browser.',
  },
  ...MIGRATIONS.map((m) => ({ path: m.path, title: suffix(m.heading), description: m.description })),
];

const byPath = new Map(PAGES.map((p) => [p.path, p]));

/** Meta for a route, or null for the home page and unknown paths. */
export function pageMetaFor(pathname: string): PageMeta | null {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return byPath.get(path) ?? null;
}

export const canonicalUrl = (path: string) => `${SITE_ORIGIN}${path === '/' ? '/' : path}`;
