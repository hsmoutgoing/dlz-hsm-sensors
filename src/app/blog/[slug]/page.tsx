import Link from 'next/link';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/json-ld';
import { getSelectionNote, selectionNotes } from '@/lib/blog';
import { blogMetadata, blogPosting } from '@/lib/blog-seo';
import { getI18n } from '@/lib/i18n/server';
import { getProduct } from '@/lib/products';
import { site } from '@/lib/site';
import { breadcrumbSchema } from '@/lib/structured-data';
import styles from '../notes.module.css';

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return selectionNotes.map(({ slug }) => ({ slug }));
}

async function resolveNote(params: Props['params']) {
  return getSelectionNote((await params).slug) ?? notFound();
}
export async function generateMetadata({ params }: Props) {
  return blogMetadata(await resolveNote(params));
}

export default async function NotePage({ params }: Props) {
  const [note, { t, locale }] = await Promise.all([resolveNote(params), getI18n()]);
  const models = note.models.map(slug => {
    const product = getProduct(slug);
    if (!product) throw new Error(`Unknown model ${slug} in selection note ${note.slug}`);
    return product;
  });
  const date = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(note.published));
  return (
    <div className={styles.sheet} lang="en">
      <JsonLd data={blogPosting(note)} />
      <JsonLd data={breadcrumbSchema([{ label: 'Home', href: '/' }, { label: 'Selection notes', href: '/blog' }, { label: note.title }])} />
      <nav className={styles.trail} aria-label="Breadcrumb"><Link href="/">Home</Link><Link href="/blog">Selection notes</Link><span aria-current="page">{note.title}</span></nav>
      <article lang="en">
        <header className={styles.intro}>
          <h1>{note.title}</h1>
          <p>{note.summary}</p>
          <div className={styles.byline}>
            <span>By {site.name}</span><time dateTime={note.published}>{date}</time><span lang={locale}>{t('Published in English')}</span>
          </div>
        </header>
        <div className={styles.columns}>
          <div className={styles.prose}>
            {note.sections.map((section, i) => (
              <section key={section.heading}>
                <h2>{section.heading}</h2>
                {section.paragraphs.map(p => <p key={p}>{p}</p>)}
                {i === 0 && <aside className={styles.example}><h3>{note.example.heading}</h3><p>{note.example.text}</p></aside>}
              </section>
            ))}
            <section className={styles.checklist}>
              <h2>What to include in the RFQ</h2>
              <ul>{note.checklist.map(item => <li key={item}>{item}</li>)}</ul>
              <Link href="/contact?intent=quote#enquiry">Request a quote</Link>
            </section>
          </div>
          <aside className={styles.references} aria-label="Catalogue references">
            <h2>Models in this note</h2>
            <ul>{models.map(p => (
              <li key={p.slug}>
                <Link href={`/products/${p.category}/${p.slug}`}><strong>{p.model}</strong> {p.name}</Link>
                <Link className={styles.rfq} href={`/contact?intent=quote&model=${encodeURIComponent(p.model)}#enquiry`}>Request a {p.model} quote</Link>
              </li>
            ))}</ul>
            <h2>Selection guide</h2><Link href={`/resources#${note.guide.anchor}`}>{note.guide.label}</Link>
          </aside>
        </div>
      </article>
      <p className={styles.endnote}><Link href="/blog">All selection notes</Link></p>
    </div>
  );
}
