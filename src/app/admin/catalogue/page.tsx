import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { adminCookie, isAdminConfigured, isValidSession } from '@/lib/inquiries/admin-auth';
import { categories } from '@/lib/categories';
import { products } from '@/lib/products';
import { CatalogueIntake } from './catalogue-intake';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'New product intake', robots: { index: false, follow: false } };

export default async function CataloguePage() {
  if (!isAdminConfigured() || !isValidSession((await cookies()).get(adminCookie.name)?.value)) redirect('/admin/inquiries');
  return <section className="mx-auto max-w-3xl py-6">
    <h1 className="mt-5 text-3xl font-semibold">New product intake</h1>
    <p className="mt-2 mb-7 max-w-prose text-ink-600">Prepare one catalogue record from an approved datasheet. Download the draft before leaving. It stays in this tab and is not published until reviewed in a pull request.</p>
    <CatalogueIntake families={categories.map(({slug, shortName}) => ({value: slug, label: shortName}))} slugs={products.map(p => p.slug)} />
  </section>;
}
