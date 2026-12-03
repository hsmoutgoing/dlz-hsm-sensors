import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { catalogueSignInMode, getCatalogueActor } from '@/lib/catalogue-access/session';
import styles from '../../desk.module.css';
import { CatalogueSignIn } from './sign-in';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: '产品目录登录',
  robots: { index: false, follow: false },
};

export default async function CatalogueAccountPage() {
  if (await getCatalogueActor()) redirect('/admin/catalogue');
  const mode = await catalogueSignInMode();
  if (mode !== 'unavailable') return <CatalogueSignIn key={mode} mode={mode} />;

  return (
    <section lang="zh-CN" className={styles.login}>
      <h1>暂时无法登录产品目录</h1>
      <p>{process.env.NODE_ENV === 'development'
        ? '请在服务器上配置本地评审账号，然后刷新本页。'
        : '产品目录管理尚未启用，请联系管理员。'}</p>
    </section>
  );
}
