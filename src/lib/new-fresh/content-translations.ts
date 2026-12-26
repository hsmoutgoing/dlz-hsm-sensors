import 'server-only';
import type { Locale, Messages } from '@/lib/i18n/shared';
import { applyLocaleOverlay, extractTranslatableEntries } from '@/lib/cms/locales';
import { translate } from './translate';
import de from './messages/content/de.json';
import es from './messages/content/es.json';
import fr from './messages/content/fr.json';
import ja from './messages/content/ja.json';
import zh from './messages/content/zh.json';

const dictionaries: Record<Locale, Messages> = { en: {}, de, es, fr, ja, zh };

export function localizeContent<T>(payload: T, locale: Locale) {
  if (locale === 'en') return payload;
  const dictionary = dictionaries[locale];
  const fields: Messages = {};
  for (const { path, sourceText } of extractTranslatableEntries(payload, Infinity)) {
    if (/^(country|city|products|channelTypes|expertise|productLine|regions.*languages|brandName)($|[.[])/.test(path)) continue;
    const key = sourceText.replace('Unit 502, No. 586 Hengtian Road', 'No. 582 Hengtian Road');
    const text = Object.hasOwn(dictionary, key) ? dictionary[key] : translate(locale, key);
    if (text !== sourceText) fields[path] = text;
  }
  return applyLocaleOverlay(payload, fields);
}
