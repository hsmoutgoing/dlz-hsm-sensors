'use client';

import { Alert, Button, Input, Modal, Select, Tag } from 'antd';
import { useRef, useState } from 'react';
import { CATALOGUE_MAX_IMAGE_BYTES, type CatalogueActor, type CatalogueCommand, type CatalogueContent, type CatalogueEvent, type CatalogueRevision, type CatalogueState } from '@/lib/catalogue/types';
import { changeCatalogue } from './actions';
import { signOutCatalogueAction } from './account/actions';
import { CatalogueEditor, VersionImage } from './catalogue-intake';
import styles from './workbench.module.css';

const publicPath = '/products/level/hws10-float-level-switch';
const preview = (revision: CatalogueRevision) => `/admin/catalogue/preview/${revision.id}`;
const short = (id: string) => id.slice(0, 8);
const timeLabel = (iso: string) => iso.replace('T', ' ').slice(0, 16) + ' UTC';
const actions: Record<CatalogueEvent['action'], string> = {
  seed: '试迁初始版本', save: '保存草稿', submit: '提交审核', publish: '批准发布', reject: '退回修改', rollback: '回滚发布', upload: '上传主图',
};
const success: Record<CatalogueCommand['action'], string> = {
  save: '草稿已保存。预览确认后再提交审核。', submit: '已提交审核，前台仍显示上一个发布版本。', publish: '所审核的版本已发布。', reject: '已退回草稿，前台没有变化。', rollback: '前台已恢复到所选的历史版本。',
};
type Notice = {type: 'success' | 'error'; text: string; conflict?: boolean};
type Decision = 'publish' | 'reject' | 'rollback' | 'reload';

function VersionLabel({ revision }: {revision: CatalogueRevision}) {
  return <span className={styles.revision}><code>{short(revision.id)}</code> · {revision.actor.label} · <time dateTime={revision.createdAt}>{timeLabel(revision.createdAt)}</time></span>;
}

function Comparison({ current, target, label }: {current: CatalogueRevision; target: CatalogueRevision; label: string}) {
  const before = current.content;
  const after = target.content;
  const changed = [before.name !== after.name && '产品名称', before.summary !== after.summary && '产品简介',
    (before.image !== after.image || before.imageAlt !== after.imageAlt) && '主图',
    JSON.stringify(before.specs) !== JSON.stringify(after.specs) && '技术参数'].filter(Boolean);
  return <>
    <p className={styles.help}>变更：{changed.length ? changed.join('、') : '内容相同'}</p>
    <div className={styles.comparison}>{([[current, '当前发布'], [target, label]] as const).map(([revision, title]) => <section key={revision.id}>
      <h3>{title}</h3><VersionLabel revision={revision} />
      <dl>
        <dt>产品名称</dt><dd lang="en">{revision.content.name}</dd>
        <dt>产品简介</dt><dd lang="en">{revision.content.summary}</dd>
        <dt>主图</dt><dd><VersionImage image={revision.content.image} imageAlt={revision.content.imageAlt} /><p>{revision.content.imageAlt}</p></dd>
      </dl>
      <details open={JSON.stringify(before.specs) !== JSON.stringify(after.specs)}>
        <summary>技术参数（{revision.content.specs.reduce((count, group) => count + group.rows.length, 0)} 项）</summary>
        {revision.content.specs.map((group) => <div key={group.title} lang="en">
          <p><strong>{group.title}</strong></p><ul>{group.rows.map(({ label, value }) => <li key={label}>{label}：{value}</li>)}</ul>
        </div>)}
      </details>
      <div className={styles.controls}><a href={preview(revision)} target="_blank" rel="noopener">预览此版本（新标签页）</a></div>
    </section>)}</div>
  </>;
}

