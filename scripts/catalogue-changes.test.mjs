import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createJiti } from 'jiti';

const { catalogueChanges } = await createJiti(import.meta.url).import('../src/lib/catalogue/changes.ts');
const group = (title, rows) => ({ title, rows: rows.map(([label, value]) => ({ label, value })) });
const base = {
  name: '杆式浮球液位开关',
  summary: '液位检测。',
  image: '/images/products/hws10-float-level-switch.jpg',
  imageAlt: '安装图',
  specs: [group('测量', [['开关点', '4'], ['过载能力', '125%']]), group('电气', [['输出', '继电器']])],
};
const rows = changes => changes.map(({ group, label, before, after }) => [group, label, before, after]);

test('shows actual changed fields with specs first and omits unchanged values', () => {
  const draft = {
    ...base,
    name: '浮球液位开关',
    specs: [group('测量', [['开关点', '4'], ['过载能力', '130%']]), base.specs[1]],
  };
  assert.deepEqual(rows(catalogueChanges(base, draft)), [
    ['测量', '过载能力', '125%', '130%'],
    [undefined, '产品名称', base.name, draft.name],
  ]);
  assert.deepEqual(rows(catalogueChanges(draft, base)), [
    ['测量', '过载能力', '130%', '125%'],
    [undefined, '产品名称', draft.name, base.name],
  ]);
  assert.deepEqual(catalogueChanges(base, structuredClone(base)), []);
});

test('distinguishes added and removed specs by group, not row index or value', () => {
  const draft = { ...base, specs: [
    group('测量', [['检测点', '4'], ['过载能力', '125%']]),
    group('机械', [['输出', '继电器']]),
  ] };
  const changes = catalogueChanges(base, draft);
  assert.deepEqual(rows(changes), [
    ['测量', '检测点', undefined, '4'], ['测量', '开关点', '4', undefined],
    [undefined, '参数组名称', undefined, '机械'], ['机械', '输出', undefined, '继电器'],
    [undefined, '参数组名称', '电气', undefined], ['电气', '输出', '继电器', undefined],
  ]);
  assert.deepEqual(changes.map(({ kind }) => kind), ['spec-entry', 'spec-entry', 'group-title', 'spec-entry', 'group-title', 'spec-entry']);
});

test('recognizes a group and parameter rename by ID without highlighting an unchanged value', () => {
  const before = { ...base, specs: [{ id: 'mechanical', title: '机械参数', rows: [{ id: 'mounting', label: '安装', value: '法兰或螺纹' }] }] };
  const after = structuredClone(before);
  after.specs[0].title = '安装参数';
  after.specs[0].rows[0].label = '安装方式';
  assert.deepEqual(rows(catalogueChanges(before, after)), [
    [undefined, '参数组名称', '机械参数', '安装参数'],
    ['安装参数', '参数名称', '安装', '安装方式'],
  ]);
  assert.deepEqual(rows(catalogueChanges(after, before)), [
    [undefined, '参数组名称', '安装参数', '机械参数'],
    ['机械参数', '参数名称', '安装方式', '安装'],
  ]);
  after.specs[0].rows[0].value = '螺纹';
  assert.deepEqual(rows(catalogueChanges(before, after)).at(-1), ['安装参数', '安装方式', '法兰或螺纹', '螺纹']);
  after.specs[0].rows[0] = { ...before.specs[0].rows[0], id: 'new-mounting' };
  assert.deepEqual(catalogueChanges(before, after).slice(1).map(({ kind }) => kind), ['spec-entry', 'spec-entry']);
});

test('reports relative order changes separately, without marking unchanged values as edits', () => {
  const draft = { ...base, specs: [base.specs[1], { ...base.specs[0], rows: [...base.specs[0].rows].reverse() }] };
  assert.deepEqual(rows(catalogueChanges(base, draft)), [
    ['测量', '参数顺序', '1. 开关点\n2. 过载能力', '1. 过载能力\n2. 开关点'],
    [undefined, '参数分组顺序', '1. 测量\n2. 电气', '1. 电气\n2. 测量'],
  ]);
});

test('treats main image and accessibility description as separate fields', () => {
  const draft = { ...base, image: '/catalogue-image/testing' };
  assert.deepEqual(catalogueChanges(base, draft).map(({ label, kind }) => [label, kind]), [['主图', 'image']]);
  assert.deepEqual(rows(catalogueChanges(base, { ...base, imageAlt: '侧视图' })), [
    [undefined, '主图替代文字', '安装图', '侧视图'],
  ]);
});
