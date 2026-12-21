'use client';

import { Alert, Button, Input } from 'antd';
import { useActionState } from 'react';
import styles from '../../desk.module.css';
import { signInCatalogueAction, signOutCatalogueAction, verifyCatalogueAction } from './actions';

export function CatalogueSignIn({ mode, target }: { target: string; mode: 'local' | 'managed' | 'challenge' }) {
  const local = mode === 'local';
  const challenge = mode === 'challenge';
  const [state, action, pending] = useActionState(challenge ? verifyCatalogueAction : signInCatalogueAction, { error: '' });

  return (
    <section lang="zh-CN" className={styles.login} aria-labelledby="catalogue-sign-in">
      <h1 id="catalogue-sign-in">{challenge ? '验证管理员身份' : '管理后台登录'}</h1>
      <p id="catalogue-sign-in-help">{challenge
        ? '请输入身份验证器应用中显示的六位验证码。'
        : local ? '请使用本地评审账号登录。'
          : '请使用已开通管理权限的邮箱和密码登录。'}</p>
      <form action={action} className={styles.form} aria-describedby="catalogue-sign-in-help">
        <input type="hidden" name="next" value={target} />
        {challenge ? (
          <>
            <label htmlFor="catalogue-code">验证码</label>
            <Input id="catalogue-code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} pattern="[0-9]{6}" required />
          </>
        ) : (
          <>
            <label htmlFor="catalogue-identifier">{local ? '用户名' : '邮箱地址'}</label>
            <Input id="catalogue-identifier" name="identifier" type={local ? 'text' : 'email'} autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={254} required />
            <label htmlFor="catalogue-password">密码</label>
            <Input.Password id="catalogue-password" name="password" autoComplete="current-password" maxLength={1024} required />
          </>
        )}
        {state.error && <Alert type="error" showIcon title={state.error} />}
        <Button type="primary" htmlType="submit" loading={pending}>{challenge ? '验证并登录' : '登录'}</Button>
      </form>
      {challenge && (
        <form action={signOutCatalogueAction} className={styles.form}>
          <Button htmlType="submit" disabled={pending}>重新登录</Button>
        </form>
      )}
    </section>
  );
}
