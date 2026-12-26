import { generateMetadata as legalMetadata } from '../../terms/page';
export { default } from '../../terms/page';

export async function generateMetadata() {
  return { ...await legalMetadata(), alternates: { canonical: '/new/terms' } };
}
