'use client';

import { Alert, Badge, Button, Card, Collapse, Descriptions, Dropdown, Empty, Input, Modal, Segmented, Select, Table, Tag, Timeline, Typography } from 'antd';
import { useId, useRef, useState } from 'react';
import type { CategorySlug } from '@/lib/content-types';
import { catalogueChanges } from '@/lib/catalogue/changes';
import { CATALOGUE_MAX_IMAGE_BYTES, type CatalogueActor, type CatalogueCommand, type CatalogueContent, type CatalogueEntry, type CatalogueEvent, type CatalogueLifecycleAction, type CatalogueRevision, type CatalogueState } from '@/lib/catalogue/types';
import { addCatalogueProduct, changeCatalogue, openCatalogueProduct, refreshCatalogueLibrary } from './actions';
import { CatalogueEditor, VersionImage } from './catalogue-intake';
import { RegisterProductAssistant, useAdminDirty } from '@/components/admin-workspace';
import { AdminHeading } from '@/components/admin-ui';
import { ExternalIcon, MoreIcon, PlusIcon, RefreshIcon, SearchIcon } from '../cms/components/cms-icons';
import desk from '../desk.module.css';
import styles from './workbench.module.css';

const preview = (revision: CatalogueRevision) => `/admin/catalogue/preview/${revision.id}`;
const short = (id: string) => id.slice(0, 8);
const timeLabel = (iso: string) => iso.replace('T', ' ').slice(0, 16) + ' UTC';
const actions: Record<CatalogueEvent['action'], string> = {
  seed: '导入初始版本', create: '新建产品', save: '保存草稿', 'discard-draft': '删除草稿', submit: '提交审核', publish: '批准版本', reject: '退回修改',
  rollback: '恢复历史版本', upload: '上传主图', list: '上架', unlist: '下架', archive: '移至回收站', restore: '从回收站恢复',
};
const visibility: Record<CatalogueEntry['visibility'], { label: string; color?: string }> = {
  listed: { label: '已上架', color: 'green' }, unlisted: { label: '已下架' }, unpublished: { label: '未发布' }, archived: { label: '回收站' },
};
const workflow = { draft: '有草稿', review: '待审核', approved: '已批准' } as const;
function entryFor(state: CatalogueState): CatalogueEntry {
  return { sku: state.sku, model: state.model, category: state.category,
    name: (state.submitted ?? state.draft ?? state.published)?.content.name || state.model,
    visibility: state.archived ? 'archived' : state.listed ? 'listed' : state.published ? 'unlisted' : 'unpublished',
    workflow: state.submitted ? 'review' : state.draft ? 'draft' : 'approved',
  };
}
type Notice = { type: 'success' | 'error'; text: string; conflict?: boolean };
type Decision = 'publish' | 'reject' | 'rollback' | 'discard-draft' | CatalogueLifecycleAction;
const decisionCopy: Record<Exclude<Decision, 'discard-draft'>, [string, string]> = {
  publish: ['批准此版本', '如果此产品已上架，公开页会更新；未上架的产品仍不对外展示。'],
  reject: ['退回待审版本', '退回后，编辑可以继续修改草稿。'],
  rollback: ['恢复历史版本', '恢复所选版本，不覆盖草稿。已上架的产品会立即更新。'],
  list: ['确认上架', '公开页及产品目录将展示当前已批准的版本，不会展示草稿。'],
  unlist: ['确认下架', '产品将从公开目录移除，详情页停止展示。草稿及历史版本仍会保留。'],
  archive: ['移至回收站', '产品将同时下架。版本和资料保留，可从回收站恢复。'],
  restore: ['从回收站恢复', '恢复后仍不公开。需要上架时，由管理员单独操作。'],
};

function VersionLabel({ revision }: {revision: CatalogueRevision}) {
  return <span className={styles.revision}><code>{short(revision.id)}</code> · {revision.actor.label} · <time dateTime={revision.createdAt}>{timeLabel(revision.createdAt)}</time></span>;
}

