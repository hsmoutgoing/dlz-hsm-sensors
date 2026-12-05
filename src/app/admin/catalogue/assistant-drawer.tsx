'use client';

import { Alert, Button, Checkbox, Input, Spin } from 'antd';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { AI_ATTACHMENT_TYPES, AI_MAX_ATTACHMENT_BYTES, AI_MAX_FILES, AI_MAX_FILE_BYTES, AI_MAX_HISTORY, AI_MAX_MESSAGE, AI_PROTOCOL_INFO, AI_PROTOCOLS, DEFAULT_AI_PROTOCOL, type AssistantProtocol, type AssistantReply, type AssistantSettings, type AssistantTurn } from '@/lib/catalogue/assistant-types';
import type { CatalogueState } from '@/lib/catalogue/types';
import styles from './assistant-drawer.module.css';

const endpoint = '/admin/catalogue/assistant';
type Mode = 'edit' | 'create';
type Target = { sku: string; model: string; head: string; blockedReason: string };
type Entry = AssistantTurn & { version: string; files?: string[]; result?: Omit<AssistantReply, 'state'> };
type Thread = { messages: Entry[]; text: string; files: File[]; useImage: boolean; error: string; created: boolean };
type RequestContext = { key: string; mode: Mode; label: string; entry: Entry };
type ConfigFields = { protocol: AssistantProtocol; baseUrl: string; model: string; apiKey: string };
const emptyThread: Thread = { messages: [], text: '', files: [], useImage: false, error: '', created: false };
const emptyFields: ConfigFields = { protocol: DEFAULT_AI_PROTOCOL, baseUrl: '', model: '', apiKey: '' };
const defaultUrl = (protocol: AssistantProtocol) => AI_PROTOCOL_INFO[protocol].origin + (protocol === DEFAULT_AI_PROTOCOL ? '' : '/v1');

