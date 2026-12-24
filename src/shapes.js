import * as T from '../vendor/three.js';
export { T };
export const PI=Math.PI, TAU=PI*2;
export function group(parent,x=0,y=0,z=0) {
  const obj=new T.Group();
  obj.position.set(x,y,z);
  parent?.add(obj);
  return obj;
}
const materials=new Map();
const primitive=new Map();
const paints=new T.MeshStandardMaterial({vertexColors:true,roughness:.73});
export function material(color) {
  if(color.isMaterial) return color;
  if(!materials.has(color)) materials.set(color,new T.MeshStandardMaterial({color,roughness:.68}));
  return materials.get(color);
}
export function mesh(parent,geometry,color,x,y,z) {
  const m=new T.Mesh(geometry,material(color));
  m.position.set(x,y,z);
  parent?.add(m);
  return m;
}
function shape(key,make) {
  if(!primitive.has(key)) primitive.set(key,make());
  return primitive.get(key);
}
// Support bevels in world units, including long thin bumpers and window frames.
function bevelBox(w,h,d,r) {
  r=Math.min(w/2,h/2,d/2,r);
  const geo=new T.BoxGeometry(w,h,d,3,3,3);
  const p=geo.attributes.position,n=geo.attributes.normal;
  const a=new T.Vector3(),b=new T.Vector3();
  for(let i=0;i<p.count;i++) {
    a.fromBufferAttribute(p,i);
    b.set(Math.sign(a.x)*(w/2-r),Math.sign(a.y)*(h/2-r),Math.sign(a.z)*(d/2-r));
    a.set(Math.abs(a.x)>w*.4?Math.sign(a.x):0, Math.abs(a.y)>h*.4?Math.sign(a.y):0, Math.abs(a.z)>d*.4?Math.sign(a.z):0).normalize();
    n.setXYZ(i,a.x,a.y,a.z);
    b.addScaledVector(a,r);
    p.setXYZ(i,b.x,b.y,b.z);
  }
  return geo;
}
export function box(p,c,x,y,z,w,h,d,r=0) {
  const geo=r?shape([w,h,d,r].join(),()=>bevelBox(w,h,d,r)):shape('cube',()=>new T.BoxGeometry());
  const m=mesh(p,geo,c,x,y,z);
  if(!r) m.scale.set(w,h,d);
  return m;
}
export function ball(p,c,x,y,z,w,h=w,d=w,detail=10) {
  const g=shape('ball'+detail,()=>new T.SphereGeometry(1,detail,Math.max(6,detail*.65|0)));
  const m=mesh(p,g,c,x,y,z);
  m.scale.set(w,h,d);
  return m;
}
export function tube(p,c,x,y,z,top,bottom,h,sides=14) {
  const key='tube'+[top,bottom,h,sides].join();
  return mesh(p,shape(key,()=>new T.CylinderGeometry(top,bottom,h,sides)),c,x,y,z);
}
export function ring(p,c,x,y,z,r,t) {
  return mesh(p,shape('ring'+[r,t].join(),()=>new T.TorusGeometry(r,t,6,22)),c,x,y,z);
}
// Bake a static assembly into one indexed, vertex-coloured draw.
export function bake(root) {
  root.updateMatrixWorld(true);
  const coords=[],normals=[],colors=[],indices=[];
  const v=new T.Vector3(),nm=new T.Matrix3();
  root.traverse(obj=>{
    if(!obj.isMesh) return;
    const g=obj.geometry;
    const offset=coords.length/3;
    const {position,normal,color}=g.attributes;
    const tint=obj.material.color;
    nm.getNormalMatrix(obj.matrixWorld);
    for(let i=0;i<position.count;i++) {
      v.fromBufferAttribute(position,i).applyMatrix4(obj.matrixWorld);
      coords.push(v.x,v.y,v.z);
      v.fromBufferAttribute(normal,i).applyNormalMatrix(nm);
      normals.push(v.x,v.y,v.z);
      if(color) colors.push(color.getX(i),color.getY(i),color.getZ(i));
      else colors.push(tint.r,tint.g,tint.b);
    }
    for(let i=0;i<g.index.count;i++) indices.push(g.index.getX(i)+offset);
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);
  return g;
}
const cache=new Map();
export function model(parent,key,build,x=0,y=0,z=0) {
  if(!cache.has(key)) {
    const source=group();
    build(source);
    cache.set(key,bake(source));
  }
  return mesh(parent,cache.get(key),paints,x,y,z);
}
export function shadow(parent,x,z,w,d) {
  const shade=shape('shadeMat',()=>new T.MeshBasicMaterial({color:0x09203b,transparent:true,opacity:.26,depthWrite:false}));
  const g=shape('shade',()=>new T.CircleGeometry(1,18));
  const m=mesh(parent,g,shade,x,.024,z);
  m.scale.set(w,d,1);
  m.rotation.x=-PI/2;
  return m;
}
