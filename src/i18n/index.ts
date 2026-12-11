import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import pt from './pt.json';
import en from './en.json';
import { resolveInitialLanguage, saveLanguageChoice } from '../lib/language.mjs';

// Escolha manual salva > idiomas do navegador (algum pt* → pt, senão en). Ver src/lib/language.mjs.
const initialLng = resolveInitialLanguage(typeof window === 'undefined' ? undefined : window);

function applyHtmlLang(lng: string) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lng.startsWith('en') ? 'en' : 'pt-BR';
}

i18n
  .use(initReactI18next)
  .init({
    resources: {
      pt: { translation: pt },
      en: { translation: en },
    },
    lng: initialLng,
    fallbackLng: 'pt',
    supportedLngs: ['pt', 'en'],
    interpolation: {
      escapeValue: false,
    },
  });

applyHtmlLang(initialLng);

// Só a troca feita pelo visitante (botão de idioma) é salva; a detecção nunca é gravada.
i18n.on('languageChanged', (lng) => {
  applyHtmlLang(lng);
});

export function setManualLanguage(lng: 'pt' | 'en') {
  try {
    saveLanguageChoice(localStorage, lng);
  } catch {
    // armazenamento indisponível
  }
  return i18n.changeLanguage(lng);
}

export default i18n;
