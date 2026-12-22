'use client';

import { Alert, Button, Checkbox, Input, Segmented, Select, Spin, Tooltip } from 'antd';
import { useEffect, useId, useRef, useState, type ComponentRef, type FormEvent } from 'react';
import { AI_ATTACHMENT_TYPES, AI_MAX_ATTACHMENT_BYTES, AI_MAX_FILES, AI_MAX_FILE_BYTES, AI_MAX_HISTORY, AI_MAX_MESSAGE, AI_PROTOCOL_INFO, AI_PROTOCOLS, DEFAULT_AI_PROTOCOL, type AssistantProtocol, type AssistantReply, type AssistantSettings, type AssistantTurn } from '@/lib/catalogue/assistant-types';
import type { CatalogueState } from '@/lib/catalogue/types';
import type { CmsAssistantTarget } from '@/components/admin-workspace';
import { CmsAssistantPanel } from './cms-assistant-panel';
import styles from './assistant-drawer.module.css';

const endpoint = '/admin/catalogue/assistant';
type Mode = 'edit' | 'create';
export type ProductAssistantTarget = { sku: string; model: string; head: string; blockedReason: string };
type Entry = AssistantTurn & { version: string; files?: string[]; result?: Omit<AssistantReply, 'state'> };
type Thread = { messages: Entry[]; text: string; files: File[]; useImage: boolean; error: string; created: boolean };
type RequestContext = { key: string; mode: Mode; label: string; entry: Entry };
type ConfigFields = { protocol: AssistantProtocol; baseUrl: string; model: string; apiKey: string };
const emptyThread: Thread = { messages: [], text: '', files: [], useImage: false, error: '', created: false };
const emptyFields: ConfigFields = { protocol: DEFAULT_AI_PROTOCOL, baseUrl: '', model: '', apiKey: '' };
const defaultUrl = (protocol: AssistantProtocol) => AI_PROTOCOL_INFO[protocol].origin + (protocol === DEFAULT_AI_PROTOCOL ? '' : '/v1');

function Robot() {
  return <svg aria-hidden="true" viewBox="0 0 48 48" width="42" height="42" className={styles.robot}>
    <path d="M24 13 29 6" stroke="white" strokeWidth="2.4" strokeLinecap="round" />
    <circle cx="30" cy="5" r="3.3" fill="#82f6d4" />
    <rect x="2" y="21" width="44" height="11" rx="4" fill="#92c7ff" />
    <rect x="6" y="11" width="36" height="30" rx="13" fill="#fff" />
    <rect x="10" y="17" width="28" height="18" rx="8" fill="#102e56" />
    <g className={styles.eyes} fill="#85f5e4">
      <rect x="15" y="21" width="4.5" height="7" rx="2.25" />
      <rect x="28.5" y="21" width="4.5" height="7" rx="2.25" />
    </g>
    <path d="M21 29q3 3 6 0" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" fill="none" />
  </svg>;
}

function Icon({ kind }: { kind: 'attach' | 'settings' | 'close' }) {
  return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {kind === 'close' ? <path d="m6 6 12 12M18 6 6 18" /> : kind === 'attach' ? <path d="m21 10-9.2 9.2a5 5 0 0 1-7.1-7.1L14 2.9a3 3 0 0 1 4.2 4.2l-9.2 9.2a1 1 0 0 1-1.4-1.4L16 6.5" /> : <>
      <path d="m10 2-.6 2.4a8 8 0 0 0-1.7.9l-2.4-.7-2 3.4 1.8 1.7a8 8 0 0 0 0 2.6l-1.8 1.7 2 3.4 2.4-.7c.5.4 1.1.7 1.7.9l.6 2.4h4l.6-2.4c.6-.2 1.2-.5 1.7-.9l2.4.7 2-3.4-1.8-1.7a8 8 0 0 0 0-2.6l1.8-1.7-2-3.4-2.4.7a8 8 0 0 0-1.7-.9L14 2z" transform="translate(0 1)" />
      <circle cx="12" cy="12" r="3" />
    </>}
  </svg>;
}

