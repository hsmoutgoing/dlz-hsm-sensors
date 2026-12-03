import type { Metadata } from 'next';
import { notePath, selectionNotes, type SelectionNote } from '@/lib/blog';
import { site } from '@/lib/site';

export const blogTitle = 'Sensor selection notes';
export const blogDescription = 'Worked examples for specifying industrial sensors. Compare measuring principles, check a controller input and prepare the process details for a quote.';

// Locale cookies change the surrounding site, not the language of an edition.
export function blogMetadata(note?: SelectionNote): Metadata {
  const title = note?.title ?? blogTitle;
  const description = note?.summary ?? blogDescription;
  const url = note ? notePath(note) : '/blog';
  const images = [note?.image ?? selectionNotes[0].image];
  return {
    title, description,
    alternates: { canonical: url },
    openGraph: {
      title, description, url, images, siteName: site.name, locale: 'en_US',
      ...(note ? { type: 'article', publishedTime: note.published, section: note.topic } : { type: 'website' }),
    },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}

export function blogPosting(note: SelectionNote) {
  const url = `${site.url}${notePath(note)}`;
  const publisher = { '@type': 'Organization', '@id': `${site.url}/#organization`, name: site.name, url: site.url };
  return {
    '@context': 'https://schema.org', '@type': 'BlogPosting', '@id': `${url}#article`,
    url, mainEntityOfPage: url, headline: note.title, description: note.summary,
    image: `${site.url}${note.image}`, articleSection: note.topic,
    inLanguage: 'en', datePublished: note.published, author: publisher, publisher,
    isPartOf: { '@id': `${site.url}/blog#blog` },
  };
}

export function blogSchema() {
  return {
    '@context': 'https://schema.org', '@type': 'Blog', '@id': `${site.url}/blog#blog`,
    url: `${site.url}/blog`, name: blogTitle, description: blogDescription, inLanguage: 'en',
    blogPost: selectionNotes.map(note => ({ '@id': `${site.url}${notePath(note)}#article`, headline: note.title, url: `${site.url}${notePath(note)}` })),
  };
}
