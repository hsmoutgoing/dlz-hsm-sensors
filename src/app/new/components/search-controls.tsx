"use client";

import Link from 'next/link';
import { useEffect, useId, useState, type ReactNode } from 'react';
import type { CmsSiteLocale } from '@/lib/cms/types';
import type { SearchHit } from '@/lib/new-fresh/search-ranking';
import { translate } from '@/lib/new-fresh/translate';
import { ChevronDownIcon, CloseIcon } from './icons';
import styles from './search-controls.module.css';

const key = ['hsm', 'search', 'history', 'v1'].join('.');
const changed = 'hsm-search-history';
let fallback: string[] | undefined;

function readHistory(): string[] {
  if (fallback) return fallback;
  try {
    const terms: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    return Array.isArray(terms) ? terms.filter(term => typeof term === 'string' && term.trim() && term.length <= 100).slice(0, 10) : [];
  } catch {
    return [];
  }
}

function writeHistory(terms: string[]) {
  try {
    if (terms.length) localStorage.setItem(key, JSON.stringify(terms));
    else localStorage.removeItem(key);
    fallback = undefined;
  } catch {
    fallback = terms;
  }
  window.dispatchEvent(new Event(changed));
}

export function rememberSearch(value: string) {
  const term = value.trim().slice(0, 100);
  if (!term) return;
  const remaining = readHistory().filter(item => item.toLowerCase() !== term.toLowerCase());
  writeHistory([term, ...remaining.slice(0, 9)]);
}

export function SearchForm({ children, className }: { children: ReactNode; className: string }) {
  return <form className={className} action="/new/search" onSubmit={event => {
    rememberSearch(String(new FormData(event.currentTarget).get('q') ?? ''));
  }}>{children}</form>;
}

export function SearchHistory({ locale, select }: { locale: CmsSiteLocale; select?: (term: string) => void }) {
  const [terms, setTerms] = useState<string[]>([]);
  useEffect(() => {
    const refresh = () => setTerms(readHistory());
    refresh();
    window.addEventListener(changed, refresh);
    window.addEventListener('storage', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      window.removeEventListener(changed, refresh);
      window.removeEventListener('storage', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }, []);
  return <section className={styles.history}>
    <div className={styles.heading}>
      <h2>{translate(locale, 'Search history')}</h2>
      {terms.length > 0 && <button type="button" onClick={() => writeHistory([])}>{translate(locale, 'Clear history')}</button>}
    </div>
    {terms.length === 0 ? <p>{translate(locale, 'No recent searches')}</p> : <ul>
      {terms.map(term => <li key={term}>
        {select ? <button type="button" onClick={() => select(term)}>{term}</button> :
          <Link href={'/new/search?' + new URLSearchParams({ q: term, lang: locale })} onClick={() => rememberSearch(term)}>{term}</Link>}
        <button type="button" aria-label={translate(locale, 'Remove {0} from history', term)}
          onClick={() => writeHistory(readHistory().filter(item => item !== term))}><CloseIcon size={14} /></button>
      </li>)}
    </ul>}
  </section>;
}

export function SearchResult({ hit, locale, onVisit, label }: {
  hit: SearchHit; locale: CmsSiteLocale; onVisit?: () => void; label?: string;
}) {
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const collapsible = hit.kind === 'model' || hit.kind === 'series';
  const shown = !collapsible || expanded || hovered || focused;
  const href = hit.href.startsWith('/new/') ? hit.href + '?lang=' + locale : hit.href;
  return <div className={styles.result} onPointerEnter={event => setHovered(event.pointerType === 'mouse')}
    onPointerLeave={() => setHovered(false)}>
    <div className={styles.title}>
      <Link href={href} onClick={onVisit} onFocus={event => setFocused(event.currentTarget.matches(':focus-visible'))} onBlur={() => setFocused(false)}>
        {label && <span>{label}</span>}{hit.title}
      </Link>
      {collapsible && hit.description && <button type="button" aria-label={translate(locale, 'Description of {0}', hit.title)}
        aria-expanded={shown} aria-controls={id} onClick={() => {
          setExpanded(!shown);
          setHovered(false);
        }}><ChevronDownIcon size={16} /></button>}
    </div>
    {hit.description && <div id={id} className={styles.description} aria-hidden={!shown}><p>{hit.description}</p></div>}
  </div>;
}
