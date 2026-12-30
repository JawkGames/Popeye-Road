import {tasks} from './catalog.js';
import {lines} from './words.js';

const native=window.Capacitor?.isNativePlatform?.()===true || !!window.androidBridge;
const key="jawk.road.1";
let previous={};
try { previous=JSON.parse(localStorage.getItem(key))||{}; } catch {}
const auto=(navigator.languages||[navigator.language]).map(l=>l.split('-')[0]).find(l=>lines[l]);
const data={
  language:auto||'en',sound:0,coins:0,best:0,distance:0,look:[0,0,0,0],
  owned:{},watches:{},today:null,games:0,...previous
};
function save() {
  try { localStorage.setItem(key,JSON.stringify(data)); } catch {}
}
function daily() {
  const d=new Date();
  const id=[d.getFullYear(),d.getMonth(),d.getDate()].join('-');
  if(data.today?.id!==id) {
    data.today={id,progress:tasks.map(()=>0),paid:tasks.map(()=>false)};
    save();
  }
  return data.today;
}
function advance(i) {
  const day=daily();
  day.progress[i]=Math.min(tasks[i].goal,day.progress[i]+1);
}
async function bytes(path) {
  const result=await fetch('assets/'+path);
  if(!result.ok) throw Error(path+' '+result.status);
  return result.arrayBuffer();
}
const songs=['gull','coral'].map(k=>{
  const a=new Audio('assets/'+k+'.ogg');
  a.loop=true;
  a.volume=.27;
  a.preload='auto';
  return a;
});
let mute=false,scene=0,context;
const raw=new Map(),clips=new Map();
async function loadSfx() {
  const pack=await bytes('sounds.bin');
  const n=new DataView(pack).getUint16(0,true);
  const map=JSON.parse(new TextDecoder().decode(new Uint8Array(pack,2,n)));
  for(const [name,[from,len]] of Object.entries(map)) raw.set(name,pack.slice(2+n+from,2+n+from+len));
}
function levels() {
  const paused=document.hidden||mute;
  if(context) {
    if(paused || data.sound===2) context.suspend().catch(()=>{});
    else if(context.state==='suspended') context.resume().catch(()=>{});
  }
  songs.forEach((a,i)=>{
    if(paused||data.sound||i!==scene) a.pause();
    else if(a.paused) a.play().catch(()=>{});
  });
}
function unlock() {
  if(!context && window.AudioContext) context=new AudioContext({latencyHint:'interactive'});
  if(context && raw.size) {
    for(const [k,clip] of raw) context.decodeAudioData(clip).then(buffer=>clips.set(k,buffer)).catch(()=>{});
    raw.clear();
  }
  levels();
}
function sound(name,volume=.68,pitch=1) {
  if(!clips.has(name)||mute||document.hidden||data.sound===2) return;
  const source=context.createBufferSource(),gain=context.createGain();
  source.buffer=clips.get(name);
  source.playbackRate.value=pitch;
  gain.gain.value=volume;
  source.connect(gain).connect(context.destination);
  source.start();
}
function music(id) { scene=id; levels(); }
document.addEventListener('visibilitychange',levels);
let plugin,privacy=false;
const invoke=(method,args={})=>plugin?.[method]?plugin[method](args):window.Capacitor.nativePromise('RoadAds',method,args);
async function consent(method='start') {
  if(!native) return;
  try {
    plugin=window.Capacitor.Plugins?.RoadAds;
    privacy=(await invoke(method)).privacy;
  } catch { privacy=false; }
}
function menuBanner(visible) {
  if(native) invoke('menuBanner',{visible}).catch(()=>{});
}
let lastBreak=Date.now(),lastReward=0,showing=false;
async function advert(slot) {
  if(!native || showing) return 'offline';
  const now=Date.now();
  if(slot===0 && (data.games<3 || now-lastBreak<115000 || now-lastReward<65000)) return 'skip';
  showing=mute=true;
  levels();
  try {
    const result=await invoke('show',{slot});
    if(!result.shown) return 'offline';
    if(slot===0) lastBreak=Date.now();
    else lastReward=Date.now();
    return slot===0||result.reward?'ok':'adFail';
  } catch { return 'offline'; }
  finally { showing=mute=false; levels(); }
}
export {data,save,daily,advance,bytes,loadSfx,unlock,sound,music,levels,native,privacy,consent,advert,menuBanner};
