'use server';

import { redirect } from 'next/navigation';
import { beginCatalogueSignIn, endCatalogueSession, verifyCatalogueSignIn } from '@/lib/catalogue-access/session';

const accountPath = '/admin/catalogue/account';
const cataloguePath = '/admin/catalogue';

type FormState = { error: string };

const errors = {
  unavailable: '暂时无法登录。请稍后重试，或联系管理员。',
  limited: '尝试次数过多，请稍后重试。',
  'no-factor': '发布账号需要绑定并验证身份验证器。请联系管理员完成设置。',
  expired: '本次登录请求已过期，请重新输入账号和密码。',
};

function field(form: FormData, name: string): string {
  const value = form.get(name);
  return typeof value === 'string' ? value : '';
}

export async function signInCatalogueAction(_state: FormState, form: FormData): Promise<FormState> {
  const status = await beginCatalogueSignIn(field(form, 'identifier').trim(), field(form, 'password'));
  if (status === 'signed-in') redirect(cataloguePath);
  if (status === 'challenge') redirect(accountPath);
  return { error: status === 'denied' ? '账号或密码不正确。' : errors[status] };
}

export async function verifyCatalogueAction(_state: FormState, form: FormData): Promise<FormState> {
  const status = await verifyCatalogueSignIn(field(form, 'code').trim());
  if (status === 'signed-in') redirect(cataloguePath);
  return {
    error: status === 'denied' || status === 'challenge'
      ? '验证码无效。请使用应用中最新的验证码，或重新登录。' : errors[status],
  };
}

export async function signOutCatalogueAction(_formData: FormData): Promise<void> {
  await endCatalogueSession();
  redirect(accountPath);
}
