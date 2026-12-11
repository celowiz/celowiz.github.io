import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Bookshelf from '../sections/Bookshelf';
import { languageOf, themesPresent } from '../lib/bookTaxonomy';
import type { Book } from '../types/Book';

function Stat({ value, label }: { value: number | undefined; label: string }) {
  return (
    <div className="border-white/[0.06] pt-5 pr-10 max-sm:border-b max-sm:pr-0 max-sm:pb-4 sm:mr-10 sm:border-r sm:last:mr-0 sm:last:border-r-0">
      <div className="font-serif text-[2.4rem] leading-none text-paper max-sm:text-[2rem]">{value ?? '—'}</div>
      <div className="mt-2 text-[0.78rem] tracking-[0.12em] text-paper/50 uppercase">{label}</div>
    </div>
  );
}

export default function BooksPage() {
  const { t, i18n } = useTranslation();
  const [books, setBooks] = useState<Book[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    document.title = t('books.metaTitle');
  }, [t, i18n.language]);

  useEffect(() => {
    let alive = true;
    fetch('/books.json')
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<Book[]>;
      })
      .then((data) => alive && setBooks(Array.isArray(data) ? data : []))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, []);

  const stats = useMemo(() => {
    if (!books) return null;
    return {
      total: books.length,
      themes: themesPresent(books).length,
      pt: books.filter((b) => languageOf(b) === 'PT').length,
      en: books.filter((b) => languageOf(b) === 'EN').length,
    };
  }, [books]);

  return (
    <div className="bg-ink pb-24 sm:pb-0">
      <Navbar currentPage="bookshelf" />
      <main>
        <header className="border-b border-white/10 bg-ink pt-26 pb-14 sm:pt-38">
          <div className="hero-copy mx-auto max-w-7xl px-5 sm:px-8">
            <p className="font-mono text-sm tracking-wide text-teal sm:text-[0.9rem]">
              <span className="select-none text-paper/35">$ </span>
              {t('books.prompt')}
            </p>
            <h1 className="mt-5 font-serif text-5xl leading-[1.02] tracking-tight text-paper sm:text-[5.25rem]">
              {t('books.title')}
            </h1>
            <p className="mt-7 max-w-[44rem] text-[1.05rem] leading-relaxed text-paper/70 sm:text-xl">
              {t('books.description')}
            </p>
            <div className="mt-12 grid grid-cols-2 border-t border-white/10 sm:flex sm:flex-wrap">
              <Stat value={stats?.total} label={t('books.statBooks')} />
              <Stat value={stats?.themes} label={t('books.statThemes')} />
              <Stat value={stats?.pt} label={t('books.statPt')} />
              <Stat value={stats?.en} label={t('books.statEn')} />
            </div>
          </div>
        </header>
        {books ? (
          <>
            <Bookshelf books={books} showHeading={false} />
            <div className="mx-auto max-w-7xl px-5 pb-16 text-[0.78rem] leading-relaxed text-paper/45 sm:px-8">
              <p id="affiliate-disclosure">{t('books.disclosure')}</p>
              <p className="mt-1">{t('books.note')}</p>
            </div>
          </>
        ) : (
          <div className="mx-auto max-w-7xl px-5 py-24 text-paper/55 sm:px-8" role="status">
            {error ? t('books.error') : t('bookshelf.loading')}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