export function AssistantDrawer({ publisher, target, cmsTargets, onSaved, onUncertain }: {
  publisher: boolean; target?: ProductAssistantTarget; cmsTargets: CmsAssistantTarget[]; onSaved: (sku: string, state?: CatalogueState) => void; onUncertain: (sku?: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [cms, setCms] = useState(false);
  const [cmsBusy, setCmsBusy] = useState(false);
  const [mode, setMode] = useState<Mode>('edit');
  const [creation, setCreation] = useState(0);
  const [threads, setThreads] = useState<Record<string, Thread>>({});
  const [pending, setPending] = useState<RequestContext>();
  const [latest, setLatest] = useState<RequestContext>();
  const [inspected, setInspected] = useState<RequestContext>();
  const [connection, setConnection] = useState<AssistantSettings>();
  const [settings, setSettings] = useState(false);
  const [config, setConfig] = useState<ConfigFields>(emptyFields);
  const [connectionError, setConnectionError] = useState('');
  const [configError, setConfigError] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [connectionLoading, setConnectionLoading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ pointer: number; startX: number; startY: number; top: number } | null>(null);
  const moved = useRef(false);
  const launcher = useRef<ComponentRef<typeof Button>>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const settingsHeading = useRef<HTMLHeadingElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const callbacks = useRef({ onSaved, onUncertain });
  const id = useId();
  const selectedKey = mode === 'create' ? `create:${creation}` : target ? `edit:${target.sku}` : '';
  const threadKey = inspected?.key ?? selectedKey;
  const thread = threads[threadKey] ?? emptyThread;
  const activePending = pending?.key === threadKey ? pending : undefined;
  const recentRequest = pending ?? latest;
  const otherRequest = recentRequest?.key !== threadKey ? recentRequest : undefined;
  const hasImage = thread.files.some(file => file.type.startsWith('image/'));
  const blockedReason = mode === 'edit' ? target?.blockedReason ?? '请先在产品目录中选择要编辑的产品。' : '';
  const ready = !!threadKey && !inspected && !thread.created && !blockedReason && !!connection?.configured && !!connection.version && !connectionLoading;
  const disabled = !ready || !!activePending;

  useEffect(() => { callbacks.current = { onSaved, onUncertain }; }, [onSaved, onUncertain]);

  useEffect(() => {
    if (!open || connecting) return;
    const abort = new AbortController();
    async function load() {
      setConnectionLoading(true);
      setConnectionError('');
      try {
        const response = await fetch(`${endpoint}/settings`, { cache: 'no-store', signal: abort.signal });
        const data = await response.json();
        if (abort.signal.aborted) return;
        if (!response.ok) throw new Error(data.error);
        setConnection(data);
      } catch (failure) {
        if (!abort.signal.aborted) {
          setConnection(undefined);
          setConnectionError(failure instanceof Error ? failure.message : '无法读取 AI 连接。');
        }
      } finally { if (!abort.signal.aborted) setConnectionLoading(false); }
    }
    void load();
    return () => abort.abort();
  }, [open, refresh, connecting]);

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [threadKey, thread.messages, activePending, open, settings]);

  useEffect(() => {
    if (open) (settings ? settingsHeading.current : closeButton.current)?.focus();
  }, [open, settings]);

  function updateThread(key: string, change: Partial<Thread> | ((thread: Thread) => Partial<Thread>)) {
    setThreads(previous => {
      const current = previous[key] ?? emptyThread;
      return { ...previous, [key]: { ...current, ...(typeof change === 'function' ? change(current) : change) } };
    });
  }

  function selectMode(next: Mode) {
    setMode(next);
    setInspected(undefined);
    setDragging(false);
  }

  function showSettings() {
    if (!connection || busy.current || cmsBusy) return;
    setConfig({ protocol: connection.protocol, baseUrl: connection.baseUrl, model: connection.model, apiKey: '' });
    setConfigError('');
    setSettings(true);
  }

  function close() {
    setSettings(false);
    setConfig(emptyFields);
    setDragging(false);
    setOpen(false);
    launcher.current?.focus();
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!connection?.canConfigure || !publisher || busy.current) return;
    setConnecting(true);
    busy.current = true;
    setConfigError('');
    try {
      const response = await fetch(`${endpoint}/settings`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...config, version: connection.version }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setConnection(data);
      setConfig(emptyFields);
      setSettings(false);
      setConnectionError('');
    } catch (failure) {
      setConfigError(failure instanceof Error ? failure.message : '无法保存连接。');
    } finally {
      busy.current = false;
      setConnecting(false);
    }
  }

  function addFiles(incoming: FileList | File[]) {
    if (disabled || !incoming.length) return;
    const next = [...thread.files];
    for (const file of Array.from(incoming)) {
      if (!AI_ATTACHMENT_TYPES.some(type => type === file.type) || !file.size || file.size > AI_MAX_FILE_BYTES) {
        updateThread(threadKey, { error: '仅支持 2 MB 以内的 PDF、JPG、PNG 或 WebP。' });
        return;
      }
      if (!next.some(other => other.name === file.name && other.size === file.size && other.lastModified === file.lastModified)) next.push(file);
    }
    if (next.length > AI_MAX_FILES || next.reduce((sum, file) => sum + file.size, 0) > AI_MAX_ATTACHMENT_BYTES) {
      updateThread(threadKey, { error: '一次最多发送 4 个附件，合计不能超过 4 MB。' });
      return;
    }
    updateThread(threadKey, { files: next, error: '' });
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = thread.text.trim();
    const version = connection?.version;
    if (busy.current || cmsBusy || !ready || !version || (!message && !thread.files.length)) return;
    // Capture the catalogue identity before awaiting the model: the workbench can now keep navigating.
    const editTarget = mode === 'edit' ? target : undefined;
    if (mode === 'edit' && !editTarget) return;
    const sku = editTarget?.sku;
    const entry: Entry = { role: 'user', text: message, version, files: thread.files.map(file => file.name) };
    const request: RequestContext = { key: threadKey, mode, label: editTarget?.model ?? '新建产品', entry };
    const form = new FormData();
    form.set('message', JSON.stringify({ text: message, head: editTarget?.head ?? null, sku: sku ?? null, mode, version,
      useImage: thread.useImage && hasImage, history: thread.messages.filter(item => item.version === version).slice(-AI_MAX_HISTORY)
        .map(item => ({ role: item.role, text: item.text || '已发送附件' })) }));
    thread.files.forEach(file => form.append('file', file));
    busy.current = true;
    updateThread(request.key, { error: '' });
    setPending(request);
    try {
      const response = await fetch(`${endpoint}/chat`, { method: 'POST', body: form });
      const result = await response.json();
      const checkLibrary = '请先核对产品目录，确认没有生成草稿后再试。';
      if (!response.ok) {
        const uncertain = response.status === 409 || response.status === 503;
        const error = result.error ?? '无法处理本次请求。';
        updateThread(request.key, { error: uncertain && !sku ? `${error} ${checkLibrary}` : error });
        if (uncertain) callbacks.current.onUncertain(sku);
        return;
      }
      const { state, ...answer } = result as AssistantReply;
      const savedSku = sku ?? answer.sku;
      const created = mode === 'create' && !!savedSku;
      const retainFiles = mode === 'create' && !created && !!answer.missing?.length;
      updateThread(request.key, previous => ({
        messages: [...previous.messages, entry, { role: 'assistant', text: answer.reply, version, result: answer }],
        text: '', files: retainFiles ? previous.files : [], useImage: retainFiles && previous.useImage, created,
      }));
      if (savedSku && (state || created || answer.changed.length)) callbacks.current.onSaved(savedSku, state);
    } catch {
      updateThread(request.key, { error: sku
        ? '未收到处理结果。请刷新状态，核对草稿后再发送。'
        : '未收到处理结果。请先核对产品目录，确认没有生成草稿后再试。' });
      callbacks.current.onUncertain(sku);
    } finally {
      busy.current = false;
      setLatest(request);
      setPending(undefined);
    }
  }

  const retainKey = connection?.configured && config.protocol === connection.protocol && config.baseUrl.trim() === connection.baseUrl;
  const displayMode = inspected?.mode ?? mode;
  const displayLabel = inspected?.label ?? (mode === 'edit' ? target?.model : '新建产品');

  function positionLauncher(top: number) {
    dock.current?.style.setProperty('--launcher-top', Math.max(0, Math.min(window.innerHeight, top)) + 'px');
  }

  return <div ref={dock} className={styles.float} onKeyDown={event => {
    if (open && event.key === 'Escape' && !event.defaultPrevented) { event.stopPropagation(); close(); }
  }}>
    <Button type="primary" shape="circle" icon={<Robot />} ref={launcher} className={styles.launcher} aria-label={open ? '收起管理助手' : '打开管理助手'} title="管理助手 · 按住上下拖动，或使用上下方向键移动"
      aria-controls={open ? `${id}-panel` : undefined} aria-expanded={open} aria-haspopup="dialog"
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return;
        moved.current = false;
        gesture.current = { pointer: event.pointerId, startX: event.clientX, startY: event.clientY, top: event.currentTarget.getBoundingClientRect().top };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event => {
        const start = gesture.current;
        if (!start || start.pointer !== event.pointerId) return;
        const delta = event.clientY - start.startY;
        if (!moved.current && Math.hypot(event.clientX - start.startX, delta) < 5) return;
        moved.current = true;
        positionLauncher(start.top + delta);
      }}
      onLostPointerCapture={event => {
        if (gesture.current?.pointer === event.pointerId) gesture.current = null;
      }}
      onKeyDown={event => {
        if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
        event.preventDefault();
        positionLauncher(event.currentTarget.getBoundingClientRect().top + (event.key === 'ArrowUp' ? -32 : 32));
      }}
      onClick={event => {
        if (event.detail && moved.current) return;
        if (open) close(); else setOpen(true);
      }} />
    <div className={styles.launcherStatus} role="status">{(pending || cmsBusy) && <><Spin size="small" aria-hidden="true" />助手正在回答</>}</div>
    <section hidden={!open} className={styles.popover} id={`${id}-panel`} role="dialog" aria-labelledby={`${id}-title`}>
      <header className={styles.header}>
        <h2 id={`${id}-title`}><Robot />管理助手</h2>
        <div className={styles.headerActions}>
          {publisher && !settings && <Button aria-label="AI 连接设置" title="AI 连接设置" type="text" icon={<Icon kind="settings" />} onClick={showSettings}
            disabled={!connection || connectionLoading || !!pending || cmsBusy || connecting} />}
          <Button ref={closeButton} aria-label="关闭管理助手" title="关闭管理助手" type="text" icon={<Icon kind="close" />} onClick={close} />
        </div>
      </header>
      {!settings && <div className={styles.scopeControls}>
        <Segmented block aria-label="助手操作对象" value={cms ? 'cms' : displayMode}
          options={[{ value: 'edit', label: '当前产品' }, { value: 'create', label: '新建产品' }, { value: 'cms', label: '网站文案' }]}
          onChange={value => {
            setCms(value === 'cms');
            if (value === 'edit' || value === 'create') selectMode(value);
          }} />
      </div>}
      <CmsAssistantPanel visible={open && cms && !settings} targets={cmsTargets} version={connection?.configured ? connection.version ?? undefined : undefined}
        address={connection?.baseUrl} busy={cmsBusy || Boolean(pending) || connecting} setBusy={setCmsBusy} />
      {settings ? <form className={styles.settings} onSubmit={saveSettings}>
        <h3 ref={settingsHeading} tabIndex={-1}>AI 连接设置</h3>
        <p>按服务商提供的接口选择协议。保存后，编辑与管理员共用这套连接。</p>
        {!connection?.canConfigure && <Alert type="warning" showIcon title="服务器尚未配置密钥加密。" />}
        {configError && <Alert type="error" showIcon title={configError} />}
        <div className={styles.settingField}>
          <label htmlFor={`${id}-protocol`}>API 协议</label>
          <Select<AssistantProtocol> id={`${id}-protocol`} aria-describedby={`${id}-protocol-path`} value={config.protocol} disabled={connecting} onChange={protocol => {
            const useDefault = !config.baseUrl || config.baseUrl === defaultUrl(config.protocol);
            setConfig({ ...config, protocol, apiKey: '', baseUrl: useDefault ? defaultUrl(protocol) : config.baseUrl,
              model: config.model === connection?.model && useDefault ? '' : config.model });
            setConfigError('');
          }} options={AI_PROTOCOLS.map(protocol => ({ value: protocol, label: AI_PROTOCOL_INFO[protocol].label }))} />
          <span className={styles.fieldHelp} id={`${id}-protocol-path`}>接口：<code>/v1{AI_PROTOCOL_INFO[config.protocol].endpoint}</code></span>
        </div>
        <label>API 地址<Input value={config.baseUrl} onChange={event => setConfig({ ...config, baseUrl: event.target.value, apiKey: '' })} maxLength={250} required disabled={connecting} /></label>
        <label>模型<Input value={config.model} onChange={event => setConfig({ ...config, model: event.target.value })} maxLength={100} required disabled={connecting} /></label>
        <label>API Key<Input.Password value={config.apiKey} onChange={event => setConfig({ ...config, apiKey: event.target.value })}
          placeholder={retainKey ? '留空保留当前 Key' : '输入此协议和地址对应的 API Key'} required={!retainKey} maxLength={512} autoComplete="new-password" disabled={connecting} /></label>
        <p>测试只发送示例文字，不发送产品资料，也不检测 PDF 或图片能力。测试可能计费；Key 加密保存，不会回显。</p>
        <div className={styles.actions}>
          <Button onClick={() => { setSettings(false); setConfig(emptyFields); }} disabled={connecting}>返回对话</Button>
          <Button htmlType="submit" type="primary" loading={connecting} disabled={!connection?.canConfigure}>测试并保存</Button>
        </div>
      </form> : !cms && <div className={styles.chat}>
        {(inspected || (mode === 'edit' && displayLabel)) && <p className={styles.scopeLabel}>
          {inspected ? '查看对话' : '正在编辑'} · <strong>{displayLabel}</strong>
        </p>}
        {otherRequest && <div className={styles.activity}>
          <span><strong>{otherRequest.label}</strong> · {pending ? '正在回答' : '上次请求'}</span>
          <Button type="link" size="small" onClick={() => setInspected(otherRequest)}>{pending ? '查看进度' : '查看结果'}</Button>
        </div>}
        <div className={styles.log} ref={log} role="log" aria-label="对话记录" aria-live="polite">
          {thread.messages.length === 0 && !activePending && !inspected && <section className={styles.welcome}>
            <h3>{mode === 'create' ? '把产品资料整理成草稿' : target ? '想修改哪些内容？' : '先在产品库中选择型号'}</h3>
            <p>{mode === 'create'
              ? '上传规格书或图片，也可以直接填写型号和参数。缺少的资料会单独列出。'
              : target ? '可以直接描述改动，或附上 PDF 和图片。助手只保存草稿，不会送审或发布。' : '也可以切换到「新建产品」或「网站文案」。'}</p>
          </section>}
          {[...thread.messages, ...(activePending ? [activePending.entry] : [])].map((entry, i) => <article key={i} className={entry.role === 'user' ? styles.user : styles.assistant}
            aria-label={entry.role === 'user' ? '你发送的消息' : undefined}>
            {entry.role === 'assistant' && <h4>产品助手</h4>}
            {entry.text && <p>{entry.text}</p>}
            {!!entry.files?.length && <ul className={styles.references}>{entry.files.map((file, index) => <li key={index}>{file}</li>)}</ul>}
            {entry.result && <>
              <p className={styles.outcome}>{displayMode === 'create'
                ? entry.result.sku ? `已创建草稿：${entry.result.model ?? entry.result.sku}` : '尚未创建草稿'
                : entry.result.changed.length ? `已保存草稿：${entry.result.changed.join('、')}` : '未改动草稿'}</p>
              {!!entry.result.missing?.length && <><h5>还缺少的资料</h5><ul className={styles.references}>{entry.result.missing.map((field, index) => <li key={index}>{field}</li>)}</ul></>}
              {!!entry.result.sources.length && <details><summary>附件依据（由 AI 标注，请核对原件）</summary>
                <ul className={styles.references}>{entry.result.sources.map((source, index) => <li key={index}>
                  <strong>{source.field}</strong> · {source.file}{source.page ? ` 第 ${source.page} 页` : ''}<br />{source.excerpt}
                </li>)}</ul>
              </details>}
            </>}
          </article>)}
          {activePending && <p className={styles.progress}>正在处理资料：{activePending.label}</p>}
          {inspected && thread.error && <Alert type="error" showIcon title={thread.error} />}
        </div>
        {inspected ? <div className={styles.composer}><div className={styles.actions}>
          <Button onClick={() => setInspected(undefined)}>返回当前对话</Button>
        </div></div> : thread.created ? <div className={styles.composer}><p>这款产品的草稿已创建。要修改它，请在产品目录中选择该产品。</p><div className={styles.actions}>
          <Button type="primary" onClick={() => setCreation(n => n + 1)}>再新建一款产品</Button>
        </div></div> : <form className={styles.composer} onSubmit={send}>
          {connectionLoading && <p className={styles.destination} role="status">正在读取 AI 连接…</p>}
          {!connectionLoading && connectionError && <Alert showIcon type="error" title={connectionError}
            action={<Button size="small" onClick={() => setRefresh(n => n + 1)}>重试</Button>} />}
          {!connectionLoading && !connectionError && !connection?.configured && <Alert showIcon type="info" title={publisher ? '请先配置 AI 连接。' : '请联系管理员配置 AI 连接。'}
            action={publisher && connection ? <Button size="small" disabled={connecting || !!pending} onClick={showSettings}>配置连接</Button> : undefined} />}
          {!connectionLoading && connection?.configured && <p className={styles.destination}>发送时，{mode === 'edit' ? '当前草稿、' : ''}本次消息、附件和最近对话将通过 <strong>{AI_PROTOCOL_INFO[connection.protocol].label}</strong> 发往 <strong>{connection.baseUrl}</strong>。</p>}
          {blockedReason && target && <Alert type="warning" showIcon title={blockedReason} />}
          {thread.error && <Alert type="error" showIcon title={thread.error} />}
          <div className={dragging && !disabled ? `${styles.drop} ${styles.dragging}` : styles.drop}
            onDragOver={event => { if (Array.from(event.dataTransfer.types).includes('Files')) { event.preventDefault(); setDragging(!disabled); } }}
            onDragLeave={event => { if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false); }}
            onDrop={event => { event.preventDefault(); setDragging(false); addFiles(event.dataTransfer.files); }}>
            <Input.TextArea variant="borderless" aria-label="给产品助手发消息" id={`${id}-message`} rows={3} maxLength={AI_MAX_MESSAGE} value={thread.text} onChange={event => updateThread(threadKey, { text: event.target.value })}
              placeholder={mode === 'edit' ? '例如：将「安装」改为「安装方式」，参数值不变。' : '例如：根据产品资料整理型号和技术参数。'} disabled={disabled} />
            <input type="file" ref={fileInput} hidden multiple accept={AI_ATTACHMENT_TYPES.join(',')} onChange={event => {
              if (event.target.files) addFiles(event.target.files);
              event.target.value = '';
            }} />
            {!!thread.files.length && <ul className={styles.fileList} aria-label="待发送附件">{thread.files.map((file, i) => <li key={`${file.name}-${i}`}>
              <span title={file.name}>{file.name}</span><Button type="text" size="small" disabled={!!activePending} aria-label={`移除 ${file.name}`} onClick={() => {
                const files = thread.files.filter((_, index) => index !== i);
                updateThread(threadKey, { files, useImage: thread.useImage && files.some(item => item.type.startsWith('image/')), error: '' });
              }}>移除</Button>
            </li>)}</ul>}
            {hasImage && <Checkbox checked={thread.useImage} disabled={disabled} onChange={event => updateThread(threadKey, { useImage: event.target.checked })}>
              {mode === 'edit' ? '允许使用本次图片更换草稿主图' : '允许使用本次图片作为草稿主图'}
            </Checkbox>}
            <div className={styles.attach}>
              <Tooltip title={`可拖入 PDF、JPG、PNG、WebP。最多 ${AI_MAX_FILES} 个，单个 ≤ 2 MB，合计 ≤ 4 MB。`}>
                <span><Button type="text" onClick={() => fileInput.current?.click()} disabled={disabled} icon={<Icon kind="attach" />}>添加附件</Button></span>
              </Tooltip>
              <Button htmlType="submit" type="primary" loading={!!activePending} disabled={disabled || !!pending || cmsBusy || connecting || (!thread.text.trim() && !thread.files.length)}>发送</Button>
            </div>
          </div>
        </form>}
      </div>}
    </section>
  </div>;
}
