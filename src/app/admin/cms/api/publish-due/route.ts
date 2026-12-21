import { getCmsActor } from '@/lib/cms/auth';
import { publishDue } from '@/lib/cms/publish-due';

export async function POST() {
  return publishDue(await getCmsActor());
}
