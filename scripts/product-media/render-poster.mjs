// Orthographic offline studio for this mesh. Broad reflection cards, narrow flags,
// spun grain and cast microtexture are lighting/finish details, not printed markings.
import * as T from 'three';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require=createRequire(import.meta.url);
const sharp=createRequire(require.resolve('next/package.json'))('sharp');
const sat=x=>Math.max(0,Math.min(1,x));
function smooth(a,b,x){const t=sat((x-a)/(b-a));return t*t*(3-2*t);}
function card(x,z,center,width,blur){const d=Math.abs(Math.atan2(Math.sin(Math.atan2(x,z)-center),Math.cos(Math.atan2(x,z)-center)));return 1-smooth(width,width+blur,d);}
export async function renderPoster(scene,out,{transparent=false}={}){
  const W=1000,H=1440,S=2,w=W*S,h=H*S;
  const eye=new T.Vector3(-.37,.40,1).normalize();
  const right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),eye).normalize().applyAxisAngle(eye,.205);
  const up=new T.Vector3().crossVectors(eye,right);
  const faces=[]; let left=Infinity,top=-Infinity,bottom=Infinity,rgt=-Infinity;
  scene.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const g=mesh.geometry,p=g.attributes.position,n=g.attributes.normal,ii=g.index,verts=[];
    const nm=new T.Matrix3().getNormalMatrix(mesh.matrixWorld);
    for(let i=0;i<p.count;i++){
      const v=new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld),normal=new T.Vector3().fromBufferAttribute(n,i).applyMatrix3(nm).normalize();
      const x=v.dot(right),y=v.dot(up); left=Math.min(left,x);rgt=Math.max(rgt,x);bottom=Math.min(bottom,y);top=Math.max(top,y);
      verts.push([x,y,v.dot(eye),normal.x,normal.y,normal.z,v.x,v.y,v.z]);
    }
    for(let i=0;i<(ii?.count??p.count);i+=3){const a=verts[ii?ii.getX(i):i],b=verts[ii?ii.getX(i+1):i+1],c=verts[ii?ii.getX(i+2):i+2];if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>1e-12)faces.push([a,b,c,mesh.material]);}
  });
  const scale=Math.min(.915*h/(top-bottom),.90*w/(rgt-left)),cx=w/2-(left+rgt)*scale/2,cy=h/2+(bottom+top)*scale/2;
  const depth=new Float32Array(w*h).fill(-Infinity),rgb=Buffer.alloc(w*h*3);rgb.fill(Buffer.from([237,241,241]));
  const materials=new Map();
  for(const [a,b,c,m] of faces){
    if(!materials.has(m)){const col=m.color.clone().convertLinearToSRGB();materials.set(m,{cast:m.name.includes('ast'),dark:m.name.includes('seal'),bright:m.name.includes('edges'),rough:m.roughness,col:[col.r,col.g,col.b]});}
    const mat=materials.get(m),ax=cx+a[0]*scale,ay=cy-a[1]*scale,bx=cx+b[0]*scale,by=cy-b[1]*scale,cxx=cx+c[0]*scale,cyy=cy-c[1]*scale;
    const den=(by-cyy)*(ax-cxx)+(cxx-bx)*(ay-cyy);
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cxx))),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cxx))),y0=Math.max(0,Math.ceil(Math.min(ay,by,cyy))),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cyy)));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const u=((by-cyy)*(x-cxx)+(cxx-bx)*(y-cyy))/den,v=((cyy-ay)*(x-cxx)+(ax-cxx)*(y-cyy))/den,t=1-u-v;if(Math.min(u,v,t)<-1e-7)continue;
      const j=y*w+x,d=u*a[2]+v*b[2]+t*c[2];if(d<=depth[j])continue;depth[j]=d;
      let nx=u*a[3]+v*b[3]+t*c[3],ny=u*a[4]+v*b[4]+t*c[4],nz=u*a[5]+v*b[5]+t*c[5];
      const px=u*a[6]+v*b[6]+t*c[6],py=u*a[7]+v*b[7]+t*c[7],pz=u*a[8]+v*b[8]+t*c[8];
      const radius=Math.hypot(px,pz), face=ny>.98&&py>1.05&&py<1.07&&radius>.24;
      const grain=face?Math.sin(radius*1370+.25*Math.sin(radius*83)):Math.sin(py*5300+2*Math.sin(py*544)+Math.sin(px*13+pz*16));
      // Anisotropic turned face: the annular tool path spreads the key radially.
      const turned=face ? .26*Math.cos(2*Math.atan2(pz,px)+.25)+.12*Math.sin(4*Math.atan2(pz,px)-.72)+.024*grain-.20*Math.exp(-8*(radius-.24)) : 0;
      const hash=(Math.imul(x,1597334677)^Math.imul(y,3812015801))>>>0,noise=((Math.imul(hash^(hash>>>16),2246822519)>>>0)/4294967296)-.5;
      if(mat.cast){nx+=noise*.065; nz+=.018*Math.sin(px*1583+py*2093+pz*3011);}else if(!mat.dark){ny+=grain*.009;}
      const inv=1/(Math.hypot(nx,ny,nz)||1);nx*=inv;ny*=inv;nz*=inv;
      const ndv=Math.max(0,nx*eye.x+ny*eye.y+nz*eye.z),rx=2*ndv*nx-eye.x,ry=2*ndv*ny-eye.y,rz=2*ndv*nz-eye.z;
      const blur=mat.rough*(mat.cast?1.5:.85);
      const key=card(rx,rz,-.91,.48,blur+.2)*(.67+.33*smooth(-.82,.26,ry));
      const rim=card(rx,rz,1.75,.22,blur+.08), fill=card(rx,rz,2.91,.58,blur+.12);
      const crown=smooth(.66,.97,ry), darkFlag=card(rx,rz,.26,.24,.30)*(1-crown);
      const sky=.15+.25*(ry*.5+.5)+1.26*key+1.02*rim+.57*fill+.82*crown-.10*darkFlag+turned;
      const lambert=.38+.62*Math.max(0,nx*-.56+ny*.74+nz*.37)+.17*Math.max(0,nx*.8+ny*.45-nz*.35);
      for(let k=0;k<3;k++){
        const tint=[1.02,1,.973][k]*key*.05+[.91,1.0,1.12][k]*(1-key)*.10+.88;
        const base=mat.col[k],s=mat.cast?base*(.47+.60*lambert)+.145*sky+.034*(1-ndv)**2+noise*.031:mat.dark?base*(.62+.48*lambert)+sky*.019:base*(.165+.155*lambert)+.57*sky*tint+.05*(1-ndv)**3+noise*.009+grain*.005;
        // Gentle high-light shoulder rather than clipping the reflection cards to white.
        const val=s>.81?.81+.19*(1-Math.exp(-(s-.81)/.23)):s;
        rgb[3*j+k]=Math.round(sat(val)*255);
      }
    }
  }
  // Short-range ambient contact shade: only neighboring surfaces in front contribute.
  const dirs=[[1,0],[-1,0],[0,1],[0,-1],[.707,.707],[-.707,.707],[.707,-.707],[-.707,-.707]];
  for(let y=32;y<h-32;y++)for(let x=32;x<w-32;x++){
    const j=y*w+x;if(!Number.isFinite(depth[j]))continue;
    let occ=0;for(const r of [8,25])for(const [dx,dy] of dirs){const delta=depth[j+Math.round(dy*r)*w+Math.round(dx*r)]-depth[j];if(delta>.003&&delta<.20)occ+=smooth(.003,r/scale*2,delta)*(1-smooth(.08,.20,delta));}
    for(let k=0;k<3;k++)rgb[3*j+k]*=1-occ*.012;
  }
  if (transparent) {
    const rgba = Buffer.alloc(w * h * 4);
    for (let i = 0; i < depth.length; i++) {
      if (!Number.isFinite(depth[i])) continue;
      rgba[4*i] = rgb[3*i];
      rgba[4*i+1] = rgb[3*i+1];
      rgba[4*i+2] = rgb[3*i+2];
      rgba[4*i+3] = 255;
    }
    await sharp(rgba,{raw:{width:w,height:h,channels:4}}).resize(W,H).webp({quality:94,effort:6,smartSubsample:true}).toFile(fileURLToPath(out));
  } else {
    await sharp(rgb,{raw:{width:w,height:h,channels:3}}).resize(W,H).webp({quality:94,effort:6,smartSubsample:true}).toFile(fileURLToPath(out));
  }
}
