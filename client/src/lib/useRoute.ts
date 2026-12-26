import { useCallback, useEffect, useState } from 'react';
import type { Page } from './types';

/** Pages live in the hash, so reload, back and bookmarks work on a static host. */
const SLUGS: Record<Page, string> = {
  home: 'overview', create: 'new', mocks: 'endpoints', logs: 'logs', analytics: 'analytics', settings: 'settings',
};

export interface Route {
  page: Page;
  /** The endpoint being edited, when the page is `create`. */
  editId: string | null;
  /** Set by #/welcome, which shows the landing page to signed-in users too. */
  welcome: boolean;
}

function parse(hash: string): Route {
  const [slug = '', id] = hash.replace(/^#\/?/, '').split('/');
  if (slug === 'edit' && id) return { page: 'create', editId: id, welcome: false };
  const page = (Object.keys(SLUGS) as Page[]).find(p => SLUGS[p] === slug) ?? 'home';
  return { page, editId: null, welcome: slug === 'welcome' };
}

export const hrefFor = (page: Page) => `#/${SLUGS[page]}`;
export const editHref = (id: string) => `#/edit/${id}`;

export function useRoute() {
  const [route, setRoute] = useState(() => parse(window.location.hash));

  useEffect(() => {
    const onChange = () => { setRoute(parse(window.location.hash)); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  const go = useCallback((href: string) => { window.location.hash = href; }, []);
  return { ...route, go };
}
