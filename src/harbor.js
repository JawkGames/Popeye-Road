import {PI,box,ball,tube,ring,group,model} from './shapes.js';
import {random,LEG} from './run.js';

export const ports=[
  // Turf, pavement, ocean, foliage, tile, shop, haze, sunlight
  ['#83cc5a','#465571','#16b9d2','#329963','#e45837','#ffc969','#bfeafa','#fff3d6'],
  ['#f4d582','#63576b','#14c4b3','#299560','#1b9c9d','#fff0bb','#ffedbf','#ffe4aa'],
  ['#8cc698','#544c60','#3788bc','#13696a','#d35d49','#bad7dd','#cbe4ff','#ffd6b3'],
  ['#f6ab52','#67465a','#4999bd','#bc472b','#9f3848','#ffbb8a','#ffbeb0','#ffa96e'],
  ['#63a3b5','#334466','#2569b9','#246e92','#8957b9','#acbddb','#8c9be2','#9cbbff']
];
const cream='#ffefce', dark='#20304a', steel='#9eadba', yellow='#ffbe1e', red='#eb4341';
const paints=['#ef4235','#ffb517','#23bbc9','#5889ee','#7ec635','#ff7854'];
function wheel(p,x,z,r) {
  tube(p,'#172234',x,r,z,r,r,.115).rotation.x=PI/2;
  tube(p,cream,x,r,z+Math.sign(z)*.026,r*.64,r*.64,.105).rotation.x=PI/2;
  tube(p,steel,x,r,z+Math.sign(z)*.04,r*.31,r*.31,.1).rotation.x=PI/2;
}
function ride(p,kind,index) {
  const c=paints[index];
  if(kind==='water') {
    for(let i=-1;i<=1;i++) {
      tube(p,i===0?'#b96332':'#d78a44',0,.013,i*.241,.145,.145,2.47,9).rotation.z=PI/2;
      for(const sign of [-1,1]) tube(p,'#ffce87',sign*1.24,.013,i*.241,.118,.118,.025,9).rotation.z=PI/2;
    }
    for(const s of [-1,1]) box(p,'#fce6a0',s*.86,.034,0,.11,.28,.79,.04);
    return;
  }
  if(kind==='rail') {
    for(let i=0;i<3;i++) {
      const x=2.21*(1-i);
      box(p,dark,x,.23,0,2.22,.24,.69,.07);
      box(p,i===0?red:cream,x,.61,0,2.13,.74,.784,.114);
      box(p,'#146d84',x,.7,0,1.99,.315,.795,.058);
      box(p,yellow,x,.42,0,2.131,.086,.8);
      box(p,steel,x,.99,0,2.035,.119,.723,.053);
      for(const dx of [-.55,0,.55]) box(p,cream,x+dx,.695,0,.053,.328,.807);
      for(const s of [-1,1]) for(const dx of [-.72,.72]) wheel(p,x+dx,s*.333,.153);
    }
    for(const side of [-1,1]) ball(p,cream,3.28,.55,side*.21,.06);
    return;
  }
  const truck=kind==='truck', bike=kind==='scooter';
  if(bike) {
    for(const x of [-.269,.269]) wheel(p,x,.01,.15);
    box(p,c,0,.237,0,.8,.156,.287,.055);
    box(p,c,.219,.4,0,.182,.42,.3,.047).rotation.z=.22;
    box(p,dark,-.165,.39,0,.34,.106,.254,.046);
    tube(p,steel,.15,.592,0,.034,.034,.477).rotation.x=PI/2;
    ball(p,cream,.28,.535,0,.069);
    ball(p,c,-.064,.566,0,.134,.197,.124);
    ball(p,yellow,-.04,.805,0,.168,.174,.171);
    ball(p,dark,.047,.803,0,.104,.088,.169);
    return;
  }
  const length=truck?1.99:1.28;
  for(const side of [-1,1]) {
    for(const s of [-1,1]) wheel(p,s*(truck?.64:.38),side*.318,.165);
    box(p,cream,length*.5,.357,side*.202,.043,.104,.132,.018);
    box(p,red,-length*.5,.33,side*.228,.055,.086,.121,.02);
    box(p,steel,side*length*.49,.218,0,.102,.102,.647,.031);
  }
  box(p,c,0,.34,0,length,.292,.681,.088);
  const x=truck?.593:-.071;
  const w=truck?.566:.798;
  box(p,'#14516a',x,.563,0,w,.37,.604,.107);
  box(p,index%2?cream:c,x,.752,0,w*.92,.102,.605,.05);
  for(const s of [-1,1]) {
    for(const dx of [-.39,.04,.39]) box(p,c,x+w*dx,.592,s*.297,.042,.26,.025);
    box(p,'#75cadd',x+.12,.655,s*.305,.13,.021,.01);
    box(p,c,x+.242,.509,s*.36,.117,.083,.081,.036);
  }
  box(p,dark,length*.5,.324,0,.019,.09,.206);
  if(truck) {
    if(index%2) {
      box(p,cream,-.36,.68,0,1.226,.72,.69,.064);
      box(p,c,-.36,.55,0,1.23,.152,.7);
      for(const s of [-1,1]) ball(p,red,-.36,.79,s*.352,.17,.17,.018);
    } else {
      for(const s of [-1,1]) box(p,c,-.39,.521,s*.315,1.18,.204,.055);
      for(let i=-1;i<=1;i++) box(p,'#ce8941',-.38+i*.366,.58,0,.354,.328,.485,.037);
    }
  } else if(index===1) box(p,yellow,x,.851,0,.257,.119,.22,.038);
}
export function vehicle(parent,lane,o) {
  const m=model(parent,lane.type+o.variant,p=>ride(p,lane.type,o.variant));
  if(lane.sign<0) m.rotation.y=PI;
  return m;
}
function tree(p,palette,variant) {
  ball(p,palette[3],.136,.01,-.069,.474,.013,.302,12);
  ball(p,'#387455',.041,.026,-.04,.205,.009,.138,10);
  tube(p,'#95512d',0,.38,0,.086,.136,.8,8);
  if(variant===1) {
    for(let i=0;i<6;i++) {
      const pivot=group(p,0,1.12,0);
      pivot.rotation.y=PI*i/3;
      ball(pivot,i%2?palette[3]:'#8bc946',.31,0,0,.435,.104,.173,8).rotation.z=-.33;
    }
    tube(p,'#9e683b',0,.876,0,.079,.11,.557);
    ball(p,'#ffbf49',.075,1.046,.109,.115);
  } else {
    ball(p,palette[3],0,.86,0,.461,.529,.451,9);
    ball(p,palette[3],-.22,1.128,.037,.312,.357,.318,9);
    ball(p,variant===3?'#ff8a27':'#79be48',.172,1.19,.017,.32,.354,.297,8);
    for(const s of [-1,1]) ball(p,'#ff7343',s*.219,.972,.383,.055);
  }
}
function house(p,palette,i) {
  box(p,'#657169',.14,.012,-.07,1.84,.026,1.938,.012);
  const h=1.12+i*.41;
  box(p,palette[5],0,h*.5,0,1.54,h,1.71,.04);
  box(p,palette[4],0,h,0,1.73,.22,1.91,.064);
  box(p,cream,0,h+.125,0,1.48,.047,1.618);
  box(p,dark,0,.369,.86,.41,.74,.032);
  for(const s of [-1,1]) {
    for(let j=0;j<=i;j++) {
      box(p,'#287592',s*.486,.516+j*.448,.86,.301,.31,.025);
      box(p,cream,s*.486,.516+j*.448,.88,.032,.315,.02);
      box(p,cream,s*.486,.332+j*.448,.88,.37,.063,.076);
    }
    box(p,'#28648d',s*.783,h*.59,0,.035,h*.441,.653);
  }
  for(let j=-3;j<=3;j++) box(p,j%2?cream:palette[4],j*.219,.91,1.015,.22,.087,.492).rotation.x=.36;
}
function lighthouse(p) {
  ball(p,'#446e58',.172,.015,-.093,.83,.017,.716,14);
  for(let i=0;i<5;i++) tube(p,i%2?red:cream,0,.34+i*.57,0,.61-i*.05,.66-i*.05,.57,16);
  tube(p,dark,0,2.965,0,.558,.533,.165);
  tube(p,'#ffda69',0,3.296,0,.322,.333,.55);
  for(let i=0;i<6;i++) tube(p,dark,Math.cos(i*PI/3)*.336,3.303,Math.sin(i*PI/3)*.336,.025,.026,.64);
  tube(p,red,0,3.744,0,.054,.515,.39);
  ball(p,yellow,0,3.97,0,.079);
}
function base(p,type,palette,part,variant) {
  const bank=type==='bank',water=type==='water',track=type==='rail';
  box(p,water?palette[2]:bank?palette[0]:track?'#967065':palette[1],0,-.16,0,34,.32,1.004);
  if(bank) {
    for(const s of [-1,1]) {
      box(p,cream,0,.026,s*.464,34,.058,.082);
      for(let i=-6;i<=6;i++) box(p,'#dda86d',i+.5,.056,s*.464,.018,.006,.08);
    }
    if(part===0) {
      for(let i=-15;i<=15;i++) box(p,i%2?cream:dark,i*.29,.011,0,.29,.016,.177);
      for(const s of [-1,1]) {
        tube(p,cream,s*3.723,.831,0,.038,.047,1.69);
        ball(p,yellow,s*3.723,1.71,0,.075);
        box(p,red,s*3.946,1.458,0,.462,.283,.05,.019);
      }
    } else {
      const rng=random(817+variant);
      for(let i=0;i<28;i++) {
        const x=(rng()-.5)*15;
        box(p,i%2?'#ffe794':palette[3],x,.011,rng()*.72-.36,.049+rng()*.108,.017,.055);
      }
    }
  } else if(water) {
    for(let i=0;i<26;i++) box(p,i%2?'#98edfa':'#47d4dc',i*.83-10,.009,Math.sin(i*9+variant)*.39,.08+(i%6)*.05,.013,.028);
  } else if(track) {
    for(let i=-20;i<=20;i++) box(p,'#59403a',i*.47,.034,0,.167,.085,.896);
    for(const s of [-1,1]) box(p,steel,0,.087,s*.274,31,.08,.078);
  } else {
    for(let i=-8;i<=8;i++) box(p,'#f4eabc',i*1.51,.012,.482,.759,.016,.035);
    for(const s of [-1,1]) {
      box(p,yellow,s*3.73,.014,0,.057,.012,.95);
      for(let i=0;i<4;i++) box(p,cream,s*4.162,.013,.342-.224*i,.543,.012,.1);
    }
  }
}
export function makeRow(scene,lane) {
  const root=group(scene,0,0,-lane.row);
  const theme=lane.port%ports.length,palette=ports[theme];
  const part=lane.row%LEG===0?0:1;
  const id=lane.seed%3;
  model(root,['lane',theme,lane.type,part,id].join(),p=>base(p,lane.type,palette,part,id));
  if(lane.type==='bank') {
    for(const s of [-1,1]) {
      const style=(lane.seed+(s+1)*2)%6;
      const x=s*(style<3?5.57:4.57);
      if(!part && s===1) model(root,'beacon',lighthouse,5.54,0,0);
      else if(style<3 && lane.row%2===0) {
        model(root,'house'+theme+style,p=>house(p,palette,style),x,0,0).rotation.y=-s*.55;
      } else model(root,'tree'+theme,p=>tree(p,palette,theme),x,0,0);
    }
    for(const x of lane.blockers) model(root,'tree'+theme,p=>tree(p,palette,theme),x,0,0).scale.setScalar(.86);
  }
  if(lane.type==='water') {
    root.foam=model(root,'seafoam'+id,p=>{
      for(let i=0;i<12;i++) {
        const x=i*1.22-7.4;
        box(p,'#a5fff3',x,.018,Math.cos(i*3+id)*.372,.205,.012,.025);
      }
    });
  }
  if(lane.type==='rail') {
    const x=-3.67*lane.sign;
    model(root,'signal',p=>{
      tube(p,yellow,0,.59,0,.048,.064,1.25);
      box(p,dark,0,1.03,0,.37,.51,.184,.067);
      for(const s of [-1,1]) box(p,cream,0,1.374,0,.49,.086,.05).rotation.z=s*.662;
    },x,0,0);
    root.lamp=ball(root,red,x,1.041,.131,.142);
  }
  if(lane.item) {
    const can=lane.item.kind==='spinach';
    root.pickup=model(root,can?'can':'doubloon',p=>{
      if(can) {
        tube(p,'#13af55',0,0,0,.178,.178,.35);
        for(const s of [-1,1]) tube(p,cream,0,s*.16,0,.19,.19,.036);
        for(const s of [-1,1]) ball(p,cream,0,0,s*.175,.106,.108,.022);
        ball(p,'#1c873f',0,0,.193,.052,.078,.019).rotation.z=-.55;
        for(const s of [-1,1]) ball(p,'#78e448',s*.074,.241,0,.076,.137,.079).rotation.z=-s*.66;
      } else {
        tube(p,'#fe9c0c',0,0,0,.164,.164,.064,22).rotation.x=PI/2;
        for(const s of [-1,1]) {
          ring(p,'#ffe262',0,0,s*.032,.139,.022);
          box(p,'#fff187',0,0,s*.037,.1,.1,.019,.007).rotation.z=PI/4;
        }
      }
    },lane.item.x,.362,0);
  }
  return root;
}