export function CatalogueWorkbench({ actor, initialState, inventory, localSample }: {
  actor: CatalogueActor;
  initialState: CatalogueState;
  inventory: {sku: string; model: string; editable: boolean}[];
  localSample: boolean;
}) {
  const [state, setState] = useState(initialState);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState<Notice>();
  const [decision, setDecision] = useState<Decision>();
  const [rollbackId, setRollbackId] = useState<string>();
  const [reason, setReason] = useState('');
  const inFlight = useRef(false);
  const canReview = actor.role === 'publisher';
  const { published, draft, submitted, history } = state;
  const target = history.find((revision) => revision.id === rollbackId && revision.id !== published.id);
  const status = submitted ? '待审核' : draft ? '有草稿' : '已发布';
  const blocked = busy || Boolean(notice?.conflict);
  const readOnly = inventory.filter((item) => !item.editable);
  const returnEvent = draft ? state.events.find((entry) => entry.revisionId === draft.id && entry.action === 'reject') : undefined;

  async function run(command: CatalogueCommand) {
    if (inFlight.current || notice?.conflict) return;
    inFlight.current = true;
    setBusy(true);
    setNotice(undefined);
    try {
      const result = await changeCatalogue(command);
      if ('error' in result) setNotice({ type: 'error', text: result.error, conflict: result.conflict });
      else {
        setState(result.state);
        setDirty(false);
        setNotice({ type: 'success', text: success[command.action] });
        setReason('');
        setRollbackId(undefined);
      }
    } catch {
      setNotice({ type: 'error', text: '未收到操作结果。请先刷新核对版本，再继续操作。', conflict: true });
    } finally {
      setDecision(undefined);
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function upload(file: File) {
    if (inFlight.current || notice?.conflict) return;
    if (file.size > CATALOGUE_MAX_IMAGE_BYTES || !['image/jpeg','image/png','image/webp'].includes(file.type)) {
      setNotice({ type: 'error', text: '请选择 2 MB 以内的 JPG、PNG 或 WebP 文件。' });
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setNotice(undefined);
    try {
      const response = await fetch('/admin/catalogue/upload', { method: 'POST', headers: { 'Content-Type': file.type }, body: file });
      const result = await response.json();
      if (!response.ok || typeof result.image !== 'string') {
        setNotice({ type: 'error', text: result.error ?? '无法上传图片，请重试。' });
        return;
      }
      setNotice({ type: 'success', text: '主图已上传。填写替代文字后保存草稿。' });
      return result.image as string;
    } catch {
      setNotice({ type: 'error', text: '无法上传图片，请检查连接后重试。' });
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  const decisionTitle = decision === 'publish' ? '批准并发布此版本' : decision === 'reject' ? '退回待审版本' : decision === 'rollback' ? '确认回滚发布' : '丢弃未保存的修改？';

  function confirm() {
    const expectedHead = state.head;
    if (decision === 'publish' && submitted) void run({ action: 'publish', expectedHead, expectedSubmission: submitted.id });
    if (decision === 'reject' && submitted && reason.trim()) void run({ action: 'reject', expectedHead, expectedSubmission: submitted.id, reason });
    if (decision === 'rollback' && target) void run({ action: 'rollback', expectedHead, revisionId: target.id });
    if (decision === 'reload') window.location.reload();
  }

  return <div lang="zh-CN" className={styles.workbench}>
    <header className={styles.heading}>
      <div><h1>产品目录管理</h1><p>液位系列试迁 · 仅发布负责人可以批准发布。</p></div>
      <div className={styles.identity}><span>{actor.label}</span><Tag>{canReview ? '发布负责人' : '内容编辑'}</Tag>
        <form action={signOutCatalogueAction}><Button htmlType="submit" disabled={busy} onClick={(event) => {
          if (dirty && !window.confirm('还有未保存的修改。确定要退出产品目录吗？')) event.preventDefault();
        }}>退出产品目录</Button></form>
      </div>
    </header>
    <div className={styles.grid}>
      <aside className={styles.inventory} aria-labelledby="trial-inventory">
        <h2 id="trial-inventory">液位系列 · {inventory.length} 款</h2>
        <ul>{inventory.filter((item) => item.editable).map((item) => <li className={styles.active} key={item.sku}><strong>{item.model}</strong><span>试点</span></li>)}</ul>
        <details><summary>查看其他 {readOnly.length} 款（只读导入）</summary>
          <ul>{readOnly.map((item) => <li key={item.sku}><span>{item.model}</span><span>只读</span></li>)}</ul>
        </details>
      </aside>
      <section className={styles.sheet} aria-labelledby="catalogue-product">
        <div className={styles.row}>
          <div><h2 id="catalogue-product">HWS10 <span lang="en">{published.content.name}</span></h2><p>当前发布 <VersionLabel revision={published} /></p></div>
          <Tag color={submitted ? 'gold' : draft ? 'blue' : 'green'}>{status}</Tag>
        </div>
        <div className={styles.controls}>
          <a href={publicPath} target="_blank" rel="noopener">查看公开产品页（新标签页）</a>
          {localSample && <a href="/preview/hws10" target="_blank" rel="noopener">查看本地设计样板（新标签页）</a>}
          <Button disabled={busy} onClick={() => dirty ? setDecision('reload') : window.location.reload()}>刷新状态</Button>
        </div>
        {notice && <Alert className={styles.notice} type={notice.type} showIcon title={notice.text} />}
        {submitted ? <section className={styles.panel} aria-label="待审核版本">
          <Alert showIcon type="info" title="待审核，编辑已锁定" description={canReview
            ? '请核对待审版本。如需编辑，先退回草稿，修改后再提交审核。'
            : '负责人发布或退回此版本后，你可以继续编辑。'} />
          <div className={styles.controls}><VersionLabel revision={submitted} /><a href={preview(submitted)} target="_blank" rel="noopener">预览待审版本（新标签页）</a></div>
          {canReview && <>
            <Comparison key={submitted.id} current={published} target={submitted} label="本次送审" />
            <div className={styles.controls}>
              <Button type="primary" disabled={blocked} onClick={() => setDecision('publish')}>批准并发布</Button>
              <Button disabled={blocked} onClick={() => setDecision('reject')}>退回修改</Button>
            </div>
          </>}
        </section> : <>
          <section className={styles.panel} aria-label="草稿状态">
            <h2>编辑内容</h2>
            <p className={styles.help} role="status">{dirty ? '有未保存的修改。保存后才能预览最新内容和提交审核。' : draft ? '草稿已保存，尚未对外发布。' : '还没有草稿。首次保存后可私下预览。'}</p>
            {returnEvent && <Alert className={styles.notice} type="warning" showIcon title="负责人已退回此草稿" description={returnEvent.reason} />}
            {draft && <div className={styles.controls}>
              <a href={preview(draft)} target="_blank" rel="noopener">预览已保存草稿（新标签页）</a>
              <Button disabled={dirty || blocked} onClick={() => run({ action: 'submit', expectedHead: state.head })}>提交审核</Button>
            </div>}
          </section>
          <CatalogueEditor key={(draft ?? published).id} content={(draft ?? published).content} locked={blocked} onDirty={setDirty}
            onSave={(content: CatalogueContent) => run({ action: 'save', expectedHead: state.head, content })} onUpload={upload} />
        </>}
        {canReview && <section className={styles.panel} aria-labelledby="rollback-title">
            <h2 id="rollback-title">历史发布与回滚</h2>
          <p className={styles.help}>{submitted ? '请先处理待审版本，再回滚。' : history.length <= 1 ? '暂无可恢复的历史版本。' : dirty ? '请先保存当前修改，再回滚公开版本。' : '回滚会立即更新前台，不会覆盖已保存的草稿。'}</p>
          {!submitted && history.length > 1 && <>
            <div className={styles.controls}>
              <Select className={styles.versionSelect} aria-label="选择历史版本" placeholder="选择历史版本" virtual={false} value={rollbackId} disabled={blocked || dirty} onChange={setRollbackId}
                options={history.filter((entry) => entry.id !== published.id).map((entry) => ({ value: entry.id, label: `${short(entry.id)} · ${timeLabel(entry.createdAt)}` }))} />
              <Button danger disabled={!target || blocked || dirty} onClick={() => setDecision('rollback')}>回滚到此版本</Button>
            </div>
            {target && <Comparison key={target.id} current={published} target={target} label="回滚目标" />}
          </>}
        </section>}
        <details className={styles.panel}>
          <summary>操作记录（{state.events.length}）</summary>
          <ol className={styles.history}>{state.events.map((entry) => <li key={entry.id}>
            <strong>{actions[entry.action]}</strong> · {entry.actor.label} · <time dateTime={entry.createdAt}>{timeLabel(entry.createdAt)}</time>
            {entry.revisionId && <p>版本 <code>{short(entry.revisionId)}</code></p>}{entry.reason && <p>退回原因：{entry.reason}</p>}
          </li>)}</ol>
        </details>
      </section>
    </div>
    <Modal title={decisionTitle} open={Boolean(decision)} onCancel={() => { if (!busy) setDecision(undefined); }} onOk={confirm} cancelText="取消"
      okText={decision === 'publish' ? '确认发布' : decision === 'reject' ? '确认退回' : decision === 'rollback' ? '确认回滚' : '刷新最新状态'} confirmLoading={busy}
      okButtonProps={{ disabled: (decision === 'reject' && !reason.trim()) || (decision !== 'reload' && blocked), danger: decision === 'rollback' }}>
      {decision === 'publish' && submitted && <p>确认将待审版本 <code>{short(submitted.id)}</code> 发布到公开产品页。</p>}
      {decision === 'rollback' && target && <p>将公开产品页恢复到 <code>{short(target.id)}</code>。本次操作会写入记录。</p>}
      {decision === 'reject' && <label>退回原因<Input.TextArea value={reason} maxLength={500} rows={3} onChange={(event) => setReason(event.target.value)} /></label>}
      {decision === 'reload' && <p>刷新后将打开最新版本。尚未保存的修改不会保留。</p>}
    </Modal>
  </div>;
}
