import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import Navbar from './Navbar';
import Footer from './Footer';
import type { SitePage } from '../lib/sections';

type PageShellProps = {
  current: SitePage;
  /** Chave i18n do título da aba (ex.: 'about.metaTitle'). */
  titleKey: string;
  children: ReactNode;
};

/** Moldura das páginas internas do portfólio: navbar, atalho para a home, conteúdo e rodapé. */
export default function PageShell({ current, titleKey, children }: PageShellProps) {
  const { t, i18n } = useTranslation();

  useEffect(() => {
    document.title = t(titleKey);
  }, [t, titleKey, i18n.language]);

  // Links com âncora (/about/#skills): o conteúdo só existe depois que o React monta, então
  // o navegador não rola sozinho. Rola até o elemento no primeiro frame.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id) return;
    const frame = window.requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="bg-ink pb-24 sm:pb-0">
      <a
        href="/"
        className="fixed top-10 left-4 z-50 flex h-10 -translate-y-1/2 items-center gap-1.5 rounded-full px-2 text-sm text-paper/60 transition-colors hover:text-teal sm:left-6"
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        <span>celowiz</span>
        <span className="sr-only">{t('navbar.backHome')}</span>
      </a>
      <Navbar current={current} />
      <main>{children}</main>
      <Footer />
    </div>
  );
}
