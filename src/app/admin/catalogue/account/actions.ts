'use server';

import { redirect } from 'next/navigation';
import { beginCatalogueSignIn, endCatalogueSession, verifyCatalogueSignIn } from '@/lib/catalogue-access/session';

const accountPath = '/admin/catalogue/account';
function target(form: FormData) {
  const next = field(form, 'next');
  return next === 'cms' || next === 'inquiries' || next === 'review' || next === 'dashboard' ? next : 'catalogue';
}

function destination(next: string) { return next === 'dashboard' ? '/admin' : `/admin/${next}`; }

type FormState = { error: string };

const errors = {
  unavailable: '暂时无法登录。请稍后重试，或联系管理员。',
  limited: '尝试次数过多，请稍后重试。',
  'no-factor': '管理员需要绑定并验证身份验证器。请联系管理员完成设置。',
  expired: '本次登录请求已过期，请重新输入账号和密码。',
};

function field(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === 'string' ? value : '';
}

export async function signInCatalogueAction(_state: FormState, form: FormData): Promise<FormState> {
  const status = await beginCatalogueSignIn(field(form, 'identifier').trim(), field(form, 'password'));
  if (status === 'signed-in') redirect(destination(target(form)));
  if (status === 'challenge') redirect(`${accountPath}?next=${target(form)}`);
  return { error: status === 'denied' ? '账号或密码不正确。' : errors[status] };
}

export async function verifyCatalogueAction(_state: FormState, form: FormData): Promise<FormState> {
  const status = await verifyCatalogueSignIn(field(form, 'code').trim());
  if (status === 'signed-in') redirect(destination(target(form)));
  return {
    error: status === 'denied' || status === 'challenge'
      ? '验证码无效。请使用应用中最新的验证码，或重新登录。' : errors[status],
  };
}

export async function signOutCatalogueAction(_formData: FormData): Promise<void> {
  await endCatalogueSession();
  redirect(accountPath);
}
