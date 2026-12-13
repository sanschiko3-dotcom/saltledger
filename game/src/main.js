import {CONFIG,GROUNDS,getGround} from './config.js';
import {mulberry32,pick} from './random.js';
import {SPECIES,speciesForGround} from './species.js';
import {RODS,BAITS,UPGRADES,CONTRACTS} from './tackle.js';
import {createSea,updateSea} from './sea.js';
import {createCast,chargeCast,releaseCast,updateLure,offerBite,hookFish,updateFight,resolveCatch} from './fight.js';
import {newGame,loadGame,saveGame,recordCatch,sellAll,payDebt,buyUpgrade,buyBait,claimContract,repair,applyDamage,dayWorth,contractChecklist} from './ledger.js';
import {drawScene} from './render.js';
import {drawScreen} from './hud.js';
import {createInput} from './input.js';
import {createAudio} from './audio.js';
import {stageShot} from './shots.js';
const canvas=document.getElementById('game');
const ctx=canvas.getContext('2d');
const params=new URLSearchParams(location.search);
const seedArg=Number(params.get('seed'));
let seed=Number.isInteger(seedArg)?seedArg:Math.floor(Math.random()*0xffffffff);
let state=loadGame()||newGame(seed);
let sea=createSea(state.seed,state.ground),cast=createCast(),fight=null;
let screen='title',previous='fishing',caught=null,selectedGround=state.ground,charge=false,muted=false,last=performance.now(),radioLine='Mind the line, Wren. Every tide leaves something worth keeping.';
const input=createInput(canvas),audio=createAudio({shotMode:!!params.get('shot')});
function resize(){const scale=Math.min(innerWidth/1280,innerHeight/720);canvas.style.width=1280*scale+'px';canvas.style.height=720*scale+'px';}
addEventListener('resize',resize);resize();
function go(next){screen=next;saveGame(state);}
function say(line,event){radioLine=line;if(event)audio.play(event);}
function start(){state=loadGame()||newGame(seed);sea=createSea(state.seed,state.ground);cast=createCast();fight=null;go('fishing');}
function action(id){if(id==='begin'||id==='restart'||id==='confirm'){start();return;}if(id==='how-to-play'){go('how-to-play');return;}if(id==='back'||id==='pause'){go(screen==='pause'?previous:'pause');return;}if(id==='resume'){go('fishing');return;}if(id==='grounds'||id==='ledger'||id==='journal'){previous=screen;go(({grounds:'grounds',ledger:'shop',journal:'journal'})[id]);return;}if(id==='sell-all'){sellAll(state);audio.play('coin');return;}if(id==='pay-debt'){payDebt(state);if(!state.debt)go('victory');return;}if(id.startsWith('upgrade:'))buyUpgrade(state,id.slice(8));if(id.startsWith('bait:'))buyBait(state,id.slice(5));if(id.startsWith('contract:'))claimContract(state,id.slice(9));if(id.startsWith('ground:'))selectedGround=Number(id.slice(7));if(id.startsWith('travel:')){const g=getGround(Number(id.slice(7)));if(g&&state.unlockedGrounds.includes(g.id)){state.ground=g.id;sea=createSea(state.seed+state.day+g.id,g.id);sea.minute+=g.travelMinutes;go('fishing');}}if(id==='keep'||id==='release'){recordCatch(state,caught,id==='keep');caught=null;go('fishing');}if(id==='head-in'){go('shop');}if(id==='press-on'){go('fishing');}}
function update(dt){input.beginFrame();for(const id of input.consumeActions()){if(id==='mute'){muted=!muted;audio.setMuted(muted);}else if(id==='back'&&screen==='fishing'){previous='fishing';go('pause');}else if(id==='grounds'||id==='ledger'||id==='journal')action(id);else action(id);}
if(screen==='fishing'){updateSea(sea,dt,cast,state.bait);if(input.pointer.down||input.keys.has('Space')){charge=true;chargeCast(cast,dt,(input.pointer.x-640)/530);}if(charge&&(input.pointer.released||input.released.has('Space'))){charge=false;releaseCast(cast);audio.play('cast');}updateLure(cast,dt,input.steer,getGround(state.ground).depth[1]);if(cast.state==='bite'&&(input.pressed.has('Space')||input.pointer.pressed)){const fish=SPECIES.find(s=>s.id===cast.fishId);fight=hookFish(cast,fish,RODS.find(r=>r.id===state.rodId)||RODS[0],state.seed+state.day);if(fight){say('Hold steady, Wren. Let the runner spend itself.','bite');}}if(!fight){const shadow=sea.shadows.find(s=>offerBite(cast,s));if(shadow)say('There! Strike while the line is alive.','bite');}else{updateFight(fight,dt,{reel:input.reel,ease:!input.reel});if(fight.state==='landed'){caught=resolveCatch(fight,state.journal);go('catch');audio.play('catch');say('A fine one. The book will remember it.');fight=null;}else if(['snapped','escaped'].includes(fight.state)){fight=null;cast=createCast();say('The water took that one. Check your drag.','creak');}if(fight&&fight.zone==='danger')applyDamage(state,'hull',dt*2);}if(sea.phase==='front'&&screen==='fishing')go('storm');if(sea.ended){state.day++;sea=createSea(state.seed+state.day,state.ground);go('shop');}}
if(screen==='storm'||screen==='shop'||screen==='grounds'||screen==='journal'||screen==='how-to-play'||screen==='pause'){/* modal time is stopped */}saveGame(state);}
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;update(dt);input.beginFrame();drawScene(ctx,state,{sea,time:now/1000,cast,fight,particles:[]});drawScreen(ctx,state,{screen,sea,cast,fight,catch:caught,selectedGround,radioLine},input);input.endFrame();audio.update(dt,{sea,fight,reel:input.reel});}
if(params.has('shot')){
  const staged=stageShot(params.get('shot'),seed);
  state=staged.state;
  sea=staged.sea;
  fight=staged.fight;
  screen=staged.screen;
  drawScene(ctx,state,{sea,time:0,cast,fight,particles:staged.particles});
  drawScreen(ctx,state,{screen,sea,cast,fight,selectedGround:state.ground,radioLine:staged.radioLine||'Mara: Hold fast, Captain.',banner:staged.banner,shotMode:true,stormCostText:staged.stormCostText},null);
  window.__shotReady=true;
}else requestAnimationFrame(frame);
