export const LEG = 24;
export const EDGE = 3;
export const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
export const mod = (x,n) => ((x%n)+n)%n;
export function random(seed) {
  return () => {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
}

// Each group begins and ends on a bank. Sequences get longer at later ports.
const patterns = [
  ['..r.rR..','r.r..w..','r.rR..r.'],
  ['.rw.w.r.', 'rR..ww..', 'w.w.rR..'],
  ['r.t..Rr.','rR.t..w.','w..t.rr.'],
  ['rRs..ww.','wt.rR.r.','R.rst.r.'],
  ['rrR.t.w.','w.wR.rs.','t.rr.ww.']
];
const kinds = {'.':'bank',r:'car',R:'truck',s:'scooter',w:'water',t:'rail'};
export function makeLane(seed,row) {
  const rng = random(seed ^ Math.imul(row+1,2654435761));
  const port = Math.floor(Math.max(0,row)/LEG);
  const part = mod(row,LEG);
  const block = Math.floor(row/8);
  const choices = patterns[Math.min(4,port + (part >= 16 ? 1:0))];
  const pick = random(seed ^ Math.imul(block+7,13331))();
  const code = row <= 1 || !part ? '.' : choices[Math.floor(pick*choices.length)][row%8];
  const type = kinds[code];
  const sign = (rng()<.5?-1:1);
  const level = Math.min(port,10);
  const lane = {row,port,type,sign,seed:rng()*10000|0,blockers:[],item:null,objects:[],speed:0,warning:false};
  if (type==='bank') {
    if (row>2 && part && part%8!==7 && part%8!==0 && rng()<.74) {
      lane.blockers.push(sign*(1+Math.floor(rng()*3)));
      if (level>1 && rng()<.5) lane.blockers.push(-sign*(2+Math.floor(rng()*2)));
    }
  } else {
    const [width,spacing,pace] = {
      car:[1.29,4.9+rng()*1.7,1.45+rng()*.86],
      truck:[2.03,6.3+rng()*1.5,1.29+rng()*.65],
      scooter:[.86,5.3+rng()*1.5,2.75+rng()*.45],
      water:[2.52,3.8+rng()*.52,.75+rng()*.43],
      rail:[6.65,38+rng()*12,7.1]
    }[type];
    lane.speed = sign*pace*(1+.047*level);
    lane.width=width;
    lane.span=spacing*Math.ceil(18/spacing);
    const start = rng()*spacing;
    for(let i=0;i<Math.ceil(18/spacing);i++) {
      const initial = start + i*spacing - lane.span/2;
      lane.objects.push({initial,x:initial,variant:Math.floor(rng()*6)});
    }
  }
  if (row>=1 && part && type!=='rail' && type!=='water' && (rng()<.34 || row===1 || part===9 || part===19)) {
    const x = row===1 ? 0 : Math.floor(rng()*7)-3;
    lane.item = {kind:part===9 || part===19?'spinach':'coin',x:lane.blockers.includes(x)?0:x};
  }
  return lane;
}

export class Voyage {
  constructor(seed, emit) {
    this.seed = seed;
    this.emit = emit;
    this.lanes = new Map();
    this.t = 0;
    this.x = this.row = this.z = this.height = this.far = this.score = this.coins = 0;
    this.chain = this.comboTime = this.shield = this.grace = this.magnet = 0;
    this.shortMagnet = 0;
    this.taken = new Set();
    this.queue = [];
    this.hop = null;
    this.face = Math.PI;
    this.steps = this.air = this.land = this.crash = 0;
    this.dead = false;
    this.leg = 0;
    this.sync();
  }
  lane(row) {
    if(!this.lanes.has(row)) this.lanes.set(row,makeLane(this.seed,row));
    return this.lanes.get(row);
  }
  sync() {
    for(let r=this.row-12;r<=this.row+23;r++) {
      const lane = this.lane(r);
      let warning = false;
      for(const o of lane.objects) {
        o.x = mod(o.initial+this.t*lane.speed+lane.span/2,lane.span)-lane.span/2;
        if(lane.type==='rail' && o.x*lane.sign > -15 && o.x*lane.sign < 6.7) warning=true;
      }
      if(warning && !lane.warning && Math.abs(r-this.row)<6) this.emit('warn');
      lane.warning = warning;
    }
    for(const r of this.lanes.keys()) if(r<this.row-13 || r>this.row+24) this.lanes.delete(r);
  }
  move(dx,dr) {
    if(this.dead || this.queue.length>=2) return;
    this.queue.push([dx,dr]);
  }
  launch() {
    const [dx,dr] = this.queue.shift();
    const row = this.row+dr;
    const toX = Math.round(this.x)+dx;
    if(Math.abs(toX)>EDGE || row<Math.max(this.leg*LEG,(this.backLimit??this.far)-6) || this.lane(row).blockers.includes(toX)) {
      this.emit('blocked');
      return;
    }
    this.face = Math.atan2(dx,-dr);
    this.hop = {x:this.x,z:this.row,toX,row,age:0,duration:.235,number:this.steps+1};
    this.steps = this.hop.number;
    this.emit('jump');
  }
  collect(lane) {
    if(!lane.item || this.taken.has(lane.row)) return;
    const d = Math.abs(this.x-lane.item.x);
    if(d>.51 && !((this.magnet || this.shortMagnet>0) && d<=2.5)) return;
    this.taken.add(lane.row);
    if(lane.item.kind==='spinach') {
      this.shield = 1;
      this.score += 25;
      this.pay(8,'spinach');
    } else {
      this.score += 10;
      this.pay(4,'coin');
    }
  }
  pay(n,kind) {
    this.coins += n;
    this.emit(kind,n);
  }
  arrive() {
    this.land=.13;
    if(this.lane(this.row).type==='water') this.emit('raft');
    this.collect(this.lane(this.row));
    this.emit('land');
    if(this.backLimit!==undefined) this.backLimit=Math.max(this.backLimit,this.row);
    if(this.row<=this.far) return;
    this.far = this.row;
    this.chain=this.comboTime>0 ? Math.min(5,this.chain+1) : 1;
    this.comboTime=.93;
    this.score += 10*this.chain;
    this.pay(this.chain===5?2:1,'distance');
    if(this.row%LEG===0) {
      this.leg++;
      this.magnet=0;
      this.score+=100;
      this.pay(30,'port');
      for(const r of this.taken) if(r<this.row) this.taken.delete(r);
    }
  }
  hit(kind) {
    if(this.grace>0) return;
    if(this.shield) {
      this.shield=0;
      this.grace=2.45;
      this.x = clamp(this.x,-EDGE,EDGE);
      this.emit('save');
      return;
    }
    this.dead=true;
    this.reason=kind;
    this.queue.length=0;
    this.crash=0;
    this.emit('crash',kind);
  }
  revive(full) {
    if(!this.dead) return;
    if(!full) {
      this.row = this.leg*LEG;
      this.x=0;
      this.backLimit = this.row;
    } else {
      this.x=clamp(Math.round(this.x),-EDGE,EDGE);
    }
    this.z=this.row;
    if(full) this.collect(this.lane(this.row));
    this.height=this.air=this.crash=this.chain=this.comboTime=0;
    this.dead=false;
    this.hop=null;
    this.face=Math.PI;
    this.grace=3;
    this.sync();
  }
  tick(dt) {
    if(this.dead) { this.crash+=dt; return; }
    this.t+=dt;
    this.land=Math.max(0,this.land-dt);
    this.comboTime=Math.max(0,this.comboTime-dt);
    this.grace=Math.max(0,this.grace-dt);
    this.shortMagnet = Math.max(0,this.shortMagnet-dt);
    this.sync();
    if(!this.hop && this.queue.length) this.launch();
    const h = this.hop;
    if(h) {
      h.age+=dt;
      const p = Math.min(1,h.age/h.duration);
      const s=p*p*(3-2*p);
      this.air=p;
      this.x=h.x+(h.toX-h.x)*s;
      this.z=h.z+(h.row-h.z)*s;
      this.height=4*p*(1-p)*.68;
      if(p<1) return;
      this.row=h.row;
      this.air=0;
      this.hop=null;
    }
    const lane = this.lane(this.row);
    if(lane.type==='water') {
      const onBoard = lane.objects.some(o=>Math.abs(o.x-this.x)<lane.width*.5+.04);
      if(onBoard) this.x+=lane.speed*dt;
      if(!onBoard || Math.abs(this.x)>EDGE+.47) {
        this.x = clamp(this.x,-EDGE,EDGE);
        this.hit('water');
      }
    } else if(lane.objects.some(o=>Math.abs(o.x-this.x)<lane.width*.5+.16)) {
      this.hit(lane.type);
    }
    if(h && !this.dead) this.arrive();
  }
}