function Comparison({ current, target, label, language = 'zh' }: {current: CatalogueRevision; target: CatalogueRevision; label: string; language?: 'zh' | 'en'}) {
  const before = current.content;
  const after = target.content;
  const changes = catalogueChanges(before, after);
  return <section className={styles.review} aria-label="变更对比">
    <div className={styles.reviewHeading}>
      <h3>{language === 'en' ? '英文变更对比' : '中文变更对比'}</h3>
      {changes.length > 0 && <span>{changes.length} 处变更</span>}
    </div>
    {changes.length ? <dl className={styles.changeList}>
      {changes.map((change) => {
        const status = change.before === undefined ? '新增' : change.after === undefined ? '移除'
          : change.kind === 'spec-label' || change.kind === 'group-title' ? '改名' : undefined;
        const specEntry = change.kind === 'spec-entry';
        return <div className={styles.changeRow} key={change.key}>
          <dt>{change.group && <span className={styles.changeGroup}>{change.group} / </span>}
            {specEntry ? change.before === undefined ? <ins>{change.label}</ins> : <del>{change.label}</del> : change.label}
            {status && <span className={styles.changeStatus}>（{status}）</span>}</dt>
          <dd className={change.kind === 'summary' ? styles.longValues : styles.changeValues}>
            <div><span className={styles.changeSide}>当前发布</span>
              {change.kind === 'image' && change.before !== undefined ? <VersionImage image={change.before} imageAlt={before.imageAlt} />
                : change.before === undefined ? <span className={styles.changeMissing}>无此项</span>
                  : specEntry ? <span className={styles.entryValue}>{change.before}</span> : <del>{change.before}</del>}
            </div>
            <div><span className={styles.changeSide}>{label}</span>
              {change.kind === 'image' && change.after !== undefined ? <VersionImage image={change.after} imageAlt={after.imageAlt} />
                : change.after === undefined ? <span className={styles.changeMissing}>无此项</span>
                  : specEntry ? <span className={styles.entryValue}>{change.after}</span> : <ins>{change.after}</ins>}
            </div>
          </dd>
        </div>;
      })}
    </dl> : <p className={styles.help}>与当前发布版本相比，没有字段变更。</p>}
    <details className={styles.fullComparison}>
      <summary>查看两个完整版本</summary>
      <div className={styles.comparison}>{([[current, '当前发布'], [target, label]] as const).map(([revision, title]) => <section key={revision.id}>
        <h4>{title}</h4><VersionLabel revision={revision} />
        <dl>
          <dt>产品名称</dt><dd>{revision.content.name}</dd>
          <dt>产品简介</dt><dd>{revision.content.summary}</dd>
          <dt>主图</dt><dd><VersionImage image={revision.content.image} imageAlt={revision.content.imageAlt} /></dd>
          <dt>主图替代文字</dt><dd>{revision.content.imageAlt}</dd>
          <dt>技术参数</dt><dd>{revision.content.specs.map((group) => <div key={group.title}>
            <p><strong>{group.title}</strong></p><ul>{group.rows.map(({ label, value }) => <li key={label}>{label}：{value}</li>)}</ul>
          </div>)}</dd>
        </dl>
        <div className={styles.controls}><a href={preview(revision)} target="_blank" rel="noopener">预览此版本（新标签页）</a></div>
      </section>)}</div>
    </details>
  </section>;
}

