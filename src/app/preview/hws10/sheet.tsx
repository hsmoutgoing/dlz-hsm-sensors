'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { Product } from '@/lib/content-types';
import type { ProductView } from '@/lib/product-media';
import type { ViewerHandle } from '@/components/product-viewer-scene';
import { ProductViewer } from '@/components/product-viewer';
import { FilmPlayer } from '@/components/catalogue-film';
import { catalogueFilm } from '@/lib/product-media';
import poster from './assets/hws10-exterior.webp';
import s from './sample.module.css';

const modelView: ProductView = {kind:'model',src:'/media/preview/hws10.glb',description:'Exterior study from the HWS10 catalogue drawing.',revision:'Local study'};
const reedView: ProductView = {kind:'reed-switch'};
const studyModes = ['Exterior study','Rotate in 3D'] as const;
type Mode = typeof studyModes[number] | 'Catalogue drawing' | 'Product image';
function Studio({image, imageAlt, study}: {image:string; imageAlt:string; study:boolean}) {
  const isDrawing = image === '/images/products/hws10-float-level-switch.jpg';
  const imageMode = isDrawing ? 'Catalogue drawing' : 'Product image';
  const mediaModes: Mode[] = study ? [...studyModes, imageMode] : [imageMode];
  const [mode, setMode] = useState<Mode>(study && isDrawing ? 'Exterior study' : imageMode);
  const [status, setStatus] = useState<'loading'|'ready'|'failed'>('loading');
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<ViewerHandle|null>(null);
  useEffect(() => {
    if (mode !== 'Rotate in 3D' || !host.current) return;
    let live = true; const el = host.current;
    import('@/components/product-viewer-scene').then(({mountViewer}) => {
      if(live) viewer.current = mountViewer(el,modelView, result => {if(live) setStatus(result);});
    }).catch(()=>{if(live) setStatus('failed');});
    return () => {live=false;viewer.current?.dispose();viewer.current=null;};
  },[mode]);
  return <div className={s.studio}>
    <div className={s.stage}>
      {mode==='Rotate in 3D' && <div className={s.canvas} ref={host} aria-hidden="true" />}
      {(mode==='Exterior study' || (mode==='Rotate in 3D' && status!=='ready')) && <Image unoptimized src={poster} alt="Reconstructed HWS10 exterior with a terminal head, flange, guide rod and float; not dimensional CAD" className={s.poster} preload />}
      {mode===imageMode && <Image src={image} alt={imageAlt} unoptimized={!isDrawing} fill sizes="(max-width: 760px) 100vw, 55vw" className={isDrawing ? s.drawing : s.picture} /> }
      {mode==='Rotate in 3D' && <div className={s.orbit}>
        {status==='ready' ? <><button onClick={()=>viewer.current?.turn(-1)}>Turn left</button><button onClick={()=>viewer.current?.reset()}>Reset</button><button onClick={()=>viewer.current?.turn(1)}>Turn right</button></> : <span role="status">{status==='failed'?'3D unavailable. Showing the exterior study.':'Opening the model…'}</span>}
      </div>}
    </div>
    {study && <div role="group" aria-label="Product views" className={s.modes}>{mediaModes.map(item=><button key={item} aria-pressed={mode===item} onClick={()=>{if(item!==mode){setStatus('loading');setMode(item);}}}>{item}</button>)}</div>}
  </div>;
}

export function HwsSheet({product:p, study = true}:{product:Product; study?:boolean}) {
  const quote=`/contact?intent=quote&model=${encodeURIComponent(p.model)}#enquiry`;
  return <article className={s.sheet} lang="en">
    <div className={s.wrap}>
      <nav className={s.crumb} aria-label="Breadcrumb"><Link href="/products">Catalogue</Link><span>/</span><Link href="/products/level">Level switches</Link><span>/</span><span>{p.model}</span></nav>
      <section className={s.hero} aria-labelledby="sample-title"><div className={s.heroCopy}>
        <h1 id="sample-title"><span>{p.model}</span>{p.name}</h1>
        <p>{p.summary}</p>
        <dl className={s.quick}>{p.specs.flatMap(g=>g.rows).filter(r=>['Working pressure','Medium temperature','Mounting'].includes(r.label)).map(r=><div key={r.label}><dt>{r.label}</dt><dd>{r.value}</dd></div>)}</dl>
        <div className={s.actions}><Link className={s.primary} href={quote}>Request a quote</Link><a href="#specifications">More technical data</a></div>
        {study && <small>Exterior study reconstructed from the catalogue drawing. Not to scale.</small>}
      </div><Studio key={p.image} image={p.image} imageAlt={p.imageAlt ?? `${p.model} ${p.name}`} study={study}/></section>
    </div>
    <nav className={s.sectionNav} aria-label="On this page"><div className={s.wrap}><a href="#operation">Switch operation</a><a href="#specifications">Specifications</a><a href="#film">Video</a><a href="#ordering">Ordering</a></div></nav>
    <section id="operation" className={`${s.wrap} ${s.spread}`}><div><h2>Where the contact closes</h2><p>For a tank alarm, the switching height matters more than a continuous reading. The float follows the surface; the reed stays sealed inside the rod.</p></div><div className={s.demo}><ProductViewer model={p.model} view={reedView}/></div></section>
    <section id="specifications" className={s.data}><div className={`${s.wrap} ${s.spread}`}><div><h2>Technical data</h2><p>Catalogue values for {p.model}. Set-point positions and measuring length follow the customer drawing.</p><Link className={s.textLink} href={`/contact?intent=datasheet&model=${p.model}#enquiry`}>Request the datasheet</Link></div><div className={s.tables}>{p.specs.map(g=><table key={g.title}><caption>{g.title}</caption><tbody>{g.rows.map(r=><tr key={r.label}><th scope="row">{r.label}</th><td>{r.value}</td></tr>)}</tbody></table>)}</div></div></section>
    <section id="film" className={`${s.wrap} ${s.spread}`}><div><h2>See the float switch in the catalogue film</h2><p>The HWS10 appears at 0:06–0:12 in this four-instrument overview. The film uses catalogue imagery, not installation footage.</p></div><FilmPlayer film={catalogueFilm}/></section>
    <section id="ordering" className={s.order}><div className={`${s.wrap} ${s.spread}`}><h2>Specify your switch heights</h2><div><p>Send the liquid, operating temperature and pressure, mounting connection and a sketch marking each switch position.</p><Link className={s.primary} href={quote}>Discuss your HWS10 configuration</Link></div></div></section>
  </article>;
}
