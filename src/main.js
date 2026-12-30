import {Voyage} from './run.js';
import {loadFace} from './sailor.js';
import {Harbor} from './view.js';
import {tasks,costs} from './catalog.js';
import {dictionary} from './words.js';
import {data,save,daily,advance,bytes,loadSfx,unlock,sound,music,levels,native,consent,advert,menuBanner} from './services.js';
import {render,status,toast} from './panels.js';

const ui=document.getElementById('ui');
const state={mode:'boot',run:null,tab:0,offer:null};
const directions={up:[0,1],left:[-1,0],right:[1,0],down:[0,-1]};
let view,busy=false,gesture=null;
const words=()=>dictionary(data.language);
function page(mode) {
  gesture=null;
  state.mode=mode;
  menuBanner(mode==='home' && data.games>=5);
  state.offer=null;
  render(state);
  if(mode==='play') status(state.run);
}
function clearPreview() {
  view.hero.dress(data.look);
}
function home() {
  save();
  clearPreview();
  music(0);
  page('home');
}
function start() {
  data.games++;
  state.record=false;
  state.doubled=0;
  state.run=new Voyage(Math.random()*4294967296>>>0,event);
  view.bind(state.run);
  clearPreview();
  music(1);
  page('play');
  sound('swish');
  save();
}
function event(name,value) {
  const run=state.run;
  switch(name) {
    case 'jump': sound('jump',.56,1+Math.random()*.09); break;
    case 'land': sound('land',.4); break;
    case 'raft': sound('blub',.52); break;
    case 'blocked': sound('stomp',.36); break;
    case 'warn': sound('warn',.68); break;
    case 'save':
      sound('spring');
      view.burst(['#6fffd4','#fff9db']);
      break;
    case 'crash':
      sound(value==='water'?'splash':'dizzy',.92);
      view.burst(value==='water'?['#e7fcff','#6ee8ff']:['#ffda31','#fffce4'],16,true);
      page('crash');
      save();
      break;
    case 'port':
    case 'coin':
    case 'spinach':
    case 'distance':
      data.coins+=value;
      if(name==='distance') advance(0);
      if(name==='spinach') {
        advance(1);
        sound('heal');
        view.burst(['#c5ff54','#41df80']);
        toast(words().shield+' +1');
      }
      if(name==='coin') {
        advance(2);
        sound('full');
        view.burst(['#ffbe19','#fff39b'],9,true);
      }
      if(name==='port') {
        sound('check');
        view.burst(['#ed4356','#8fefff','#ffcd27','#e3ff74'],23,true);
        toast('⚓ '+words().port+' '+(run.leg+1)+'  •  +30');
        music((run.leg+1)%2);
      }
      if(run.score>data.best) {
        state.record=true;
        data.best=run.score;
      }
      data.distance=Math.max(data.distance,run.far);
      save();
      break;
  }
}
function pause() {
  if(state.mode!=='play') return;
  state.run.queue.length=0;
  page('pause');
  save();
}
function back() {
  if(busy || !view) return true;
  if(state.offer) page(state.mode);
  else if(state.mode==='play') pause();
  else if(state.mode==='pause') page('play');
  else if(state.mode==='home') return false;
  else if(state.mode!=='crash') home();
  return true;
}
window.roadBack=back;
function fullscreen() {
  if(native) return;
  const doc=document.documentElement;
  const toggle=document.fullscreenElement?document.exitFullscreen?.():doc.requestFullscreen?.();
  toggle?.catch(()=>{});
}
async function withAd(slot,onReward) {
  if(busy) return;
  if(slot && !native) { toast(words().adOnly); return; }
  busy=true;
  document.body.classList.add('busy');
  const result=await advert(slot);
  busy=false;
  document.body.classList.remove('busy');
  if(!slot||result==='ok') {
    onReward();
    save();
  } else toast(words()[result]);
}
function offer(label,onReward) {
  state.offer={label,onReward};
  render(state);
}
function equip() {
  const tab=state.tab;
  data.look[tab]=state.tryOn[tab];
  if(tab===0) data.look[1]=0;
  state.tryOn=data.look.slice();
  save();
  view.hero.dress(data.look);
  view.burst(['#ffca19','#fffaee'],12,true);
  sound('buy');
  render(state);
}
function purchase(action) {
  const tab=state.tab,index=state.tryOn[tab],id=tab+'-'+index;
  const price=costs[tab][index];
  if(!price || data.owned[id]) { equip(); return; }
  if(price<0 && action==='exclusive') {
    withAd(2,()=>{
      data.watches[id]=(data.watches[id]||0)+1;
      if(data.watches[id]>=-price) { data.owned[id]=true; equip(); }
      else { sound('lit'); render(state); }
    });
  } else if(price>0 && data.coins>=price) {
    data.coins-=price;
    data.owned[id]=true;
    equip();
  } else {
    sound('deny');
    toast('★ '+data.coins+' / '+price);
  }
}
function claim(i,twice) {
  const day=daily(),task=tasks[i];
  const allowed=()=>day===daily() && !day.paid[i] && day.progress[i]>=task.goal;
  if(!allowed()) { render(state); return; }
  function grant() {
    if(!allowed()) { render(state); return; }
    day.paid[i]=true;
    data.coins+=task.reward*(twice?2:1);
    sound('gold');
    save();
    render(state);
  }
  if(twice) withAd(2,grant);
  else grant();
}
function act(action) {
  if(busy||!view) return;
  const run=state.run;
  if(directions[action]) {
    if(state.mode==='play') run.move(...directions[action]);
    return;
  }
  const t=words();
  const [key,value]=action.split('-');
  const i=Number(value);
  sound('click',.5);
  switch(key) {
    case 'start': start(); break;
    case 'resume': page('play'); break;
    case 'pause': pause(); break;
    case 'back': back(); break;
    case 'home': if(state.mode==='over') withAd(0,home); else home(); break;
    case 'restart': withAd(0,start); break;
    case 'sound':
      data.sound=(data.sound+1)%3;
      save();
      levels();
      render(state);
      break;
    case 'fullscreen': fullscreen(); break;
    case 'languages': page('languages'); break;
    case 'language': data.language=value; home(); break;
    case 'privacy': consent('privacy').then(()=>render(state)); break;
    case 'daily': sound('open',.55); page('daily'); break;
    case 'claim': case 'boost': claim(i,key==='boost'); break;
    case 'shop': sound('open',.55); state.tab=0; state.tryOn=data.look.slice(); page('shop'); break;
    case 'tab':
      state.tab=i;
      state.tryOn=data.look.slice();
      view.hero.dress(state.tryOn);
      render(state);
      break;
    case 'pick':
      sound('pop',.34);
      state.tryOn[state.tab]=i;
      if(state.tab===0) state.tryOn[1]=0;
      view.hero.dress(state.tryOn);
      if(state.tab===2) view.clock=0;
      render(state);
      break;
    case 'buy': case 'wear': case 'exclusive': purchase(key); break;
    case 'double': {
      const bonus=run.coins-state.doubled;
      if(bonus>0) withAd(2,()=>{
        data.coins+=bonus;
        state.doubled+=bonus;
        sound('gold');
        render(state);
      });
      break;
    }
    case 'continue':
      withAd(2,()=>{run.revive(true); page('play'); sound('heal');});
      break;
    case 'checkpoint':
      offer(t.checkpoint+' · '+t.port+' '+(run.leg+1),()=>{
        run.revive(false);
        view.lead=run.row;
        page('play');
        sound('heal');
      });
      break;
    case 'magShort':
      offer(t.magnet+' · '+t.short,()=>{run.shortMagnet=15; page('play'); sound('gold');});
      break;
    case 'magFull':
      withAd(2,()=>{run.magnet=1; page('play'); sound('gold');});
      break;
    case 'approve': {
      const grant=state.offer?.onReward;
      page(state.mode);
      if(grant) withAd(1,grant);
      break;
    }
  }
}
function input() {
  ui.addEventListener('click',e=>{
    const button=e.target.closest('button');
    if(button && !button.classList.contains('dir')) act(button.dataset.act);
  });
  window.addEventListener('pointerdown',e=>{
    unlock();
    if(state.mode!=='play'||busy) return;
    const button=e.target.closest('button');
    if(button) {
      if(button.classList.contains('dir')) { e.preventDefault(); act(button.dataset.act); }
      return;
    }
    if(e.isPrimary) gesture={x:e.clientX,y:e.clientY,id:e.pointerId};
  });
  window.addEventListener('pointercancel',()=>gesture=null);
  window.addEventListener('pointerup',e=>{
    if(!gesture||gesture.id!==e.pointerId||state.mode!=='play') return;
    const x=e.clientX-gesture.x,y=e.clientY-gesture.y;
    gesture=null;
    if(Math.max(Math.abs(x),Math.abs(y))<18) act('up');
    else if(Math.abs(x)>Math.abs(y)) act(x>0?'right':'left');
    else act(y>0?'down':'up');
  });
  const keys={arrowup:'up',w:'up',' ':'up',arrowleft:'left',a:'left',arrowright:'right',d:'right',arrowdown:'down',s:'down'};
  window.addEventListener('keydown',e=>{
    if(busy) return;
    unlock();
    const k=e.key.toLowerCase();
    if(k==='o'&&!e.repeat) fullscreen();
    if(k==='escape'||k==='p') { if(!e.repeat) back(); return; }
    if(state.mode==='home'&&['enter',' '].includes(k)) {
      e.preventDefault();
      if(!e.repeat) start();
    } else if(state.mode==='play'&&keys[k]) {
      e.preventDefault();
      act(keys[k]);
    }
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden) { pause(); save(); }
    else if(state.mode==='daily') render(state);
  });
  window.addEventListener('pagehide',save);
}
class Road extends Phaser.Scene {
  constructor() { super('Road'); this.accumulated=0; }
  create() {
    input();
    document.body.classList.add('loaded');
    home();
    consent().then(()=>{if(state.mode==='languages')render(state);});
  }
  update(time,delta) {
    const dt=Math.min(.066,delta/1000);
    const {run,mode}=state;
    if(mode==='play'||mode==='crash') {
      this.accumulated+=dt;
      while(this.accumulated>=1/90) {
        run.tick(1/90);
        this.accumulated-=1/90;
      }
      if(run.dead && run.crash>.71) {
        page('over');
        if(state.record) sound('check');
      } else if(!run.dead) status(run);
    }
    if(state.mode==='pause'||state.mode==='over') {
      if(this.still===state.mode && this.lastWidth===innerWidth && this.lastHeight===innerHeight) return;
    }
    this.lastWidth=innerWidth;
    this.lastHeight=innerHeight;
    this.still=state.mode;
    view.draw(dt,state.mode);
  }
}
function progress(n) {
  document.querySelector('#boot progress').value=n;
  document.getElementById('paint').style.clipPath='inset(0 '+(100-n)+'% 0 0)';
}
async function boot() {
  progress(9);
  let done=9;
  const step=n=>value=>{done+=n;progress(done);return value;};
  const img=new Image();
  img.src='assets/cover.png';
  const [head]=await Promise.all([
    bytes('popeye-kafa.glb').then(step(23)).then(loadFace).then(step(25)),
    loadSfx().catch(()=>{}).then(step(16)),
    img.decode().catch(()=>{}).then(step(15))
  ]);
  view=new Harbor(document.getElementById('sea'),head,data.look);
  progress(100);
  await new Promise(resolve=>setTimeout(resolve,155));
  new Phaser.Game({
    type:Phaser.HEADLESS,parent:'engine',width:1,height:1,scene:Road,
    banner:false,audio:{noAudio:true},input:{keyboard:false,touch:false,mouse:false},
    fps:{target:60,smoothStep:false}
  });
}
boot().catch(error=>{
  console.error(error);
  document.getElementById('boot').innerHTML='<button type="button">↻ '+words().again+'</button>';
  document.querySelector('#boot button').onclick=()=>location.reload();
});
