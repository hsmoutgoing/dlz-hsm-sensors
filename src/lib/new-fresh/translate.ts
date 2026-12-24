import type { Locale, Messages } from '@/lib/i18n/shared';
import de from './messages/interface/de.json';
import es from './messages/interface/es.json';
import fr from './messages/interface/fr.json';
import ja from './messages/interface/ja.json';
import zh from './messages/interface/zh.json';

const messages: Record<Locale, Messages> = { en: {}, de, es, fr, ja, zh };

export function translate(locale: Locale, text: string, ...values: (string | number)[]) {
  const key = text.trim();
  const dictionary = messages[locale];
  const translated = Object.hasOwn(dictionary, key) ? text.replace(key, () => dictionary[key]) : text;
  return translated.replace(/\{(\d+)\}/g, (match, index) => String(values[Number(index)] ?? match));
}

export function translateLabels<T>(data: T, locale: Locale): T {
  if (locale === 'en') return data;
  if (typeof data === 'string') return translate(locale, data) as T;
  if (Array.isArray(data)) return data.map(item => translateLabels(item, locale)) as T;
  if (!data || typeof data !== 'object') return data;
  return Object.fromEntries(Object.entries(data).map(([key, value]) => [key, translateLabels(value, locale)])) as T;
}
