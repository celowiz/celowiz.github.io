export const LANGUAGE_STORAGE_KEY: string;
export function isLanguage(value: unknown): value is 'pt' | 'en';
export function browserLanguages(nav: Pick<Navigator, 'languages' | 'language'> | undefined): string[];
export function detectFromBrowser(nav: Pick<Navigator, 'languages' | 'language'> | undefined): 'pt' | 'en';
export function readStoredLanguage(storage: Pick<Storage, 'getItem'> | null | undefined): 'pt' | 'en' | null;
export function saveLanguageChoice(storage: Pick<Storage, 'setItem'> | null | undefined, lng: string): void;
export function resolveInitialLanguage(win: Pick<Window, 'localStorage' | 'navigator'> | undefined): 'pt' | 'en';