export function CatalogueWorkbench({ actor, initialState, initialInventory, categories }: {
  actor: CatalogueActor;
  initialState?: CatalogueState;
  initialInventory: CatalogueEntry[];
  categories: { value: CategorySlug; label: string }[];
}) {
  const [state, setState] = useState(initialState);
  const [inventory, setInventory] = useState(initialInventory);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategorySlug>();
  const [filter, setFilter] = useState<CatalogueEntry['visibility']>();
  const [draftsOnly, setDraftsOnly] = useState(false);
  const pageSize = 8;
  const [page, setPage] = useState(() => {
    const index = initialInventory.filter(item => item.visibility !== 'archived').findIndex(item => item.sku === initialState?.sku);
    return Math.max(1, Math.floor(index / pageSize) + 1);
  });
  const editorFormId = useId();
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  useAdminDirty(dirty);
  const [notice, setNotice] = useState<Notice>();
  const [decision, setDecision] = useState<Decision>();
  const [discardTarget, setDiscardTarget] = useState<{ sku: string; head: string; id: string }>();
  const [rollbackId, setRollbackId] = useState<string>();
  const [reason, setReason] = useState('');
  const [adding, setAdding] = useState(false);
  const [newModel, setNewModel] = useState('');
  const [newCategory, setNewCategory] = useState<CategorySlug>();
  const [addError, setAddError] = useState('');
  const selected = useRef(initialState?.sku);
  const dirtyRef = useRef(false);
  const inFlight = useRef(false);
  const canReview = actor.role === 'publisher';
  const { published, draft, submitted, history = [] } = state ?? {};
  const target = history.find(revision => revision.id === rollbackId && revision.id !== published?.id);
  const active = state && entryFor(state);
  const version = draft ?? published;
  const blocked = busy || Boolean(notice?.conflict);
  const returnEvent = draft && state?.events.find(entry => entry.revisionId === draft.id && entry.action === 'reject');
  const needle = query.trim().toLowerCase();
  const drafts = inventory.filter(entry => entry.workflow === 'draft' && entry.visibility !== 'archived');
  const visible = (draftsOnly ? drafts : inventory).filter(entry => (!category || entry.category === category)
    && (draftsOnly || (filter ? entry.visibility === filter : entry.visibility !== 'archived'))
    && (!needle || `${entry.model} ${entry.name}`.toLowerCase().includes(needle)));
  const discardIsCurrent = discardTarget && state?.sku === discardTarget.sku && state.head === discardTarget.head
    && draft?.id === discardTarget.id && !state.archived && !dirty;
  const modalCopy = decision === 'discard-draft' ? ['删除草稿', !discardIsCurrent
    ? '草稿已变化。请关闭此窗口，核对最新版本后再删除。' : published
    ? `将移除 ${state?.model} 的当前草稿。已批准的内容和上下架状态不受影响。`
    : `${state?.model} 尚未有已批准版本。删除后，产品和草稿将移入回收站，可由管理员恢复。`]
    : decision && decisionCopy[decision];

  function setEdited(value: boolean) { dirtyRef.current = value; setDirty(value); }
  function updateEntry(next: CatalogueState) {
    setInventory(previous => [...previous.filter(entry => entry.sku !== next.sku), entryFor(next)]
      .sort((a, b) => a.model.localeCompare(b.model, 'en', { numeric: true })));
  }
  function select(next: CatalogueState) {
    const changedProduct = selected.current !== next.sku;
    setState(next);
    selected.current = next.sku;
    updateEntry(next);
    setEdited(false);
    setNotice(undefined);
    setRollbackId(undefined);
    if (changedProduct) historyUrl(next.sku);
  }
  function historyUrl(sku: string) {
    window.history.replaceState(null, '', `/admin/catalogue?sku=${encodeURIComponent(sku)}`);
  }
  function begin() {
    if (inFlight.current) return false;
    inFlight.current = true;
    setBusy(true);
    return true;
  }
  function end() { inFlight.current = false; setBusy(false); }
  function allowDiscard() { return !dirtyRef.current || window.confirm('此产品还有未保存的修改。确定放弃修改？'); }

  async function open(sku: string) {
    if (!allowDiscard() || !begin()) return;
    try {
      const result = await openCatalogueProduct(sku);
      if ('state' in result) select(result.state);
      else setNotice({ type: 'error', text: result.error });
    } catch { setNotice({ type: 'error', text: '未能打开产品，请重试。' }); }
    finally { end(); }
  }

  async function reloadLibrary() {
    try {
      const result = await refreshCatalogueLibrary();
      if ('inventory' in result) setInventory(result.inventory);
      else return false;
      return true;
    } catch { return false; }
  }

  async function add() {
    if (!newCategory || !newModel.trim() || !begin()) return;
    setAddError('');
    try {
      const result = await addCatalogueProduct({ model: newModel, category: newCategory });
      if ('error' in result) { setAddError(result.error); return; }
      select(result.state);
      setAdding(false);
      setNewModel('');
      setNewCategory(undefined);
      setFilter(undefined);
      setCategory(undefined);
      setQuery('');
      setNotice({ type: 'success', text: '已创建未发布产品。填写内容后保存草稿。' });
    } catch { setAddError('未收到结果。请先刷新产品库，检查是否已创建此型号。'); }
    finally { end(); }
  }

  async function run(command: CatalogueCommand) {
    if (!state || notice?.conflict || !begin()) return;
    const sku = state.sku;
    setNotice(undefined);
    try {
      const result = await changeCatalogue({ ...command, sku });
      if ('error' in result) setNotice({ type: 'error', text: result.error, conflict: result.conflict });
      else {
        select(result.state);
        setNotice({ type: 'success', text: command.action === 'publish' && !result.state.listed
          ? '版本已批准，产品尚未上架。' : command.action === 'discard-draft'
            ? result.state.archived ? '草稿已移入回收站。' : '草稿已删除，当前批准版本未变。'
            : `已完成：${actions[command.action]}。` });
        setReason('');
      }
    } catch {
      setNotice({ type: 'error', text: '未收到操作结果。请先刷新并核对版本。', conflict: true });
    } finally {
      setDecision(undefined);
      end();
    }
  }

  async function upload(file: File) {
    if (!state || notice?.conflict || !begin()) return;
    try {
      if (file.size > CATALOGUE_MAX_IMAGE_BYTES || !['image/jpeg','image/png','image/webp'].includes(file.type)) {
        setNotice({ type: 'error', text: '请选择 2 MB 以内的 JPG、PNG 或 WebP 文件。' });
        return;
      }
      const response = await fetch(`/admin/catalogue/upload?sku=${encodeURIComponent(state.sku)}`,
        { method: 'POST', headers: { 'Content-Type': file.type }, body: file });
      const result = await response.json();
      if (!response.ok || typeof result.image !== 'string') {
        setNotice({ type: 'error', text: result.error ?? '无法上传图片，请重试。' });
        return;
      }
      setNotice({ type: 'success', text: '主图已上传。填写替代文字后保存草稿。' });
      return result.image as string;
    } catch { setNotice({ type: 'error', text: '无法上传图片，请检查连接后重试。' }); }
    finally { end(); }
  }

  function confirm() {
    if (!state || !decision) return;
    const expectedHead = state.head;
    if (decision === 'publish' || decision === 'reject') {
      if (submitted && (decision !== 'reject' || reason.trim())) void run(decision === 'reject'
        ? { action: decision, expectedHead, expectedSubmission: submitted.id, reason }
        : { action: decision, expectedHead, expectedSubmission: submitted.id });
    } else if (decision === 'rollback') {
      if (target) void run({ action: decision, expectedHead, revisionId: target.id });
    } else if (decision === 'discard-draft') {
      if (discardIsCurrent && discardTarget) void run({ action: decision, expectedHead: discardTarget.head, expectedDraft: discardTarget.id });
    } else void run({ action: decision, expectedHead });
  }

  return <div lang="zh-CN" className={styles.workbench}>
    <AdminHeading title="产品库" extra={<Button type="primary" icon={<PlusIcon size={16} />} disabled={busy}
      onClick={() => { if (allowDiscard()) { setAddError(''); setAdding(true); } }}>新建产品</Button>} />
    <div className={styles.grid}>
      <Card className={styles.inventory} aria-label="产品列表">
        <Segmented block aria-label="产品列表视图" value={draftsOnly ? 'drafts' : 'all'} onChange={value => { setDraftsOnly(value === 'drafts'); setPage(1); }}
          options={[{ value: 'all', label: '全部产品' }, { value: 'drafts', label: `草稿箱（${drafts.length}）` }]} />
        <div className={styles.filters}>
          <Input prefix={<SearchIcon size={16} />} aria-label="搜索型号或名称" placeholder="搜索型号或名称" value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} allowClear />
          <Select aria-label="产品分类" placeholder="所有分类" value={category} onChange={value => { setCategory(value); setPage(1); }} options={categories} allowClear />
          {!draftsOnly && <Select aria-label="上下架状态" placeholder="上架状态" value={filter} onChange={value => { setFilter(value); setPage(1); }} allowClear
            options={Object.entries(visibility).map(([value, { label }]) => ({ value, label }))} />}
        </div>
        <div className={styles.inventoryMeta}><span>{visible.length} {draftsOnly ? '份草稿' : '款产品'}</span><Button type="text" size="small" icon={<RefreshIcon size={14} />} onClick={async () => {
          if (!await reloadLibrary()) setNotice({ type: 'error', text: '无法刷新产品列表，请重试。' });
        }}>刷新</Button></div>
        <Table<CatalogueEntry> key={draftsOnly ? 'drafts' : 'all'} showHeader={false} size="small" className={`${styles.productList} ${desk.pageChange}`} tableLayout="fixed" rowKey="sku" dataSource={visible}
          rowClassName={item => item.sku === active?.sku ? styles.activeProductRow : ''}
          pagination={{ current: Math.min(page, Math.max(1, Math.ceil(visible.length / pageSize))), onChange: setPage,
            pageSize, simple: true, hideOnSinglePage: true, showSizeChanger: false, size: 'small' }}
          locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={draftsOnly
            ? drafts.length ? '没有符合条件的草稿。可以清除筛选。' : '暂无已保存的草稿。保存或新建产品后，草稿会显示在这里。'
            : '没有符合条件的产品。可以清除筛选或新建产品。'} /> }}
          columns={[
            { title: '型号 / 名称', key: 'model', render: (_, item) => <>
              <Button type="link" size="small" aria-current={active?.sku === item.sku ? 'true' : undefined} disabled={busy}
                onClick={() => { if (active?.sku !== item.sku || notice?.conflict) void open(item.sku); }}>{item.model}</Button>
              {item.name !== item.model && <Typography.Text type="secondary" className={styles.productName}>{item.name}</Typography.Text>}
            </> },
            { title: '状态', key: 'status', width: 86, render: (_, item) => <div className={styles.rowStatus}>
              <Badge status={item.visibility === 'listed' ? 'success' : 'default'} text={visibility[item.visibility].label} />
              {item.workflow !== 'approved' && <Tag color={item.workflow === 'review' ? 'gold' : 'blue'}>{workflow[item.workflow]}</Tag>}
            </div> },
          ]} />
      </Card>
      <Card key={state?.sku} className={`${styles.sheet} ${desk.pageChange}`} aria-labelledby="catalogue-product">
        {state && active ? <>
          <div className={styles.row}>
            <div className={styles.productHeading}>
              <div className={styles.badges}>
                <h2 id="catalogue-product">{state.model} {active.name !== state.model && <span>{active.name}</span>}</h2>
                <Tag color={visibility[active.visibility].color}>{visibility[active.visibility].label}</Tag>
                <Tag color={submitted ? 'gold' : draft ? 'blue' : undefined}>{workflow[active.workflow]}</Tag>
              </div>
              <p>{categories.find(option => option.value === state.category)?.label} · {published ? <>批准版本 <VersionLabel revision={published} /></> : '暂无批准版本'}</p>
            </div>
            <div className={styles.productActions}>
              {state.listed && <Button type="text" href={`/products/${state.category}/${state.sku}`} target="_blank" rel="noopener" icon={<ExternalIcon size={15} />}>公开页</Button>}
              <Dropdown trigger={['click']} disabled={busy} menu={{ items: [
                { key: 'refresh', label: '刷新状态', icon: <RefreshIcon size={14} />, onClick: () => void open(state.sku) },
                ...(canReview ? state.archived ? [
                  { key: 'restore', label: '恢复产品', disabled: blocked, onClick: () => setDecision('restore') },
                ] : [
                  { key: 'listing', label: state.listed ? '下架' : '上架', disabled: blocked || dirty || (!state.listed && !published), onClick: () => setDecision(state.listed ? 'unlist' : 'list') },
                  { key: 'archive', label: '移至回收站', danger: true, disabled: blocked || dirty || Boolean(submitted), onClick: () => setDecision('archive') },
                ] : []),
              ] }}>
                <Button icon={<MoreIcon />} aria-label="更多产品操作" title="更多产品操作" />
              </Dropdown>
            </div>
          </div>
          {notice && <Alert className={styles.notice} type={notice.type} showIcon title={notice.text} />}
          {state.archived ? <Alert className={styles.notice} showIcon title="此产品在回收站，无法编辑或公开访问。" /> : submitted
            ? <section className={styles.panel} aria-label="待审核版本">
              <Alert showIcon type="info" title="待审核，编辑已锁定" description={canReview ? '请核对待审版本。如需修改，先退回草稿。' : '管理员批准或退回后，可以继续编辑。'} />
              <div className={styles.controls}><VersionLabel revision={submitted} /><a href={preview(submitted)} target="_blank" rel="noopener">预览待审版本</a></div>
              {canReview && <>
                {published && <Comparison key={submitted.id} current={published} target={submitted} label="本次送审" />}
                {published?.content.english && submitted.content.english && catalogueChanges(published.content.english, submitted.content.english).length > 0 &&
                  <Comparison current={{ ...published, content: published.content.english }} target={{ ...submitted, content: submitted.content.english }} label="本次送审" language="en" />}
                {!published?.content.english && submitted.content.english && <details className={styles.fullComparison}><summary>核对英文内容</summary>
                  <p><strong>{submitted.content.english.name}</strong></p><p>{submitted.content.english.summary}</p>
                  <p>主图替代文字：{submitted.content.english.imageAlt}</p>
                  {submitted.content.english.specs.map(group => <div key={group.title}><strong>{group.title}</strong>
                    <ul>{group.rows.map(row => <li key={row.label}>{row.label}：{row.value}</li>)}</ul></div>)}
                </details>}
                <div className={styles.controls}>
                  <Button type="primary" disabled={blocked} onClick={() => setDecision('publish')}>{state.listed ? '批准并更新公开页' : '批准版本'}</Button>
                  <Button disabled={blocked} onClick={() => setDecision('reject')}>退回修改</Button>
                </div>
              </>}
            </section> : version && <>
              <section className={styles.panel} aria-label="草稿状态">
                <div className={styles.editorHeading}>
                  <div><h2>编辑内容</h2>
                    <span role="status" className={styles.help}>{dirty ? '有未保存的修改' : draft ? '草稿已保存，未对外展示' : '修改仅保存为草稿'}</span>
                  </div>
                  <Button type="primary" htmlType="submit" form={editorFormId} disabled={blocked}>保存草稿</Button>
                </div>
                {returnEvent && <Alert className={styles.notice} type="warning" showIcon title="管理员已退回此草稿" description={returnEvent.reason} />}
                {draft && <div className={styles.controls}>
                  <a href={preview(draft)} target="_blank" rel="noopener">预览已保存草稿</a>
                  <Button disabled={dirty || blocked} onClick={() => void run({ action: 'submit', expectedHead: state.head })}>提交审核</Button>
                  <Button danger disabled={dirty || blocked} onClick={() => {
                    setDiscardTarget({ sku: state.sku, head: state.head, id: draft.id });
                    setDecision('discard-draft');
                  }}>删除草稿</Button>
                </div>}
              </section>
              <CatalogueEditor key={`${state.sku}:${version.id}:${state.head}`} formId={editorFormId} content={version.content} english={version.content.english}
                original={state.imported ? state.history.find(item => item.actor.id === 'catalogue-seed')?.content : undefined}
                editEnglish locked={blocked} onDirty={setEdited} onUpload={upload}
                onSave={(content: CatalogueContent, english) => void run({ action: 'save', expectedHead: state.head, content, ...(english && { english }) })} />
            </>}
          {canReview && published && !state.archived && <section className={styles.panel} aria-labelledby="rollback-title">
            <h2 id="rollback-title">历史批准版本</h2>
            <p className={styles.help}>{submitted ? '请先处理待审版本，再恢复历史版本。' : history.length <= 1 ? '暂无其他可恢复版本。' : '恢复不会覆盖草稿。'}</p>
            {!submitted && history.length > 1 && <>
              <div className={styles.controls}>
                <Select className={styles.versionSelect} aria-label="选择历史版本" placeholder="选择历史版本" value={rollbackId} disabled={blocked || dirty} onChange={setRollbackId}
                  options={history.filter(entry => entry.id !== published.id).map(entry => ({ value: entry.id, label: `${short(entry.id)} · ${timeLabel(entry.createdAt)}` }))} />
                <Button disabled={!target || blocked || dirty} onClick={() => setDecision('rollback')}>恢复此版本</Button>
              </div>
              {target && <Comparison key={target.id} current={published} target={target} label="恢复目标" />}
            </>}
          </section>}
          <Collapse className={styles.historyPanel} defaultActiveKey={['sources']} items={[
            ...(state.sources.length ? [{ key: 'sources', label: '内部资料（' + state.sources.length + '）', children: <>
              <Typography.Paragraph type="secondary">原始附件仅后台账号可下载，不随产品上架公开。</Typography.Paragraph>
              <Descriptions size="small" column={1} items={state.sources.map(file => ({ key: file.id,
                label: Math.max(1, Math.ceil(file.bytes / 1024)) + ' KB',
                children: <><a href={`/admin/catalogue/source/${file.id}`}>{file.name}</a> · 草稿 {short(file.revisionId)}</>,
              }))} />
            </> }] : []),
            { key: 'history', label: '操作记录（' + state.events.length + '）', children: <Timeline items={state.events.map(entry => ({
              key: entry.id,
              title: <strong>{actions[entry.action]}</strong>,
              content: <>{entry.actor.label}{entry.actor.source === 'assistant' && '（产品助手）'} · <time dateTime={entry.createdAt}>{timeLabel(entry.createdAt)}</time>
                {entry.revisionId && <p>版本 <Typography.Text code>{short(entry.revisionId)}</Typography.Text></p>}{entry.reason && <p>退回原因：{entry.reason}</p>}</>,
            }))} /> },
          ]} />
        </> : <><h2 id="catalogue-product">尚未选择产品</h2><p className={styles.help}>在产品列表中选择或新建一款产品。</p></>}
      </Card>
    </div>
    <RegisterProductAssistant target={state && { sku: state.sku, model: state.model, head: state.head,
      blockedReason: notice?.conflict ? '请刷新产品状态后再发送。' : state.archived ? '请先从回收站恢复此产品。'
        : submitted ? '待审核期间不能修改草稿。' : dirty ? '请先保存编辑表单中的修改。' : busy ? '请等待当前操作完成。' : '' }}
      onSaved={(sku, saved) => {
        if (!saved) { void reloadLibrary(); return; }
        updateEntry(saved);
        if (selected.current !== sku) return;
        if (dirtyRef.current || inFlight.current) {
          setNotice({ type: 'error', text: '助手已保存新的草稿。当前表单未被替换，请核对后刷新。', conflict: true });
        } else {
          select(saved);
          setNotice({ type: 'success', text: '产品助手已保存草稿，请核对改动。' });
        }
      }} onUncertain={sku => {
        if (!sku) { void reloadLibrary(); return; }
        if (selected.current === sku) setNotice({ type: 'error', text: '请刷新状态，核对草稿后再编辑。', conflict: true });
      }} />
    <Modal title="新建产品" open={adding} onCancel={() => { if (!busy) setAdding(false); }} onOk={add} cancelText="取消" okText="创建草稿"
      confirmLoading={busy} okButtonProps={{ disabled: !newCategory || !newModel.trim() }}>
      <p>新产品不会直接公开。型号将用于生成产品网址，创建后不能修改。</p>
      <div className={styles.createFields}>
        <label htmlFor="new-model">产品型号</label><Input id="new-model" value={newModel} onChange={event => setNewModel(event.target.value)} maxLength={60} />
        <label htmlFor="new-category">产品分类</label><Select id="new-category" aria-label="新建产品分类" value={newCategory} onChange={setNewCategory} options={categories} />
      </div>
      {addError && <Alert showIcon type="error" title={addError} />}
    </Modal>
    <Modal title={modalCopy && modalCopy[0]} open={Boolean(decision)} onCancel={() => { if (!busy) setDecision(undefined); }} onOk={confirm}
      cancelText="取消" okText={decision === 'discard-draft' ? '确认删除' : '确认'} confirmLoading={busy}
      okButtonProps={{ disabled: blocked || (decision === 'reject' && !reason.trim()) || (decision === 'discard-draft' && !discardIsCurrent),
        danger: decision === 'archive' || decision === 'discard-draft' }}>
      {modalCopy && <p>{modalCopy[1]}</p>}
      {decision === 'reject' && <label>退回原因<Input.TextArea value={reason} maxLength={500} rows={3} onChange={event => setReason(event.target.value)} /></label>}
    </Modal>
  </div>;
}
