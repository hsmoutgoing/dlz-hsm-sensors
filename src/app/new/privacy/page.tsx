import { generateMetadata as legalMetadata } from '../../privacy/page';
export { default } from '../../privacy/page';

export async function generateMetadata() {
  return { ...await legalMetadata(), alternates: { canonical: '/new/privacy' } };
}
