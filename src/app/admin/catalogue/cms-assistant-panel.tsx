'use client';

import { Alert, Button, Input, Select, Space } from 'antd';
import { useEffect, useRef, useState } from 'react';
import type { CmsAssistantTarget } from '@/components/admin-workspace';
import type { CopyProposal } from '@/lib/cms/assistant-copy';
import type { CmsFieldDiff } from '@/lib/cms/diff';
import styles from './assistant-drawer.module.css';

type Item = { key: string; head: string; title: string };
type Result = { title: string; reply: string; diff: CmsFieldDiff[]; proposal?: CopyProposal };
const endpoint = '/admin/cms/api/assistant-copy';

export function CmsAssistantPanel({ visible, targets, version, address, busy, setBusy }: {
  visible: boolean; targets: CmsAssistantTarget[]; version?: string; address?: string; busy: boolean; setBusy: (busy: boolean) => void;
}) {
  const [directory, setDirectory] = useState<Item[]>([]);
  const [selected, setSelected] = useState<string[]>();
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<Result[]>([]);
  const [receipt, setReceipt] = useState<{ key: string; head: string }[]>([]);
  const latest = useRef(targets);
  latest.current = targets;

  async function refresh(signal?: AbortSignal) {
    try {
      const response = await fetch(endpoint, { signal, cache: 'no-store' });
      if (!response.ok) throw new Error();
      setDirectory((await response.json()).targets);
    } catch { if (!signal?.aborted) setError('暂时无法读取文档目录，请重新打开助手。'); }
  }

  useEffect(() => {
    if (!visible) return;
    const controller = new AbortController();
    void refresh(controller.signal);
    return () => controller.abort();
  }, [visible]);

  const byKey = new Map(directory.map(item => [item.key, targets.find(target => target.key === item.key) ?? item]));
  const chosen = selected ?? targets.filter(item => !item.blocked && byKey.has(item.key)).slice(0, 1).map(item => item.key);
  const blocked = (keys: readonly { key: string }[]) => keys.some(item => latest.current.some(target => target.key === item.key && target.blocked));
  const proposals = preview.flatMap(result => result.proposal ?? []);

  async function run(action: 'propose' | 'apply' | 'undo') {
    const current = chosen.flatMap(key => {
      const item = byKey.get(key);
      return item ? [{ key, head: item.head }] : [];
    });
    const affected = action === 'propose' ? current : action === 'apply' ? proposals : receipt;
    if (!affected.length || busy || blocked(affected)) return;
    if (action !== 'propose' && !window.confirm(action === 'apply' ? '将所列改动写入草稿（不发布），确定吗？' : '恢复助手应用前的草稿，确定吗？')) return;
    setBusy(true);
    setError('');
    setStatus('');
    if (action === 'propose') setPreview([]);
    try {
      const body = action === 'propose' ? { action, targets: current, version, text }
        : action === 'apply' ? { action, proposals } : { action, targets: receipt };
      const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? '未完成操作。');
      if (action === 'propose') {
        setPreview(result.results);
      } else {
        setPreview([]);
        setReceipt(action === 'apply' ? result.revisions : []);
        setStatus(action === 'apply' ? '已保存草稿，未提交审核或上线。' : '已撤回，公开内容未改变。');
        await Promise.all([...latest.current.filter(target => affected.some(item => item.key === target.key)).map(target => target.reload()), refresh()]);
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : '未收到结果，请先核对草稿再试。');
    } finally { setBusy(false); }
  }

  return <div className={styles.cmsPanel} hidden={!visible}>
    <Space orientation="vertical" style={{ width: '100%' }}>
      <label htmlFor="cms-assistant-docs">文档（最多 4 项）</label>
      <Select id="cms-assistant-docs" mode="multiple" maxCount={4} value={chosen} style={{ width: '100%' }}
        showSearch={{ optionFilterProp: 'label' }} disabled={busy}
        options={[...byKey.values()].map(item => ({ label: item.title, value: item.key, disabled: 'blocked' in item && Boolean(item.blocked) }))} onChange={setSelected} />
      <label htmlFor="cms-assistant-instructions">文案修改要求</label>
      <Input.TextArea id="cms-assistant-instructions" value={text} maxLength={2000} disabled={busy} rows={3}
        placeholder="例如：简化简介，保留原文语言和原有技术事实。" onChange={event => setText(event.target.value)} />
      <p className={styles.destination}>{version ? <>选中文档的相关文案和本次指令将发送至 <strong>{address}</strong>，不会发送询盘。生成建议不会改动草稿。</> : '请先由管理员配置 AI 连接。'}</p>
      {error && <Alert type="error" title={error} />}
      {status && <Alert type="success" title={status} />}
      <div className={styles.actions}>
        {receipt.length > 0 && <Button disabled={busy || blocked(receipt)} onClick={() => void run('undo')}>撤回上次应用</Button>}
        <Button type="primary" disabled={!version || !chosen.length || !text.trim() || busy || blocked(chosen.map(key => ({ key })))} onClick={() => void run('propose')}>生成改动建议</Button>
      </div>
      {preview.map(result => <article className={styles.assistant} key={result.proposal?.key ?? result.title}>
        <h4>{result.title}</h4><p>{result.reply}</p>
        {result.diff.map(change => <div key={change.path}>
          <strong>{change.path}</strong><p>原文：{change.before}</p><p>建议：{change.after}</p>
        </div>)}
      </article>)}
      {proposals.length > 0 && <Button type="primary" disabled={busy || blocked(proposals)} onClick={() => void run('apply')}>确认写入 {proposals.length} 项草稿</Button>}
    </Space>
  </div>;
}
