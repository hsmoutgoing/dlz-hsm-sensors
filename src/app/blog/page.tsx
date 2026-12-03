import Image from 'next/image';
import Link from 'next/link';
import { JsonLd } from '@/components/json-ld';
import { notePath, selectionNotes } from '@/lib/blog';
import { blogMetadata, blogSchema, blogTitle } from '@/lib/blog-seo';
import { getI18n } from '@/lib/i18n/server';
import { breadcrumbSchema } from '@/lib/structured-data';
import styles from './notes.module.css';

export const metadata = blogMetadata();

export default async function BlogIndex() {
  const { t, locale } = await getI18n();
  const [lead, ...others] = selectionNotes;
  return (
    <div className={styles.sheet} lang="en">
      <JsonLd data={blogSchema()} />
      <JsonLd data={breadcrumbSchema([{ label: 'Home', href: '/' }, { label: blogTitle }])} />
      <nav className={styles.trail} aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-current="page">Selection notes</span></nav>
      <header className={styles.intro}>
        <h1>{blogTitle}</h1>
        <p>Work through the measurement before choosing the instrument. Each note takes one installation question from the process sketch to the request for quotation.</p>
        <span className={styles.language} lang={locale}>{t('Published in English')}</span>
      </header>
      <ul className={styles.index} aria-label="Selection notes">
        <li className={styles.lead}>
          <div>
            <p className={styles.topic}>{lead.topic}</p>
            <h2><Link href={notePath(lead)}>{lead.title}</Link></h2>
            <p>{lead.summary}</p>
          </div>
          <div className={styles.photo}><Image src={lead.image} alt="" fill sizes="(min-width: 920px) 560px, 94vw" /></div>
        </li>
        {others.map(note => (
          <li key={note.slug} className={styles.row}>
            <p className={styles.topic}>{note.topic}</p>
            <div><h2><Link href={notePath(note)}>{note.title}</Link></h2><p>{note.summary}</p></div>
          </li>
        ))}
      </ul>
      <p className={styles.endnote}>For a side-by-side reference, use the <Link href="/resources">sensor selection guide</Link>.</p>
    </div>
  );
}