function Icon({ kind }: { kind: 'attach' | 'settings' | 'robot' | 'close' }) {
  return <svg aria-hidden="true" width={kind === 'robot' ? 25 : 17} height={kind === 'robot' ? 25 : 17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {kind === 'robot' ? <>
      <rect x="4.5" y="7" width="15" height="12.5" rx="3" />
      <path d="M12 7V3.5M2.5 11.5v4m19-4v4M9.5 13v1m5-1v1" />
    </> : kind === 'close' ? <path d="m6 6 12 12M18 6 6 18" /> : kind === 'attach' ? <path d="m21 10-9.2 9.2a5 5 0 0 1-7.1-7.1L14 2.9a3 3 0 0 1 4.2 4.2l-9.2 9.2a1 1 0 0 1-1.4-1.4L16 6.5" /> : <>
      <path d="m10 2-.6 2.4a8 8 0 0 0-1.7.9l-2.4-.7-2 3.4 1.8 1.7a8 8 0 0 0 0 2.6l-1.8 1.7 2 3.4 2.4-.7c.5.4 1.1.7 1.7.9l.6 2.4h4l.6-2.4c.6-.2 1.2-.5 1.7-.9l2.4.7 2-3.4-1.8-1.7a8 8 0 0 0 0-2.6l1.8-1.7-2-3.4-2.4.7a8 8 0 0 0-1.7-.9L14 2z" transform="translate(0 1)" />
      <circle cx="12" cy="12" r="3" />
    </>}
  </svg>;
}

export function AssistantDrawer({ publisher, target, onSaved, onUncertain }: {
  publisher: boolean; target?: Target; onSaved: (sku: string, state?: CatalogueState) => void; onUncertain: (sku?: string) => void;
}) {
  const [open, setOpen] = useState(false);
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
  const launcher = useRef<HTMLButtonElement>(null);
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
    if (!connection || busy.current) return;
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
    if (busy.current || !ready || !version || (!message && !thread.files.length)) return;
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

  return <div className={styles.float} onKeyDown={event => {
    if (open && event.key === 'Escape' && !event.defaultPrevented) { event.stopPropagation(); close(); }
  }}>
    <button type="button" ref={launcher} className={styles.launcher} aria-label={open ? '收起产品助手' : '打开产品助手'} title="产品助手"
      aria-controls={open ? `${id}-panel` : undefined} aria-expanded={open} aria-haspopup="dialog"
      onClick={() => { if (open) close(); else setOpen(true); }}><Icon kind="robot" /></button>
    <div className={styles.launcherStatus} role="status">{pending && <><Spin size="small" aria-hidden="true" />助手正在回答</>}</div>
    {open && <section className={styles.popover} id={`${id}-panel`} role="dialog" aria-labelledby={`${id}-title`}>
      <header className={styles.header}>
        <h2 id={`${id}-title`}>产品助手</h2>
        <div className={styles.headerActions}>
          {publisher && !settings && <Button aria-label="AI 连接设置" title="AI 连接设置" type="text" icon={<Icon kind="settings" />} onClick={showSettings}
            disabled={!connection || connectionLoading || !!pending || connecting} />}
          <Button ref={closeButton} aria-label="关闭产品助手" title="关闭产品助手" type="text" icon={<Icon kind="close" />} onClick={close} />
        </div>
      </header>
      {settings ? <form className={styles.settings} onSubmit={saveSettings}>
        <h3 ref={settingsHeading} tabIndex={-1}>AI 连接设置</h3>
        <p>按服务商提供的接口选择协议。保存后，编辑与管理员共用这套连接。</p>
        {!connection?.canConfigure && <Alert type="warning" showIcon title="服务器尚未配置密钥加密。" />}
        {configError && <Alert type="error" showIcon title={configError} />}
        <div className={styles.settingField}>
          <label htmlFor={`${id}-protocol`}>API 协议</label>
          <select id={`${id}-protocol`} aria-describedby={`${id}-protocol-path`} value={config.protocol} disabled={connecting} onChange={event => {
            const protocol = AI_PROTOCOLS.find(value => value === event.target.value);
            if (!protocol) return;
            const useDefault = !config.baseUrl || config.baseUrl === defaultUrl(config.protocol);
            setConfig({ ...config, protocol, apiKey: '', baseUrl: useDefault ? defaultUrl(protocol) : config.baseUrl,
              model: config.model === connection?.model && useDefault ? '' : config.model });
            setConfigError('');
          }}>{AI_PROTOCOLS.map(protocol => <option key={protocol} value={protocol}>{AI_PROTOCOL_INFO[protocol].label}</option>)}</select>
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
      </form> : <div className={styles.chat}>
        <div className={styles.scope}>
          <div className={styles.scopeControls} role="group" aria-label="操作对象">
            <Button size="small" aria-pressed={displayMode === 'edit' && !inspected} onClick={() => selectMode('edit')}>当前产品</Button>
            <Button size="small" aria-pressed={displayMode === 'create' && !inspected} onClick={() => selectMode('create')}>新建产品</Button>
          </div>
          <p className={styles.scopeLabel}>{inspected ? '查看对话：' : mode === 'edit' && displayLabel ? '编辑对象：' : ''}
            <strong>{displayLabel ?? '未选择产品'}</strong></p>
        </div>
        {otherRequest && <div className={styles.activity}>
          <span><strong>{otherRequest.label}</strong> · {pending ? '正在回答' : '上次请求'}</span>
          <Button type="link" size="small" onClick={() => setInspected(otherRequest)}>{pending ? '查看进度' : '查看结果'}</Button>
        </div>}
        <div className={styles.log} ref={log} role="log" aria-label="对话记录" aria-live="polite">
          {thread.messages.length === 0 && !activePending && !inspected && <section className={styles.welcome}>
            <h3>{mode === 'create' ? '从资料创建产品草稿' : '用资料编辑产品草稿'}</h3>
            <p>{mode === 'create'
              ? '上传产品资料，或输入型号、名称和技术参数。助手会告诉你还缺哪些资料。'
              : '说明要改哪些内容，也可以附上 PDF 或图片。助手只保存草稿，不会送审或发布。'}</p>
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
          {blockedReason && <Alert type="warning" showIcon title={blockedReason} />}
          {thread.error && <Alert type="error" showIcon title={thread.error} />}
          <div className={dragging && !disabled ? `${styles.drop} ${styles.dragging}` : styles.drop}
            onDragOver={event => { if (Array.from(event.dataTransfer.types).includes('Files')) { event.preventDefault(); setDragging(!disabled); } }}
            onDragLeave={event => { if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false); }}
            onDrop={event => { event.preventDefault(); setDragging(false); addFiles(event.dataTransfer.files); }}>
            <label htmlFor={`${id}-message`}>给产品助手发消息</label>
            <Input.TextArea id={`${id}-message`} rows={3} maxLength={AI_MAX_MESSAGE} value={thread.text} onChange={event => updateThread(threadKey, { text: event.target.value })}
              placeholder={mode === 'edit' ? '例如：将「安装」改为「安装方式」，参数值不变。' : '例如：根据产品资料整理型号和技术参数。'} disabled={disabled} />
            <input type="file" ref={fileInput} hidden multiple accept={AI_ATTACHMENT_TYPES.join(',')} onChange={event => {
              if (event.target.files) addFiles(event.target.files);
              event.target.value = '';
            }} />
            <div className={styles.attach}>
              <Button onClick={() => fileInput.current?.click()} disabled={disabled} icon={<Icon kind="attach" />}>选择附件</Button>
              <span>也可拖入 PDF、JPG、PNG、WebP<br />最多 {AI_MAX_FILES} 个，单个 ≤ 2 MB，合计 ≤ 4 MB</span>
            </div>
            {!!thread.files.length && <ul className={styles.fileList} aria-label="待发送附件">{thread.files.map((file, i) => <li key={`${file.name}-${i}`}>
              <span title={file.name}>{file.name}</span><Button type="text" size="small" disabled={!!activePending} aria-label={`移除 ${file.name}`} onClick={() => {
                const files = thread.files.filter((_, index) => index !== i);
                updateThread(threadKey, { files, useImage: thread.useImage && files.some(item => item.type.startsWith('image/')), error: '' });
              }}>移除</Button>
            </li>)}</ul>}
            {hasImage && <Checkbox checked={thread.useImage} disabled={disabled} onChange={event => updateThread(threadKey, { useImage: event.target.checked })}>
              {mode === 'edit' ? '允许使用本次图片更换草稿主图' : '允许使用本次图片作为草稿主图'}
            </Checkbox>}
          </div>
          <div className={styles.actions}>
            <Button htmlType="submit" type="primary" loading={!!activePending} disabled={disabled || !!pending || connecting || (!thread.text.trim() && !thread.files.length)}>发送给助手</Button>
          </div>
        </form>}
      </div>}
    </section>}
  </div>;
}
