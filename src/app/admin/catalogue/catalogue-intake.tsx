'use client';

import { Button, Form, Input, Upload } from 'antd';
import Image from 'next/image';
import { CATALOGUE_MAX_IMAGE_BYTES, privateCatalogueImage, type CatalogueContent } from '@/lib/catalogue/types';
import styles from './workbench.module.css';

const drawing = '/images/products/hws10-float-level-switch.jpg';
export const drawingAlt = 'Manufacturer’s catalogue drawing of the HWS10 flange-mounted configuration';
const required = [{ required: true, whitespace: true, message: '请填写此项。' }];

export function VersionImage({ image, imageAlt }: Pick<CatalogueContent, 'image' | 'imageAlt'>) {
  return <div className={styles.image}><Image src={privateCatalogueImage(image)} alt={imageAlt} unoptimized={image !== drawing} fill sizes="180px" /></div>;
}

export function CatalogueEditor({ content, locked, onDirty, onSave, onUpload }: {
  content: CatalogueContent;
  locked: boolean;
  onDirty: (value: boolean) => void;
  onSave: (value: CatalogueContent) => void;
  onUpload: (file: File) => Promise<string | undefined>;
}) {
  const [form] = Form.useForm<CatalogueContent>();
  const image = Form.useWatch('image', form) ?? content.image;
  const imageAlt = Form.useWatch('imageAlt', form) ?? content.imageAlt;
  function selectImage(next: string, alt: string) {
    form.setFieldsValue({ image: next, imageAlt: alt });
    onDirty(true);
  }

  return <Form<CatalogueContent> name="catalogue" form={form} layout="vertical" requiredMark={false} initialValues={content} disabled={locked}
    onValuesChange={() => onDirty(true)} onFinish={onSave}>
    <section className={styles.block} aria-labelledby="editor-copy">
      <h3 id="editor-copy">基本信息</h3>
      <p className={styles.help}>P0 编辑英文目录内容；型号、链接及其他语言的翻译不在本次编辑范围。</p>
      <Form.Item name="name" label="产品名称" rules={required}><Input maxLength={120} /></Form.Item>
      <Form.Item name="summary" label="产品简介" rules={required}><Input.TextArea rows={4} maxLength={450} showCount /></Form.Item>
    </section>
    <section className={styles.block} aria-labelledby="editor-image">
      <h3 id="editor-image">主图</h3>
      <div className={styles.imageControls}>
        <VersionImage image={image} imageAlt={imageAlt} />
        <div className={styles.imageFields}>
          <Form.Item name="image" hidden><Input /></Form.Item>
          <Form.Item name="imageAlt" label="图片替代文字" rules={required}><Input maxLength={220} /></Form.Item>
          <div className={styles.controls}>
            <Upload accept="image/jpeg,image/png,image/webp" showUploadList={false} disabled={locked} beforeUpload={async (file) => {
              const next = await onUpload(file);
              if (next) selectImage(next, '');
              return Upload.LIST_IGNORE;
            }}><Button htmlType="button">上传主图</Button></Upload>
            {image !== drawing && <Button htmlType="button" onClick={() => selectImage(drawing, drawingAlt)}>使用原目录图</Button>}
          </div>
          <p className={styles.help}>JPG、PNG 或 WebP，最大 {CATALOGUE_MAX_IMAGE_BYTES / (1024 ** 2)} MB。新图通过审核发布前不可公开访问。</p>
        </div>
      </div>
    </section>
    <section className={styles.block} aria-labelledby="editor-specs">
      <h3 id="editor-specs">技术参数</h3>
      <p className={styles.help}>按技术资料填写参数名称、数值与单位。每组的参数名不重复。</p>
      <Form.List name="specs">{(groups, { add, remove }) => <>
        {groups.map((group, groupIndex) => <fieldset className={styles.group} key={group.key}>
          <legend>参数组 {groupIndex + 1}</legend>
          <div className={styles.groupHeader}>
            <Form.Item name={[group.name, 'title']} label="组标题" rules={required}><Input maxLength={100} /></Form.Item>
            <Button htmlType="button" disabled={locked || groups.length === 1} onClick={() => remove(group.name)}>移除参数组</Button>
          </div>
          <Form.List name={[group.name, 'rows']}>{(rows, rowOps) => <>
            {rows.map((row, rowIndex) => <div className={styles.specRow} key={row.key}>
              <Form.Item name={[row.name, 'label']} label={`参数 ${rowIndex + 1} 名称`} rules={required}><Input maxLength={120} /></Form.Item>
              <Form.Item name={[row.name, 'value']} label={`参数 ${rowIndex + 1} 数值`} rules={required}><Input maxLength={500} /></Form.Item>
              <Button htmlType="button" aria-label={`移除参数 ${rowIndex + 1}`} disabled={locked || rows.length === 1} onClick={() => rowOps.remove(row.name)}>移除</Button>
            </div>)}
            <Button htmlType="button" disabled={locked || rows.length >= 20} onClick={() => rowOps.add({ label: '', value: '' })}>添加参数</Button>
          </>}</Form.List>
        </fieldset>)}
        <Button htmlType="button" disabled={locked || groups.length >= 10} onClick={() => add({ title: '', rows: [{ label: '', value: '' }] })}>添加参数组</Button>
      </>}</Form.List>
    </section>
    <div className={styles.save}><Button type="primary" htmlType="submit">保存草稿</Button></div>
  </Form>;
}
