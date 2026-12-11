// Idioma inicial do site.
//
// Ordem: 1) escolha manual salva (localStorage 'preferredLanguage', gravada só pelo botão de
// idioma); 2) idiomas do navegador (navigator.languages; se vier vazio, navigator.language).
// Se algum idioma do navegador começa com "pt" (pt, pt-BR, pt-PT…), abre em PT; senão, em EN.
// Sem geolocalização por IP.

export const LANGUAGE_STORAGE_KEY = 'preferredLanguage';

export function isLanguage(value) {
  return value === 'pt' || value === 'en';
}

export function browserLanguages(nav) {
  if (!nav) return [];
  const list = Array.isArray(nav.languages) || (nav.languages && typeof nav.languages.length === 'number')
    ? Array.from(nav.languages)
    : [];
  const clean = list.filter((l) => typeof l === 'string' && l.trim());
  if (clean.length) return clean;
  return typeof nav.language === 'string' && nav.language.trim() ? [nav.language] : [];
}

export function detectFromBrowser(nav) {
  return browserLanguages(nav).some((l) => l.trim().toLowerCase().startsWith('pt')) ? 'pt' : 'en';
}

export function readStoredLanguage(storage) {
  try {
    const stored = storage?.getItem(LANGUAGE_STORAGE_KEY);
    return isLanguage(stored) ? stored : null;
  } catch {
    return null;
  }
}

export function saveLanguageChoice(storage, lng) {
  if (!isLanguage(lng)) return;
  try {
    storage?.setItem(LANGUAGE_STORAGE_KEY, lng);
  } catch {
    // armazenamento indisponível: a escolha vale só nesta página
  }
}

export function resolveInitialLanguage(win) {
  if (!win) return 'pt';
  let storage = null;
  try {
    storage = win.localStorage;
  } catch {
    storage = null;
  }
  return readStoredLanguage(storage) ?? detectFromBrowser(win.navigator);
}
