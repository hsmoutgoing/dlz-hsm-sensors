'use client';

import { Button, Form, Input, Upload } from 'antd';
import Image from 'next/image';
import { CATALOGUE_MAX_IMAGE_BYTES, emptyCatalogueContent, privateCatalogueImage, type CatalogueContent } from '@/lib/catalogue/types';
import styles from './workbench.module.css';

type EditorValues = CatalogueContent & { english?: CatalogueContent };

export function VersionImage({ image, imageAlt }: Pick<CatalogueContent, 'image' | 'imageAlt'>) {
  return <div className={styles.image}>{image
    ? <Image src={privateCatalogueImage(image)} alt={imageAlt} unoptimized fill sizes="180px" />
    : <span>未上传主图</span>}</div>;
}

function Specs({ english, locked }: { english?: boolean; locked: boolean }) {
  const name: ['english', 'specs'] | 'specs' = english ? ['english', 'specs'] : 'specs';
  const form = Form.useFormInstance<EditorValues>();
  const specs: CatalogueContent['specs'] = Form.useWatch(name, { form, preserve: true }) ?? form.getFieldValue(name) ?? [];
  return <Form.List name={name}>{(groups, { add, remove }) => <>
    {groups.map((group, groupIndex) => {
      const offset = specs.slice(0, groupIndex).reduce((count, spec) => count + (spec?.rows?.length ?? 0), 0);
      return <fieldset className={styles.group} key={group.key}>
        <legend>{english ? '英文' : ''}参数组 {groupIndex + 1}</legend>
        <Form.Item name={[group.name, 'id']} hidden><Input type="hidden" /></Form.Item>
        <div className={styles.groupHeader}>
          <Form.Item name={[group.name, 'title']} label="组标题"><Input maxLength={100} /></Form.Item>
          <Button htmlType="button" disabled={locked} onClick={() => remove(group.name)}>移除参数组</Button>
        </div>
        <Form.List name={[group.name, 'rows']}>{(rows, rowOps) => <>
          {rows.map((row, rowIndex) => {
            const number = offset + rowIndex + 1;
            return <div className={styles.specRow} key={row.key}>
              <Form.Item name={[row.name, 'id']} hidden><Input type="hidden" /></Form.Item>
              <Form.Item name={[row.name, 'label']} label={`参数 ${number} 名称`}><Input maxLength={120} /></Form.Item>
              <Form.Item name={[row.name, 'value']} label={`参数 ${number} 数值`}><Input maxLength={500} /></Form.Item>
              <Button htmlType="button" aria-label={`移除参数 ${number}`} disabled={locked || rows.length === 1} onClick={() => rowOps.remove(row.name)}>移除</Button>
            </div>;
          })}
          <Button htmlType="button" disabled={locked || rows.length >= 20} onClick={() => rowOps.add({ label: '', value: '' })}>添加参数</Button>
        </>}</Form.List>
      </fieldset>;
    })}
    <Button htmlType="button" disabled={locked || groups.length >= 10} onClick={() => add({ title: '', rows: [{ label: '', value: '' }] })}>添加{english ? '英文' : ''}参数组</Button>
  </>}</Form.List>;
}

export function CatalogueEditor({ formId, content, english, original, editEnglish, locked, onDirty, onSave, onUpload }: {
  formId: string;
  content: CatalogueContent;
  english?: CatalogueContent;
  original?: { image: string; imageAlt: string };
  editEnglish: boolean;
  locked: boolean;
  onDirty: (value: boolean) => void;
  onSave: (value: CatalogueContent, english?: CatalogueContent) => void;
  onUpload: (file: File) => Promise<string | undefined>;
}) {
  const [form] = Form.useForm<EditorValues>();
  const image = Form.useWatch('image', form) ?? content.image;
  const imageAlt = Form.useWatch('imageAlt', form) ?? content.imageAlt;
  function selectImage(next: string, alt: string) {
    form.setFieldsValue({ image: next, imageAlt: alt });
    onDirty(true);
  }

  return <Form<EditorValues> id={formId} name="catalogue" form={form} layout="vertical" requiredMark={false}
    initialValues={{ ...content, english: editEnglish ? english ?? emptyCatalogueContent : undefined }} disabled={locked}
    onValuesChange={() => onDirty(true)} onFinish={({ english: translation, ...values }) => onSave(
      { ...emptyCatalogueContent, ...values, specs: values.specs ?? [] }, editEnglish && translation && (!english || JSON.stringify(translation) !== JSON.stringify(english))
        ? { ...emptyCatalogueContent, ...translation, image: values.image ?? '', specs: translation.specs ?? [] } : undefined,
    )}>
    <div className={styles.overview}>
      <section className={styles.block} aria-labelledby="editor-copy">
        <h3 id="editor-copy">中文内容</h3>
        {!editEnglish && <p className={styles.help}>发布后更新中文内容，其他语种保留已有文案。主图由各语言共用。</p>}
        <Form.Item name="name" label="产品名称"><Input maxLength={120} /></Form.Item>
        <Form.Item name="summary" label="产品简介"><Input.TextArea rows={4} maxLength={450} showCount /></Form.Item>
      </section>
      <section className={styles.block} aria-labelledby="editor-image">
        <h3 id="editor-image">主图</h3>
        <div className={styles.imageControls}>
          <VersionImage image={image} imageAlt={imageAlt} />
          <div className={styles.imageFields}>
            <Form.Item name="image" hidden><Input /></Form.Item>
            <Form.Item name="imageAlt" label="图片替代文字"><Input maxLength={220} /></Form.Item>
            <div className={styles.controls}>
              <Upload accept="image/jpeg,image/png,image/webp" showUploadList={false} disabled={locked} beforeUpload={async (file) => {
                const next = await onUpload(file);
                if (next) selectImage(next, '');
                return Upload.LIST_IGNORE;
              }}><Button htmlType="button">上传主图</Button></Upload>
              {original && image !== original.image && <Button htmlType="button" onClick={() => selectImage(original.image, original.imageAlt)}>使用原目录图</Button>}
            </div>
            <p className={styles.help}>JPG、PNG 或 WebP，最大 {CATALOGUE_MAX_IMAGE_BYTES / (1024 ** 2)} MB。只有上架版本的主图可公开访问。</p>
          </div>
        </div>
      </section>
    </div>
    <section className={styles.block} aria-labelledby="editor-specs">
      <h3 id="editor-specs">技术参数</h3>
      <p className={styles.help}>按技术资料填写参数名称、数值与单位。同组参数名不得重复。</p>
      <Specs locked={locked} />
    </section>
    {editEnglish && <details className={styles.block}>
      <summary>英文内容</summary>
      <p className={styles.help}>可单独维护英文；不修改时保留原文。新产品须补齐中英文信息才能送审。</p>
      <Form.Item name={['english', 'name']} label="英文名称"><Input maxLength={120} /></Form.Item>
      <Form.Item name={['english', 'summary']} label="英文简介"><Input.TextArea rows={4} maxLength={450} /></Form.Item>
      <Form.Item name={['english', 'imageAlt']} label="英文图片替代文字"><Input maxLength={220} /></Form.Item>
      <Specs english locked={locked} />
    </details>}
  </Form>;
}
