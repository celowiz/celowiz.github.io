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

  it('sitemap lista home, Sobre, Projetos, Estante, Second Brain, Lab, Mercado Hoje, Resultados e os subprojetos do Pages', () => {
    for (const path of ['', 'about/', 'projects/', 'books/', 'second-brain/', 'lab/', 'mercado-hoje/', 'resultados/', 'quant-terminal/', 'monitor-b3/', 'rrg/', 'hmm-regimes/', 'pairs-trading/', 'setores/', 'quant-notebooks/']) {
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

  it('âncoras antigas levam às páginas novas (e só elas)', () => {
    const script = html.match(/<script id="legacy-anchors">([\s\S]*?)<\/script>/)[1];
    const run = (hash, pathname = '/') => {
      let target = null;
      new Function('location', script)({ hash, pathname, replace: (url) => { target = url; } });
      return target;
    };
    for (const [hash, expected] of [
      ['#bookshelf', '/books/'], ['#books', '/books/'], ['#/bookshelf', '/books/'],
      ['#about', '/about/'], ['#projects', '/projects/'], ['#skills', '/about/#skills'], ['#hero', '/'],
      ['#/second-brain', null], ['#/lab', null], ['#/mercado-hoje', null],
      ['#constructor', null], ['#toString', null], ['#qualquer', null], ['', null],
    ]) {
      assert.equal(run(hash), expected, hash);
    }
    assert.equal(run('#about', '/about/'), null);
  });

  it('as regras de /#/second-brain, /#/lab e /#/mercado-hoje seguem no main.tsx', async () => {
    const main = await read('src/main.tsx');
    for (const page of ['second-brain', 'lab', 'mercado-hoje']) assert.ok(main.includes(`window.location.hash.match(/^#\\/?${page}\\/?(.*)$/)`), page);
  });

  it('a home é só o hero: sem seções de conteúdo no App', async () => {
    const app = await read('src/App.tsx');
    assert.match(app, /<Hero \/>/);
    for (const name of ['About', 'Skills', 'Projects', 'Bookshelf', 'Footer']) assert.doesNotMatch(app, new RegExp(`<${name}\\b`));
    assert.match(await read('src/components/Hero.tsx'), /href="\/projects\/"/);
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


describe('páginas /about/ e /projects/ e o stub /skills/', async () => {
  const about = await read('about/index.html');
  const projects = await read('projects/index.html');
  const skills = await read('public/skills/index.html');
  const en = JSON.parse(await read('src/i18n/en.json'));

  for (const [slug, title, image, page] of [
    ['about', 'Sobre mim · Marcelo Wizenberg', 'og-about.png', about],
    ['projects', 'Projetos · Marcelo Wizenberg', 'og-projects.png', projects],
  ]) {
    it(`${slug}: title, canonical, description e og/twitter próprios`, () => {
      assert.match(page, new RegExp(`<title>${title}</title>`));
      assert.match(page, new RegExp(`<link rel="canonical" href="https://celowiz\\.github\\.io/${slug}/" />`));
      assert.match(page, /<meta name="description" content="[^"]{40,}" \/>/);
      assert.match(page, new RegExp(`og:url" content="https://celowiz\\.github\\.io/${slug}/"`));
      assert.match(page, new RegExp(`og:image" content="https://celowiz\\.github\\.io/images/${image}"`));
      assert.match(page, new RegExp(`twitter:image" content="https://celowiz\\.github\\.io/images/${image}"`));
      assert.doesNotMatch(page, /__BOOKS_SUMMARY__|Bloomberg/);
    });
  }

  it('não existe página /skills/: o stub vai para /about/#skills', () => {
    assert.match(skills, /location\.replace\('\/about\/' \+ location\.search \+ '#skills'\)/);
    assert.match(skills, /http-equiv="refresh" content="0; url=\/about\/#skills"/);
    assert.match(skills, /rel="canonical" href="https:\/\/celowiz\.github\.io\/about\/"/);
    assert.doesNotMatch(sitemap, /\/skills\//);
  });

  it('navbar: exatamente Sobre mim, Projetos e Livros (EN About, Projects, Books)', () => {
    assert.deepEqual([pt.navbar.about, pt.navbar.projects, pt.navbar.books], ['Sobre mim', 'Projetos', 'Livros']);
    assert.deepEqual([en.navbar.about, en.navbar.projects, en.navbar.books], ['About', 'Projects', 'Books']);
    assert.equal(pt.about.title, 'Sobre mim');
    assert.equal(en.about.title, 'About');
  });
});
