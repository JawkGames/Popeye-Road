import {T,PI,group,ball,box,ring,shadow,material} from './shapes.js';
import {Sailor} from './sailor.js';
import {ports,vehicle,makeRow} from './harbor.js';
import {trails} from './catalog.js';

export class Harbor {
  constructor(canvas,face,look) {
    this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
    this.renderer.setClearColor(0,0);
    this.scene=new T.Scene();
    this.camera=new T.OrthographicCamera(-5,5,7,-7,.1,90);
    this.scene.fog=new T.Fog('#bfedff',27,43);
    this.scene.add(new T.HemisphereLight(0xfffaff,0x9fbbda,1.83));
    this.sun=new T.DirectionalLight('#fff4dd',2.14);
    this.sun.position.set(-5,10,7);
    const rim=new T.DirectionalLight('#b2eeff',1.2);
    rim.position.set(4,5,-7);
    this.scene.add(this.sun,rim);
    this.world=group(this.scene);
    this.rows=new Map();
    this.hero=new Sailor(this.scene,face,look);
    this.shadow=shadow(this.scene,0,0,.47,.274);
    this.shield=ring(this.scene,'#7dffcd',0,.65,0,.758,.038);
    this.shield.rotation.x=PI/2;
    this.fx=group(this.scene);
    this.pool=[];
    this.counter=0;
    for(let i=0;i<64;i++) {
      const f=i<40?ball(this.fx,'#ffffff',0,0,0,1,1,1,7):box(this.fx,'#ffe077',0,0,0,1,1,1);
      f.visible=false;
      this.pool.push(f);
    }
    this.clock=0;
    this.lead=0;
    this.puff=0;
    this.streak=0;
    this.fpsSamples=0;
    this.slow=0;
    this.quality=1;
    this.resize();
    window.addEventListener('resize',()=>this.resize());
  }
  resize() {
    this.w=innerWidth;
    this.h=Math.max(1,innerHeight);
    this.ratio=this.w/this.h;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,2.25,Math.sqrt(2150000/(this.w*this.h)))*this.quality);
    this.renderer.setSize(this.w,this.h,false);
  }
  bind(run) {
    this.run=run;
    this.world.clear();
    this.rows.clear();
    this.lead=run.row;
    for(const f of this.pool) f.visible=false;
    this.theme=-1;
  }
  updateRows() {
    const {run,rows}=this;
    for(const [r,row] of rows) {
      if(r<run.row-12 || r>run.row+22) {
        row.removeFromParent();
        rows.delete(r);
      }
    }
    for(let i=run.row-12;i<=run.row+22;i++) {
      const lane=run.lane(i);
      if(!rows.has(i)) {
        const row=makeRow(this.world,lane);
        row.cars=lane.objects.map(o=>{
          const car=vehicle(row,lane,o);
          const shade=lane.type==='water'?null:shadow(row,0,0,lane.width*.61,.452);
          return {car,shade};
        });
        rows.set(i,row);
      }
      const row=rows.get(i);
      const water=lane.type==='water';
      const t=run.t;
      if(row.foam) row.foam.position.x=lane.sign*Math.sin(t*1.7+i)*.49;
      lane.objects.forEach((o,j)=>{
        const {car,shade}=row.cars[j];
        car.position.x=o.x;
        car.position.y=water?.026*Math.sin(t*3+i+j):lane.type==='rail'?.105:.014*Math.sin(t*9+i);
        car.rotation.z=(water?.021:.006)*Math.sin(t*5+i);
        if(shade) shade.position.x=o.x;
      });
      if(row.pickup) {
        row.pickup.visible=!run.taken.has(i);
        row.pickup.rotation.y=t*2.5+i;
        row.pickup.position.y=.403+Math.sin(i+t*4)*.072;
      }
      if(row.lamp) {
        row.lamp.material=material(lane.warning?(t*7%2<1?'#ff1812':'#ffde38'):'#2fe488');
        row.lamp.scale.setScalar(lane.warning?.181:.108);
      }
    }
  }
  particle(pos,c,r,life,vx,vy,vz,chip=false) {
    const obj=this.pool[chip?40+this.counter++%24:this.counter++%40];
    obj.visible=true;
    obj.material=material(c);
    obj.position.copy(pos);
    obj.userData={r,life,left:life,vx,vy,vz,chip};
  }
  burst(colors,count=12,chip=false) {
    const pos=this.hero.root.position.clone();
    pos.y+=.36;
    for(let i=0;i<count;i++) {
      const a=2*PI*i/count;
      const d=1+Math.random()*1.9;
      this.particle(pos,colors[i%colors.length],chip?.119:.096,.4+Math.random()*.4,
        d*Math.cos(a),1.3+Math.random()*3,d*Math.sin(a),chip);
    }
  }
  effects(dt,preview) {
    const hero=this.hero,t=this.clock;
    this.puff-=dt;
    if(this.puff<=0) {
      this.puff=.19;
      const tip=hero.tip.getWorldPosition(new T.Vector3());
      this.particle(tip,'#fffaf1',.108,.74,.26,.68,.09);
    }
    const palette=trails[hero.look[3]];
    this.streak-=dt;
    if(palette.length && this.streak<=0 && (preview||this.run.hop)) {
      this.streak=.042;
      const pos=hero.root.position.clone();
      pos.x+=Math.sin(29*t)*.189;
      pos.y+=.11;
      this.particle(pos,palette[Math.floor(t*22)%palette.length],.078,.437,0,.45,.34,hero.look[3]>=2);
    }
    for(const f of this.pool) {
      if(!f.visible) continue;
      const a=f.userData;
      a.left-=dt;
      if(a.left<=0) { f.visible=false; continue; }
      const smoke=a.r===.108;
      const s=a.r*(smoke?Math.sin(a.left/a.life*PI):a.left/a.life);
      f.scale.set(s,a.chip?s*.52:s,a.chip?s*.36:s);
      f.position.x+=a.vx*dt;
      f.position.y+=a.vy*dt;
      f.position.z+=a.vz*dt;
      if(!smoke) a.vy-=dt*7.4;
      f.rotation.set(t*6,t*9,t*13);
    }
  }
  draw(dt,mode) {
    const {run,hero,camera,ratio}=this;
    const menu=mode==='home'||mode==='shop'||mode==='daily'||mode==='languages';
    const shop=mode==='shop';
    if(menu!==this.preview) {
      for(const f of this.pool) f.visible=false;
      this.preview=menu;
    }
    this.clock+=dt;
    this.world.visible=!menu;
    hero.pose(run,this.clock,menu);
    let height;
    if(menu) {
      height=shop?7.86:6.99;
      const center=shop?1.09:.91;
      camera.position.set(0,center+1.64,14);
      camera.lookAt(0,center,0);
      this.scene.fog.color.set('#baeaff');
      this.sun.color.set('#fff3d5');
      this.theme=-1;
    } else {
      this.updateRows();
      const port=run.leg%ports.length;
      if(this.theme!==port) {
        this.theme=port;
        this.scene.fog.color.set(ports[port][6]);
        this.sun.color.set(ports[port][7]);
      }
      height=Math.min(22,Math.max(10.2,9.72/ratio));
      const ahead=height*.168;
      this.lead+=(run.z-this.lead)*(1-Math.exp(-dt*10));
      const z=-this.lead-ahead;
      const x=ahead*.19+run.x*.12;
      camera.position.set(x-2.42,15.7,z+12.8);
      camera.lookAt(x,0,z);
      if(run.lane(run.row).type==='water' && !run.dead) hero.root.position.y+=.166;
      if(run.reason==='water' && run.dead) hero.root.position.y-=Math.min(run.crash*2,1.4);
      if(run.dead && run.crash<.265) camera.position.x+=.122*Math.sin(run.crash*65)*(1-run.crash/.265);
      if(dt>0 && dt<.1 && this.quality>.72) {
        this.fpsSamples++;
        if(dt>.026) this.slow++;
        if(this.fpsSamples>=120) {
          if(this.slow>66) { this.quality*=.815; this.resize(); }
          this.slow=this.fpsSamples=0;
        }
      }
    }
    camera.left=-height*ratio/2;
    camera.right=-camera.left;
    camera.top=height/2;
    camera.bottom=-camera.top;
    camera.updateProjectionMatrix();
    this.shadow.position.set(hero.root.position.x,menu?.004:.051,hero.root.position.z);
    this.shadow.scale.set(.486-hero.root.position.y*.127,.255,1);
    this.shield.visible=!menu && !run.dead && (run.shield>0||run.grace>0);
    this.shield.position.copy(hero.root.position);
    this.shield.position.y+=.472+.122*Math.sin(this.clock*8);
    this.effects(dt,menu);
    this.renderer.render(this.scene,camera);
  }
}
