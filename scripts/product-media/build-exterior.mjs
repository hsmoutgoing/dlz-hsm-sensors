// Offline asset source. Pass --hero-cutout to render only the transparent homepage image.
// Relative proportions reconstructed from the exterior line drawing, not fabrication data.
import * as T from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { writeFile } from 'node:fs/promises';
import { renderPoster } from './render-poster.mjs';

const scene = new T.Scene();
const tau = 2 * Math.PI;
function finish(name, color, metalness, roughness) {
  const m = new T.MeshStandardMaterial({ color, metalness, roughness }); m.name = name; return m;
}
const inox = finish('Turned stainless', 0xc1c6c7, .63, .25);
const brushed = finish('Spun stainless', 0xb8bebe, .62, .32);
const cut = finish('Cut stainless edges', 0xd5d9d8, .67, .21);
const cast = finish('Graphite grey casting', 0x546366, .28, .53);
const lid = finish('Cast cover', 0x697779, .32, .46);
const seal = finish('Recessed seals', 0x232b2b, .08, .73);
function add(name, g, m, parent = scene) {
  const o = new T.Mesh(g, m); o.name = name; parent.add(o); return o;
}
function lathe(name, profile, m, parent = scene, n = 96) {
  return add(name, new T.LatheGeometry(profile.map(([r,y]) => new T.Vector2(r,y)), n), m, parent);
}
function group(name, x,y,z, angle=0) {
  const o = new T.Group(); o.name=name; o.position.set(x,y,z); o.rotation.z=angle; scene.add(o); return o;
}
// Closed, welded radial loft. Each ring specifies radius, height, tilt and optional grip relief.
function shell(name, rings, m, parent = scene, n=120) {
  const pos=[], idx=[];
  for (const [r,y,angle=0,ribs=0] of rings) {
    for(let i=0;i<n;i++) {
      const a=tau*i/n, relief=.5+.5*Math.cos(15*a);
      const radius=r+ribs*(relief*relief*(3-2*relief));
      const x=radius*Math.cos(a);
      pos.push(x*Math.cos(angle), y+x*Math.sin(angle),radius*Math.sin(a));
    }
  }
  for(let j=1;j<rings.length;j++) for(let i=0;i<n;i++) {
    const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n; idx.push(a,a+n,b,b,a+n,b+n);
  }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return add(name,g,m,parent);
}
lathe('Guide tube',[[0,-2.19],[.074,-2.19],[.080,-2.186],[.082,-2.18],[.082,1.09],[0,1.09]],inox);
lathe('Lower retaining collar',[[.078,-2.185],[.143,-2.185],[.156,-2.177],[.16,-2.168],[.16,-2.12],[.155,-2.11],[.144,-2.105],[.08,-2.105]],brushed);
lathe('Tube closure',[[0,-2.205],[.067,-2.205],[.077,-2.2],[.08,-2.185]],cut);
lathe('Float shell',[[.085,-.635],[.16,-.635],[.195,-.629],[.224,-.614],[.243,-.588],[.251,-.555],[.252,-.438],[.25,-.411],[.25,-.346],[.252,-.326],[.252,-.22],[.246,-.187],[.228,-.164],[.206,-.148],[.172,-.14],[.085,-.14]],brushed);
lathe('Float equatorial rolled seam',[[.249,-.421],[.257,-.416],[.262,-.404],[.262,-.387],[.258,-.38],[.255,-.377],[.255,-.366],[.251,-.36]],cut);
lathe('Float upper eye',[[.083,-.146],[.111,-.146],[.114,-.137],[.108,-.13],[.084,-.13]],inox);
// Pierced disk: real through-bores, including the countersunk edge made by the bevel.
const disk=new T.Shape(); disk.absarc(0,0,.83,0,tau,false);
for(let i=0;i<4;i++) {
  const a=tau*i/4+.33; const hole=new T.Path(); hole.absarc(.678*Math.cos(a),.678*Math.sin(a),.055,0,tau,true); disk.holes.push(hole);
}
const blank=new T.ExtrudeGeometry(disk,{depth:.069,bevelEnabled:true,bevelThickness:.009,bevelSize:.009,bevelSegments:4,curveSegments:48});
blank.deleteAttribute('normal'); blank.deleteAttribute('uv');
const turnedFlange=mergeVertices(blank); turnedFlange.computeVertexNormals();
const flange=add('Four-hole mounting flange',turnedFlange,brushed);
flange.rotation.x=-Math.PI/2; flange.position.y=.983;
lathe('Flange upper boss',[[.119,1.046],[.247,1.046],[.254,1.052],[.25,1.066],[.19,1.07],[.162,1.08],[.151,1.1],[.15,1.15],[.119,1.15]],inox);
lathe('Underface shoulder',[[.082,.943],[.135,.943],[.152,.958],[.155,.982],[.082,.982]],inox);
lathe('Neck',[[.135,1.082],[.141,1.09],[.141,1.18],[.183,1.19],[.187,1.316],[.184,1.344],[.15,1.35]],brushed);
lathe('Neck wrench flats',[[.14,1.151],[.184,1.151],[.211,1.167],[.211,1.241],[.184,1.257],[.14,1.257]],inox,scene,6);
const tilt=-.49;
shell('Lower casting and tilted mouth',[[.001,1.188],[.186,1.188],[.209,1.203],[.216,1.22],[.218,1.36],[.222,1.384],[.274,1.435,-.06],[.306,1.486,-.12],[.315,1.51,-.15],[.331,1.63,-.33],[.35,1.735,tilt],[.354,1.755,tilt],[.343,1.763,tilt],[.001,1.763,tilt]],cast);
const cap=group('Inclined terminal cover',0,1.755,0,tilt);
lathe('Lid joint',[[.33,-.006],[.35,-.006],[.353,.001],[.353,.016],[.345,.021]],seal,cap);
shell('Scalloped grip skirt',[[.001,.014],[.353,.014],[.364,.019],[.368,.032],[.366,.039,0,.008],[.361,.048,0,.021],[.36,.132,0,.021],[.363,.145,0,.017],[.369,.154,0,.005],[.369,.163],[.365,.169],[.001,.169]],lid,cap,240);
lathe('Crowned cover',[[.365,.153],[.371,.158],[.373,.165],[.371,.176],[.364,.183],[.331,.19],[.312,.202],[.287,.22],[.241,.238],[.186,.251],[.149,.256],[.122,.259],[.118,.267],[.116,.278],[.107,.284],[0,.284]],lid,cap);
// Cable entry has an open recessed eye; no invented lettering or data plate.
const gland=group('Side cable entry',-.21,1.666,.021,Math.PI/2); gland.rotation.order='YXZ'; gland.rotation.y=.19;
lathe('Cable entry casting',[[.10,-.01],[.152,-.01],[.16,.015],[.162,.074],[.154,.137],[.143,.253],[.136,.27],[.107,.275]],cast,gland);
lathe('Entry seal',[[.098,.25],[.122,.25],[.126,.263],[.126,.281],[.117,.286],[.098,.286]],seal,gland);
const glandNut=lathe('Hex compression nut',[[.081,.276],[.112,.276],[.137,.288],[.137,.342],[.116,.355],[.079,.355]],brushed,gland,6);
for(const mesh of [glandNut,scene.getObjectByName('Neck wrench flats')]) { const flat=mesh.geometry.toNonIndexed(); flat.computeVertexNormals(); mesh.geometry=flat; }
lathe('Compression lip',[[.079,.341],[.107,.341],[.108,.365],[.104,.374],[.091,.378],[.079,.375],[.074,.366],[.074,.332]],inox,gland);
lathe('Cable grommet',[[.076,.334],[.077,.365],[.068,.367],[.052,.362],[.045,.353],[.045,.291],[0,.287]],seal,gland);
scene.updateMatrixWorld(true);
if (process.argv.includes('--hero-cutout')) {
  await renderPoster(scene, new URL('../../public/media/products/hws10-hero-cutout.webp', import.meta.url), { transparent: true });
  process.exit(0);
}
// GLTFExporter only needs these two browser FileReader methods for a texture-free GLB.
globalThis.FileReader=class { async readAsArrayBuffer(blob){ this.result=await blob.arrayBuffer(); this.onloadend?.(); } };
const glb=await new GLTFExporter().parseAsync(scene,{binary:true,onlyVisible:true});
await writeFile(new URL('../../public/media/products/hws10-exterior.glb', import.meta.url), new Uint8Array(glb));
await renderPoster(scene, new URL('../../src/components/product-detail/hws10-exterior.webp', import.meta.url));
