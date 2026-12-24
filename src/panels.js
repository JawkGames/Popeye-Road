import {data,daily,native,privacy} from './services.js';
import {dictionary,languages} from './words.js';
import {costs,labels,suits,colors,trails,tasks} from './catalog.js';

const paths={
  play:'M7 4L20 12 7 20Z',
  pause:'M7 4V20M17 4V20',
  full:'M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15',
  home:'M2 11L12 3 22 11M5 10V21H10V15H14V21H19V10',
  shop:'M8 4L3 6 1 11 6 13 7 11V21H17V11L18 13 23 11 21 6 16 4Q12 11 8 4Z',
  gift:'M3 8H21V12H3ZM5 12V21H19V12M12 8V21M12 8C1 8 6 -3 12 8C18 -3 23 8 12 8',
  lang:'M22 12A10 10 0 1 1 2 12 10 10 0 1 1 22 12M2 12H22M12 2Q3 12 12 22Q21 12 12 2',
  x:'M5 5L19 19M19 5L5 19',
  left:'M20 12H4M11 5L4 12 11 19',
  up:'M12 21V3M4 11L12 3 20 11',
  right:'M4 12H20M13 5L20 12 13 19',
  down:'M12 3V21M4 13L12 21 20 13',
  ad:'M2 5H22V19H2ZM10 9L15 12 10 15Z',
  check:'M3 12L9 18 21 5',
  retry:'M4 10A8.6 8.6 0 1 1 6 18M4 4V10H10',
  loud:'M3 9H7L12 4V20L7 15H3ZM16 9Q19 12 16 15M19 5Q26 12 19 19',
  fx:'M3 9H7L12 4V20L7 15H3ZM16 9Q19 12 16 15',
  mute:'M3 9H7L12 4V20L7 15H3ZM16 9L22 15M22 9L16 15',
  medal:'M6 3H18V8Q18 15 12 15T6 8ZM6 5H2Q2 12 8 12M18 5H22Q22 12 16 12M12 15V20M7 21H17',
  magnet:'M4 4V13A8 8 0 0 0 20 13V4H14V13A2 2 0 0 1 10 13V4ZM4 9H10M14 9H20'
};
const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}" stroke-width="${name==='pause'?5:2.55}" fill="${name==='play'?'currentColor':'none'}"/></svg>`;
const coin='<b class="coin">★</b>';
const button=(action,content,css='',title='')=>`<button type="button" class="${css}" data-act="${action}" ${title?'aria-label="'+title+'"':''}>${content}</button>`;
const round=(action,name,title,css='')=>button(action,icon(name),'round '+css,title);
const money=n=>`<span class="money">${coin} ${n}</span>`;
const ad=(action,txt,c='blue')=>button(action,`${icon('ad')}<span>${txt}</span>`,c+' reward');
const close=()=>round('back','x',dictionary(data.language).cancel,'red close');
const panel=(title,content,cls='')=>`<section class="modal"><div class="panel ${cls}"><header>${title}</header>${close()}${content}</div></section>`;
function speaker(t) {
  return round('sound',['loud','fx','mute'][data.sound],t.sound)+
    (data.sound===1?'<small class="effects">FX</small>':'');
}
function bar(t,play=false) {
  return `<div class="bar">
    <div>${play?round('pause','pause',t.pause):speaker(t)}</div>
    ${play?'<div id="points"></div>':''}
    <div class="wallet">${money(data.coins)}
      ${native?'':round('fullscreen','full','O','expand')}</div></div>`;
}
function landing(t) {
  const d=daily();
  const dot=tasks.some((task,i)=>!d.paid[i]&&d.progress[i]>=task.goal)?'<b class="dot"></b>':'';
  return `${bar(t)}<div id="dock">
    <div class="medal">${icon('medal')} ${data.best} <i></i> ${data.distance} m</div>
    ${button('start',icon('play')+t.play,'green play')}
    <nav>${button('shop',icon('shop')+'<span>'+t.shop+'</span>','navbtn')}
    ${button('daily',icon('gift')+'<span>'+t.daily+'</span>'+dot,'navbtn gold')}
    ${round('languages','lang',t.language)}</nav>
    </div>`;
}
function controls(t) {
  return `${bar(t,true)}<div id="power"></div>
    <div id="guide">${t.hint}</div>
    <nav id="pad" dir="ltr">${['left','up','down','right'].map(n=>round(n,n,n,'dir '+n)).join('')}</nav>`;
}
function closet(t,state) {
  const tab=state.tab,index=state.tryOn[tab];
  const id=tab+'-'+index,price=costs[tab][index];
  const owned=price===0||data.owned[id];
  const wearing=data.look[tab]===index;
  let action;
  if(wearing) action=button('none',icon('check')+t.using,'worn');
  else if(owned) action=button('wear',t.wear,'green');
  else if(price>0) action=button('buy',t.buy+' '+money(price),'gold'+(data.coins<price?' poor':''));
  else action=ad('exclusive',t.watch+' · '+(data.watches[id]||0)+'/3');
  const tiles=costs[tab].map((cost,i)=>{
    let css='item'+(index===i?' active':'');
    const paid=cost===0 || data.owned[tab+'-'+i];
    let fill=['linear-gradient(130deg,'+suits[i%suits.length][0]+' 52%,'+suits[i%suits.length][2]+' 53%)',colors[i]||'#218ec2','#2588c1',trails[i]?.length?'linear-gradient(135deg,'+trails[i].join()+')':'#245381'][tab];
    const badge=paid?icon('check'):cost<0?icon('ad'):coin;
    return button('pick-'+i,`<b style="background:${fill}">${labels[tab][i]}</b><small>${badge}</small>`,css);
  }).join('');
  return `<div class="shopbar">${money(data.coins)}${close()}</div>
    <section class="locker"><nav>${['suit','color','hop','trail'].map((key,i)=>button('tab-'+i,t[key],tab===i?'gold':'')).join('')}</nav>
    <div class="tiles" dir="ltr">${tiles}</div><div class="purchase">${action}</div></section>`;
}
function missions(t) {
  const day=daily();
  return panel(t.daily,tasks.map(({goal,reward},i)=>{
    const n=day.progress[i];
    const claim=button('claim-'+i,t.claim+' '+money(reward),'green');
    const twice=ad('boost-'+i,'×2 '+money(reward*2));
    return `<article><strong>${[t.walk,t.greens,t.collect][i]}</strong><div class="progress"><progress value="${n}" max="${goal}"></progress>${n}/${goal}</div>
    ${day.paid[i]?'<b>✓ '+t.claimed+'</b>':n>=goal?'<nav>'+claim+twice+'</nav>':money(reward)}</article>`;
  }).join(''),'quests');
}
function language(t) {
  return panel(t.language,`<div class="languages">${languages.map(([code,name])=>button('language-'+code,name,data.language===code?'gold':'')).join('')}</div>
  ${privacy?button('privacy',t.privacy,'text'):''}`);
}
function pause(t,run) {
  const offers=run.magnet?'':`<article><strong>${t.magnet}</strong><nav>${ad('magShort',t.short)}${ad('magFull',t.stage)}</nav></article>`;
  return panel(t.pause,button('resume',icon('play')+t.resume,'green')+offers+
    `<nav>${round('home','home',t.home)}<div>${speaker(t)}</div>${round('restart','retry',t.again)}</nav>`,'pause');
}
function results(t,s) {
  const r=s.run;
  const bonus=r.coins-s.doubled;
  const stats=`<div class="summary"><b>${t.score}<em>${r.score}</em></b><b>${t.meters}<em>${r.far} m</em></b><b>${coin}<em>+${r.coins+s.doubled}</em></b></div>`;
  return panel(s.record?t.record:t.over,stats+
    (bonus>0?ad('double',t.double+'  +'+bonus,'gold'):'')+
    ad('continue',t.continue,'green')+
    ad('checkpoint',t.checkpoint+' · '+(r.leg+1))+
    `<nav>${round('home','home',t.home)}${button('restart',icon('retry')+t.again,'blue')}</nav>`,'results');
}
function render(s) {
  const t=dictionary(data.language);
  document.documentElement.lang=data.language;
  document.documentElement.dir=['ar','ur'].includes(data.language)?'rtl':'ltr';
  document.body.dataset.mode=s.mode;
  const menu=['home','shop','languages','daily'].includes(s.mode);
  document.body.classList.toggle('voyage',!menu);
  const pages={home:()=>landing(t),shop:()=>closet(t,s),daily:()=>missions(t),languages:()=>language(t),play:()=>controls(t),pause:()=>pause(t,s.run),crash:()=>'',over:()=>results(t,s)};
  let html=pages[s.mode]();
  if(s.offer) html+=panel(t.ad,`<h3>${s.offer.label}</h3>${ad('approve',t.watch,'green')}${button('back',t.cancel,'blue')}`,'offer');
  document.getElementById('ui').innerHTML=html;
}
function status(run) {
  const el=document.getElementById('points');
  if(!el) return;
  const combo=run.comboTime>0&&run.chain>1?'  ×'+run.chain:'';
  const stamp=run.score+'/'+run.far+combo;
  if(el.dataset.stamp!==stamp) {
    if(el.dataset.stamp && run.comboTime>.81) el.animate([{scale:1.11},{scale:1}],{duration:146});
    el.innerHTML=run.score+'<small>'+run.far+' m'+combo+'</small>';
    el.dataset.stamp=stamp;
  }
  const wallet=document.querySelector('.wallet .money');
  if(wallet.dataset.value!==String(data.coins)) {
    wallet.innerHTML=coin+' '+data.coins;
    wallet.dataset.value=data.coins;
  }
  const note=document.getElementById('guide');
  if(note.hidden!==(run.steps>0)) note.hidden=run.steps>0;
  const power=document.getElementById('power');
  const label=[run.shield?'🛡':run.grace>0?'🛟 '+Math.ceil(run.grace):'',run.magnet?'🧲':run.shortMagnet>0?'🧲 '+Math.ceil(run.shortMagnet):''].join(' ').trim();
  if(power.textContent!==label) power.textContent=label;
}
let timeout;
function toast(message) {
  const node=document.getElementById('notice');
  clearTimeout(timeout);
  node.textContent=message;
  node.classList.add('show');
  timeout=setTimeout(()=>node.classList.remove('show'),1800);
}
export {render,status,toast};
