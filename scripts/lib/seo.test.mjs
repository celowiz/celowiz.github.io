import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

const read = (p) => fs.readFile(new URL(`../../${p}`, import.meta.url), 'utf8');
const html = await read('index.html');
const pt = JSON.parse(await read('src/i18n/pt.json'));
const manifest = JSON.parse(await read('public/manifest.json'));
const sitemap = await read('public/sitemap.xml');
const css = await read('src/index.css');

describe('SEO e PWA do portfólio', () => {
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);

  it('JSON-LD Person com os cargos atuais', () => {
    assert.equal(ld['@type'], 'Person');
    assert.deepEqual(ld.jobTitle, ['Quant Developer', 'Quant Trader', 'Quant Analyst']);
    assert.doesNotMatch(JSON.stringify(ld), /Web Developer/);
  });

  it('empresa e formação do JSON-LD batem com a timeline do site', () => {
    const current = pt.about.experience.find((e) => /presente/.test(e.period));
    assert.equal(ld.worksFor.name, current.company);
    const schools = pt.about.education.map((e) => e.company).sort();
    assert.deepEqual(ld.alumniOf.map((a) => a.name).sort(), schools);
    for (const cred of ld.hasCredential) {
      assert.ok(pt.about.education.some((e) => e.role === cred.name && e.company === cred.recognizedBy.name));
    }
  });

  it('manifest usa as cores atuais do site', () => {
    const ink = css.match(/--color-ink:\s*(#[0-9a-f]{6})/i)[1];
    assert.equal(manifest.theme_color, ink);
    assert.equal(manifest.background_color, ink);
    assert.match(html, new RegExp(`<meta name="theme-color" content="${ink}"`));
  });

  it('sitemap lista home, Estante, Second Brain, Lab, Mercado Hoje, Resultados e os subprojetos do Pages', () => {
    for (const path of ['', 'books/', 'second-brain/', 'lab/', 'mercado-hoje/', 'resultados/', 'quant-terminal/', 'monitor-b3/', 'rrg/', 'hmm-regimes/', 'pairs-trading/', 'setores/', 'quant-notebooks/']) {
      assert.match(sitemap, new RegExp(`<loc>https://celowiz\\.github\\.io/${path}</loc>`));
    }
  });

  it('script das âncoras antigas roda com o hash liberado no CSP', async () => {
    const { createHash } = await import('node:crypto');
    const script = html.match(/<script id="legacy-anchors">([\s\S]*?)<\/script>/)[1];
    const hash = createHash('sha256').update(script).digest('base64');
    const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
    assert.ok(csp.includes(`'sha256-${hash}'`), 'atualize o sha256 do script-src no CSP do index.html');
    assert.ok(html.indexOf('legacy-anchors') < html.indexOf('/src/main.tsx'));
  });

  it('âncoras antigas da estante levam a /books/', () => {
    const script = html.match(/<script id="legacy-anchors">([\s\S]*?)<\/script>/)[1];
    for (const [hash, expected] of [['#bookshelf', '/books/'], ['#books', '/books/'], ['#/bookshelf', '/books/'], ['#about', null], ['', null]]) {
      let target = null;
      const location = { hash, pathname: '/', replace: (url) => { target = url; } };
      new Function('location', script)(location);
      assert.equal(target, expected, hash);
    }
  });
});

describe('/books/ e o redirecionamento /bookshelf/', async () => {
  const books = await read('books/index.html');
  const stub = await read('public/bookshelf/index.html');
  const { booksSummary } = await import('./books.mjs');

  it('tem canonical, título e metas próprios, com o resumo gerado no build', () => {
    assert.match(books, /<link rel="canonical" href="https:\/\/celowiz\.github\.io\/books\/" \/>/);
    assert.match(books, /<title>Minha Estante · Marcelo Wizenberg<\/title>/);
    assert.match(books, /<meta property="og:title" content="Minha Estante · Marcelo Wizenberg" \/>/);
    assert.equal((books.match(/__BOOKS_SUMMARY__/g) ?? []).length, 3);
    assert.equal(booksSummary(56), '56 livros de quant, investimentos, software e economia');
    assert.equal(booksSummary(undefined), 'Livros de quant, investimentos, software e economia');
  });

  it('stub /bookshelf/ redireciona para /books/ (JS, meta refresh e canonical)', () => {
    assert.match(stub, /location\.replace\('\/books\/'/);
    assert.match(stub, /http-equiv="refresh" content="0; url=\/books\/"/);
    assert.match(stub, /rel="canonical" href="https:\/\/celowiz\.github\.io\/books\/"/);
  });
});

