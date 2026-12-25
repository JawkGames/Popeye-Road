import {T,PI,TAU,group,mesh,ball,tube,box,ring,model} from './shapes.js';
import {suits,colors} from './catalog.js';

const skin='#f3a06a', brass='#ffbd34', ink='#172946', leather='#703927';
export async function loadFace(buffer) {
  const end=20+new DataView(buffer).getUint32(12,true);
  const json=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,end-20)));
  function view(i) {
    const data=json.bufferViews[i];
    const start=end+8+(data.byteOffset||0);
    return buffer.slice(start,start+data.byteLength);
  }
  function attr(i) {
    const a=json.accessors[i];
    const Type=a.componentType===5123?Uint16Array:Float32Array;
    return new T.BufferAttribute(new Type(view(a.bufferView)),{VEC3:3,VEC2:2,SCALAR:1}[a.type]);
  }
  const [map,normalMap]=await Promise.all(json.images.map(async image=>{
    const url=URL.createObjectURL(new Blob([view(image.bufferView)],{type:image.mimeType}));
    try {
      const tex=await new T.TextureLoader().loadAsync(url);
      tex.flipY=false;
      tex.anisotropy=4;
      return tex;
    } finally { URL.revokeObjectURL(url); }
  }));
  map.colorSpace=T.SRGBColorSpace;
  const paint=new T.MeshStandardMaterial({map,normalMap,normalScale:new T.Vector2(1,-1),roughness:.59});
  const face=group();
  for(const part of json.meshes) {
    const {attributes:a,indices}=part.primitives[0];
    const g=new T.BufferGeometry();
    g.setAttribute('position',attr(a.POSITION));
    g.setAttribute('normal',attr(a.NORMAL));
    g.setAttribute('uv',attr(a.TEXCOORD_0));
    g.setIndex(attr(indices));
    mesh(face,g,paint,0,0,0).name=part.name;
  }
  return face;
}
function cap(p,c,trim,kind) {
  if(kind===3) {
    tube(p,c,0,0,0,.255,.26,.105,24);
    box(p,c,0,.005,-.23,.28,.1,.4,.046).rotation.x=-.32;
    return;
  }
  const captain=kind===1;
  tube(p,c,0,.045,0,captain?.34:.296,.253,.14,26);
  ball(p,c,0,.11,0,captain?.34:.295,.08,.303,24);
  tube(p,kind===2?trim:ink,0,.008,0,.283,.27,.045,26);
  if(captain || kind===2) ball(p,kind===2?c:ink,0,-.016,.215,.235,.032,.178,18);
  if(captain) {
    tube(p,brass,0,.039,0,.298,.297,.012,26);
    ball(p,brass,0,.066,.302,.045,.045,.018);
  } else box(p,ink,0,.018,-.28,.077,.165,.018,.006).rotation.z=.35;
}
function tattoo(p,sign) {
  const patch=group(p,sign*.077,-.141,.107);
  patch.rotation.y=sign*.55;
  ring(patch,ink,0,.044,0,.014,.0065);
  box(patch,ink,0,-.004,0,.014,.086,.009);
  box(patch,ink,0,.013,0,.059,.012,.009);
  for(const d of [-1,1]) {
    box(patch,ink,d*.022,-.036,-.002,.056,.013,.011).rotation.z=d*.52;
    box(patch,ink,d*.044,-.018,-.005,.013,.03,.013);
  }
}
export class Sailor {
  constructor(scene,face,look) {
    this.root=group(scene);
    this.turn=group(this.root);
    this.pivot=group(this.turn,0,.74,0);
    this.body=group(this.pivot,0,-.74,0);
    this.upper=group(this.body,0,.54,0);
    // The shared GLB includes the neck. Seat it inside the shirt, with
    // the same pivot and model-space offset as the lighthouse character.
    const scale=.38;
    const fit=scale/.45;
    this.neck=group(this.upper,0,.505,0);
    this.face=face;
    this.neck.add(face);
    face.position.set(.012,-.262,.085).multiplyScalar(fit);
    face.scale.setScalar(scale);
    this.tip=group(face,.70,1.425,.525);
    this.limbs=[];
    for(const sign of [-1,1]) {
      const arm=group(this.upper,sign*.222,.35,0);
      const elbow=group(arm,0,-.205,0);
      model(elbow,'arm'+sign,p=>{
        ball(p,skin,0,-.124,0,.137,.196,.137,16);
        tube(p,skin,0,-.222,0,.12,.076,.147);
        ball(p,skin,0,-.327,.02,.082,.095,.09);
        for(let i=0;i<4;i++) ball(p,skin,sign*.041,-.304-i*.027,.06,.045,.029,.05);
        ball(p,skin,-sign*.03,-.302,.09,.038,.061,.042);
        tattoo(p,sign);
      });
      const thigh=group(this.body,sign*.111,.526,0);
      const knee=group(thigh,0,-.203,0);
      this.limbs.push({arm,elbow,thigh,knee,sign});
    }
    this.dress(look);
    this.yaw=0;
  }
  dress(look) {
    this.look=look.slice();
    const [suit,dye]=look;
    const [base,pants,scarf,trim,hat,kind]=suits[suit];
    const shirt=colors[dye]||base;
    const kit=suit+'-'+dye;
    for(const item of this.clothing||[]) item.removeFromParent();
    this.clothing=[];
    const wear=(parent,key,build,...pos)=>this.clothing.push(model(parent,key,build,...pos));
    const head=this.face.position;
    wear(this.neck,'hat'+suit,p=>cap(p,hat,trim,kind),head.x-.023,head.y+.603,head.z-.093);
    this.clothing[0].rotation.z=-.094;
    wear(this.upper,'shirt'+kit,p=>{
      ball(p,shirt,0,.205,0,.254,.286,.19,18);
      tube(p,shirt,0,.18,0,.246,.207,.31,22).scale.z=.79;
      // Wrap the back and sides, leaving the front open between the lapels.
      const collar=new T.TorusGeometry(.16,.032,10,32,PI*1.68);
      const band=mesh(p,collar,scarf,0,.428,-.01);
      band.rotation.set(-PI/2,0,-PI*.34);
      band.scale.y=.93;
      box(p,scarf,0,.344,-.127,.386,.212,.102,.035).rotation.x=.32;
      box(p,trim,0,.276,-.198,.325,.018,.012);
      for(const sign of [-1,1]) {
        const fold=box(p,scarf,sign*.102,.352,.116,.257,.105,.101,.035);
        fold.rotation.z=sign*.55;
        box(p,trim,sign*.099,.359,.17,.19,.013,.011).rotation.z=sign*.55;
        if(kind===1 || sign===1) {
          for(let i=0;i<2;i++) ball(p,brass,kind===1?sign*.072:0,.218-i*.084,.188,.026,.027,.018);
        }
      }
      ball(p,scarf,0,.298,.168,.043,.054,.031);
      tube(p,leather,0,.02,0,.216,.217,.07,22).scale.z=.8;
      box(p,brass,0,.018,.178,.098,.072,.022,.01);
      ball(p,pants,0,-.047,0,.223,.114,.166);
    });
    for(const {arm,thigh,knee} of this.limbs) {
      wear(arm,'sleeve'+kit,p=>{
        ball(p,shirt,0,-.045,0,.105,.14,.111);
        tube(p,skin,0,-.167,0,.076,.071,.114);
        tube(p,trim,0,-.117,0,.106,.099,.045);
      });
      wear(thigh,'leg'+suit,p=>{
        tube(p,pants,0,-.11,0,.109,.094,.22);
        ball(p,pants,0,-.193,0,.094,.105,.094);
      });
      wear(knee,'boot'+suit,p=>{
        tube(p,pants,0,-.087,0,.092,.116,.201);
        tube(p,leather,0,-.191,0,.093,.102,.08);
        box(p,leather,0,-.23,.038,.204,.143,.314,.06);
        ball(p,leather,0,-.225,.127,.105,.073,.101);
        box(p,'#372635',0,-.289,.055,.216,.052,.348,.023);
      });
    }
  }
  pose(run,t,showcase) {
    const bob=Math.sin(t*5.6);
    const phase=showcase?(t%2.8)/.66:run.air;
    const p=phase>1?0:phase;
    const lift=Math.sin(p*PI);
    const land=showcase?0:run.land/.13;
    const crash=showcase?0:Math.min(1,run.crash*1.9);
    const side=showcase?1:(run.steps%2?-1:1);
    const jump=this.look[2];
    const yaw=showcase?.23*Math.sin(t*1.8):run.face;
    this.yaw+=Math.atan2(Math.sin(yaw-this.yaw),Math.cos(yaw-this.yaw))*.32;
    this.root.position.set(showcase?0:run.x,showcase?.19*lift:run.height,-(showcase?0:run.z));
    this.turn.rotation.y=this.yaw+(jump===1||jump===3?p*TAU:0);
    this.pivot.rotation.x=(jump===2?-TAU*p:0)+.12*lift;
    this.pivot.rotation.z=crash*1.28+.047*bob+side*lift*(jump===3?.78:.14);
    this.pivot.position.y=.74-.33*crash+.28*Math.sin(crash*PI);
    this.turn.scale.set(1+land*.1,1-land*.16+.045*lift,1+land*.1);
    this.upper.rotation.set(.025*bob-.06*lift,.14*side*lift,.045*bob);
    this.neck.rotation.set(-.1+.072*bob-.18*lift,showcase?.14*Math.cos(t*2):-.46+.18*Math.sin(t*3),-.066*bob);
    for(const {arm,elbow,thigh,knee,sign} of this.limbs) {
      const stride=side*sign;
      thigh.rotation.x=lift*(stride*.81-.44)-.16*land;
      knee.rotation.x=.065+lift*(.77-stride*.23)+land*.35;
      arm.rotation.set(stride*lift*.78,0,sign*(.54+.09*bob+lift*.95+crash*.93));
      elbow.rotation.x=-.51-.19*bob-.42*lift;
      if(showcase && sign===1 && phase>1.68) {
        const wave=Math.sin(Math.PI*(phase-1.68)/(2.8/.66-1.68));
        arm.rotation.z+=wave*(1.72+.21*Math.sin(t*15));
        elbow.rotation.z=wave*.39;
      } else elbow.rotation.z=0;
    }
  }
}
