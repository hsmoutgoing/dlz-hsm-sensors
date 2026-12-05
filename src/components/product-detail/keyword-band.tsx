'use client';

import { useState, useSyncExternalStore } from 'react';
import { useTranslations } from '@/lib/i18n/client';
import s from './flagship.module.css';

const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export function KeywordBand({ terms }: { terms: readonly string[] }) {
  const [paused, setPaused] = useState(false);
  const interactive = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  const t = useTranslations();

  return <section className={s.keywords} aria-label={t('HWS10 at a glance')} data-keywords-interactive={interactive}>
    <div className={s.wrap}>
      <div className={s.keywordHeader}>
        <h2>{t('HWS10 at a glance')}</h2>
        <button type="button" onClick={() => setPaused(value => !value)}>
          {t(paused ? 'Resume scrolling' : 'Pause scrolling')}
        </button>
      </div>
      <div className={s.keywordWindow}>
        <div className={s.keywordTrack} data-paused={paused}>
          <ul>{terms.map(term => <li key={term}>{term}</li>)}</ul>
          <ul aria-hidden="true">{terms.map(term => <li key={term}>{term}</li>)}</ul>
        </div>
      </div>
    </div>
  </section>;
}
