'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import type { ProductView } from '@/lib/product-media';
import type { ViewerHandle } from '@/components/product-viewer-scene';
import { useTranslations } from '@/lib/i18n/client';
import poster from './hws10-exterior.webp';
import s from './detail.module.css';
import feature from './flagship.module.css';

const exterior: ProductView = {
  kind: 'model', src: '/media/products/hws10-exterior.glb',
  description: 'HWS10 exterior reconstructed from the catalogue drawing. Not to scale.', revision: 'Exterior study',
};
const drawing = '/images/products/hws10-float-level-switch.jpg';
type View = 'poster' | 'model' | number;

export function ProductStudio({ images, primaryAlt, name, hws10 = false }: { images: readonly string[]; name: string; primaryAlt?: string; hws10?: boolean }) {
  const tx = useTranslations();
  const [view, setView] = useState<View>(hws10 && images[0] === drawing ? 'poster' : 0);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<ViewerHandle | null>(null);
  useEffect(() => {
    if (view !== 'model' || !host.current) return;
    let active = true;
    const element = host.current;
    import('@/components/product-viewer-scene').then(({ mountViewer }) => {
      if (active) viewer.current = mountViewer(element, exterior, result => { if (active) setStatus(result); });
    }).catch(() => { if (active) setStatus('failed'); });
    return () => { active = false; viewer.current?.dispose(); viewer.current = null; };
  }, [view]);
  const image = typeof view === 'number' ? images[view] : undefined;
  const imageLabel = images[0] === drawing ? 'Catalogue drawing' : 'Product image';
  const sizes = '(max-width: 760px) 92vw, (max-width: 1440px) 52vw, 680px';
  const isManaged = (src: string) => src.startsWith('/catalogue-image/') || src.startsWith('/admin/catalogue/asset/');
  return <div className={hws10 ? `${s.studio} ${feature.studio}` : s.studio}>
    <div className={hws10 ? `${s.stage} ${feature.stage}` : s.stage} data-product-visual>
      {view === 'model' && <div className={s.canvas} ref={host} aria-hidden="true" />}
      {(view === 'poster' || (view === 'model' && status !== 'ready')) && <Image src={poster}
        alt={tx('Reconstructed HWS10 exterior; not dimensional CAD')} fill sizes={sizes} className={s.poster} preload={view === 'poster'} />}
      {image && <Image src={image} alt={view === 0 ? tx(primaryAlt) ?? name : tx('View {name} {index}', { name, index: Number(view) + 1 })}
        unoptimized={isManaged(image)} fill sizes={sizes} className={image === drawing ? s.drawing : s.picture} preload={view === 0} />}
      {view === 'model' && <div className={s.orbit}>
        {status === 'ready' ? <><button type="button" onClick={() => viewer.current?.turn(-1)}>{tx('Turn left')}</button><button type="button" onClick={() => viewer.current?.reset()}>{tx('Reset')}</button><button type="button" onClick={() => viewer.current?.turn(1)}>{tx('Turn right')}</button></>
          : <span role="status">{tx(status === 'failed' ? '3D unavailable. Showing the exterior study.' : 'Opening the model…')}</span>}
      </div>}
    </div>
    {hws10 ? <div role="group" aria-label={tx('Product views')} className={feature.studioModes}>
      <button type="button" aria-pressed={view === 'poster'} onClick={() => setView('poster')}>
        <span className={feature.thumb}><Image src={poster} alt="" fill sizes="34px" /></span>{tx('Exterior study')}
      </button>
      <button type="button" aria-pressed={view === 0} onClick={() => setView(0)}>
        <span className={feature.thumb}><Image src={images[0]} alt="" fill sizes="34px" unoptimized={isManaged(images[0])} /></span>{tx(imageLabel)}
      </button>
      <button type="button" aria-pressed={view === 'model'} onClick={() => { if (view !== 'model') { setStatus('loading'); setView('model'); } }}>
        <span className={feature.thumb}><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"><path d="m12 2.5 8.5 4.75v9.5L12 21.5l-8.5-4.75v-9.5zM3.5 7.25 12 12l8.5-4.75M12 12v9.5" /></svg></span>{tx('Rotate in 3D')}
      </button>
    </div> : images.length > 1 && <div role="group" aria-label={tx('Product views')} className={s.thumbnails}>
      {images.map((src, index) => <button type="button" aria-label={tx('View {name} {index}', { name, index: index + 1 })}
        key={src} aria-pressed={view === index} onClick={() => setView(index)}><Image src={src} alt="" fill sizes="60px" unoptimized={isManaged(src)} /></button>)}
    </div>}
  </div>;
}
