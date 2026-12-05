import { cache, use } from 'react';
import { cookies } from 'next/headers';
import zh from './messages/zh.json';
import es from './messages/es.json';
import de from './messages/de.json';
import fr from './messages/fr.json';
import ja from './messages/ja.json';
const dictionaries = { zh, es, de, fr, ja };
import { asLocale, createTranslator, type Locale, type Messages } from './shared';

export const i18nForLocale = cache((locale: Locale) => {
  const messages: Messages = locale === 'en' ? {} : dictionaries[locale];
  return { locale, messages, t: createTranslator(messages) };
});
const requestI18n = cache(async () => i18nForLocale(asLocale((await cookies()).get('hsm-locale')?.value)));
export function getI18n(locale?: Locale) { return locale ? Promise.resolve(i18nForLocale(locale)) : requestI18n(); }

/** React use supports synchronous Server Components without making client-facing components async. */
export function useTranslations(locale?: Locale) { return locale ? i18nForLocale(locale).t : use(requestI18n()).t; }
