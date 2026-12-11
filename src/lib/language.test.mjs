import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { browserLanguages, detectFromBrowser, resolveInitialLanguage, saveLanguageChoice } from './language.mjs';

const storage = (initial = {}) => {
  const data = { ...initial };
  return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = v; }, data };
};

describe('idioma inicial', () => {
  it('pt se algum idioma do navegador começa com pt; senão en', () => {
    assert.equal(detectFromBrowser({ languages: ['en-US'] }), 'en');
    assert.equal(detectFromBrowser({ languages: ['pt-BR'] }), 'pt');
    assert.equal(detectFromBrowser({ languages: ['pt-PT'] }), 'pt');
    assert.equal(detectFromBrowser({ languages: ['pt'] }), 'pt');
    assert.equal(detectFromBrowser({ languages: ['fr-FR'] }), 'en');
    assert.equal(detectFromBrowser({ languages: ['en-US', 'pt-BR'] }), 'pt');
    assert.equal(detectFromBrowser({ languages: ['PT-br'] }), 'pt');
  });

  it('usa navigator.language quando languages vem vazio ou não existe', () => {
    assert.equal(detectFromBrowser({ languages: [], language: 'pt-BR' }), 'pt');
    assert.equal(detectFromBrowser({ language: 'de-DE' }), 'en');
    assert.deepEqual(browserLanguages({}), []);
    assert.equal(detectFromBrowser(undefined), 'en');
  });

  it('a escolha salva vence o navegador', () => {
    assert.equal(resolveInitialLanguage({ localStorage: storage({ preferredLanguage: 'en' }), navigator: { languages: ['pt-BR'] } }), 'en');
    assert.equal(resolveInitialLanguage({ localStorage: storage({ preferredLanguage: 'pt' }), navigator: { languages: ['fr-FR'] } }), 'pt');
    assert.equal(resolveInitialLanguage({ localStorage: storage({ preferredLanguage: 'xx' }), navigator: { languages: ['fr-FR'] } }), 'en');
    assert.equal(resolveInitialLanguage({ localStorage: storage(), navigator: { languages: ['pt-PT'] } }), 'pt');
  });

  it('saveLanguageChoice grava só pt/en', () => {
    const s = storage();
    saveLanguageChoice(s, 'en');
    saveLanguageChoice(s, 'fr');
    assert.equal(s.data.preferredLanguage, 'en');
  });

  it('só a escolha manual é salva; a detecção não grava no localStorage', async () => {
    const src = await fs.readFile(new URL('../i18n/index.ts', import.meta.url), 'utf8');
    assert.doesNotMatch(src, /setItem/);
    assert.equal((src.match(/saveLanguageChoice\(/g) ?? []).length, 1, 'só em setManualLanguage');
    assert.match(src, /export function setManualLanguage[\s\S]*saveLanguageChoice\(localStorage, lng\)/);
  });
});
