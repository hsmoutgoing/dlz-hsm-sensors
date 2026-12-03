'use client';

import { Button, Form, Input, Select } from 'antd';
import type { CategorySlug, Product, SpecRow } from '@/lib/content-types';

type Intake = Pick<Product, 'model' | 'name' | 'slug' | 'category' | 'summary' | 'intro' | 'image'> & {
  revision: string; highlights: string; specs: SpecRow[];
};
const required = [{ required: true, whitespace: true, message: 'Enter a value from the approved datasheet.' }];

export function CatalogueIntake({ families, slugs }: { families: {value: CategorySlug; label: string}[]; slugs: string[] }) {
  function download(values: Intake) {
    const { revision, highlights, specs, ...fields } = values;
    const product: Product = { ...fields, highlights: highlights.split('\n').map(s => s.trim()).filter(Boolean), specs: [{ title: 'Technical specifications', rows: specs }] };
    const url = URL.createObjectURL(new Blob([JSON.stringify({ datasheetRevision: revision, product }, null, 2)], {type: 'application/json'}));
    const a = document.createElement('a');
    a.href = url; a.download = `${product.slug}.draft.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <Form<Intake> layout="vertical" initialValues={{specs:[{}]}} onFinish={download}>
    <div className="grid gap-x-5 sm:grid-cols-2">
      <Form.Item name="model" label="Printed model code" rules={required}><Input maxLength={60} /></Form.Item>
      <Form.Item name="category" label="Catalogue family" rules={[{required:true}]}><Select options={families} /></Form.Item>
      <Form.Item name="name" label="Product name" rules={required}><Input /></Form.Item>
      <Form.Item name="slug" label="URL slug" rules={[...required, {pattern:/^[a-z0-9]+(-[a-z0-9]+)*$/, message:'Use lowercase words separated by hyphens.'}, {validator:(_, v) => slugs.includes(v) ? Promise.reject(new Error('Already used by a published model.')) : Promise.resolve()}]}><Input /></Form.Item>
    </div>
    <Form.Item name="revision" label="Datasheet reference and revision" rules={required}><Input /></Form.Item>
    <Form.Item name="image" label="Approved photo path" extra="Place the matching photo under public/images/products before publishing." rules={[...required, {pattern:/^\/images\/products\/[A-Za-z0-9_-]+\.(?:png|jpe?g|webp)$/i, message:'Use /images/products/filename.jpg, .png or .webp.'}]}><Input placeholder="/images/products/model.jpg" /></Form.Item>
    <Form.Item name="summary" label="Catalogue summary" rules={required}><Input.TextArea rows={2} /></Form.Item>
    <Form.Item name="intro" label="Product introduction" rules={required}><Input.TextArea rows={3} /></Form.Item>
    <Form.Item name="highlights" label="Highlights (one per line)" rules={required}><Input.TextArea rows={2} /></Form.Item>
    <Form.List name="specs">{(fields, {add, remove}) => <fieldset className="mb-6 border-t border-ink-200 pt-3">
      <legend className="pr-3 font-semibold">Technical specifications</legend>
      {fields.map(({key, name}) => <div key={key} className="grid gap-x-3 sm:grid-cols-[1fr_1fr_auto] sm:items-center">
        <Form.Item name={[name,'label']} label="Parameter" rules={required}><Input /></Form.Item>
        <Form.Item name={[name,'value']} label="Value with unit" rules={required}><Input /></Form.Item>
        {fields.length > 1 && <Button htmlType="button" onClick={() => remove(name)}>Remove</Button>}
      </div>)}
      <Button htmlType="button" onClick={() => add()}>Add parameter</Button>
    </fieldset>}</Form.List>
    <Button type="primary" htmlType="submit">Download product draft</Button>
  </Form>;
}
