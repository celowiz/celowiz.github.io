/** Páginas do portfólio que aparecem na navbar (a home é só o hero e não tem item). */
export const SITE_PAGES = ['about', 'projects', 'books'] as const;

export type SitePage = (typeof SITE_PAGES)[number];
