import type { Metadata } from 'next';
import { Alert, Card } from 'antd';
import { redirect } from 'next/navigation';
import { catalogueSignInMode, getCatalogueActor } from '@/lib/catalogue-access/session';
import styles from '../../desk.module.css';
import { CatalogueSignIn } from './sign-in';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '管理后台登录',
  robots: { index: false, follow: false },
};

export default async function CatalogueAccountPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const target = next === 'cms' || next === 'inquiries' || next === 'review' || next === 'dashboard' ? next : 'catalogue';
  if (await getCatalogueActor()) redirect(target === 'dashboard' ? '/admin' : `/admin/${target}`);
  const mode = await catalogueSignInMode();
  if (mode !== 'unavailable') return <CatalogueSignIn key={mode} mode={mode} target={target} />;

  return (
    <Card lang="zh-CN" className={styles.login}>
      <Alert type="error" showIcon title="暂时无法登录管理后台" description={process.env.NODE_ENV === 'development'
        ? '请在服务器上配置本地评审账号，然后刷新本页。'
        : '管理后台尚未启用，请联系管理员。'} />
    </Card>
  );
}
