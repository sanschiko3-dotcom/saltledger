import {newGame,recordCatch,evaluateContracts} from './ledger.js';
import {createSea} from './sea.js';
import {SPECIES} from './species.js';
import {RODS} from './tackle.js';
import {hookFish} from './fight.js';

function addJournal(state,count=14){
  SPECIES.slice(0,count).forEach((species,index)=>{
    if(!state.journal[species.id]) state.journal[species.id]={found:true,recordWeight:1.4+index*.31,count:1+(index%4)};
  });
}

export function stageShot(name,seed=7){
  const state=newGame(seed);
  state.day=5;
  state.coins=680;
  state.debt=2300;
  state.ground=name==='fight'?3:1;
  state.unlockedGrounds=[1,2,3,4];
  state.earned=1720;
  state.upgrades={braid:2,winch:1,hooks:1,sinkers:2,hold:1,charts:1,hull:1,mast:1,lantern:1,scales:2,chum:1,grip:1,sail:1,lens:1,net:1,rest:1,barometer:1,luck:2};
  state.bait={worm:13,shrimp:7,squid:3,pearl:1};
  state.dayLog=[];
  for(let i=0;i<7;i++){
    const fish=SPECIES[(i*3+4)%SPECIES.length];
    recordCatch(state,{speciesId:fish.id,kg:1.2+i*.37,coins:fish.baseValue+17,record:true},true);
  }
  addJournal(state);
  evaluateContracts(state);
  const sea=createSea(seed,state.ground);
  sea.minute=1015;
  sea.phase=name==='storm'?'storm':'breeze';
  sea.stormCountdown=55;
  const storm=name==='storm';
  if(storm) state.damage={hull:28,mast:36,lantern:60};
  let fight=null;
  if(name==='fight'||storm){
    const species=SPECIES[15];
    fight=hookFish({state:'bite',hookRemaining:1,distance:46},species,RODS[1],seed);
    fight.distance=44;
    fight.depth=1.5;
    fight.stamina=species.stamina*.72;
    fight.tension=storm?103:112;
    fight.zone='danger';
  }
  const screen=name==='ledger'?'shop':name==='grounds'?'grounds':storm?'storm':'fishing';
  return {state,sea,fight,screen,radioLine:storm?'Mara: Wren, the mast is taking water. Head in while we still can.':'Mara: Easy now, Wren. Keep that line clear of the rocks.',banner:name==='fight'?'HOOKED • '+SPECIES[15].name+' • 8.4 kg':null,stormCostText:'HEAD IN: lose this fish and spend 19 min reaching port. PRESS ON: hull, mast and lantern take storm damage; repairs cost 2 c per point.',particles:Array.from({length:16},(_,i)=>({x:500+(i%8)*22,y:300+Math.floor(i/8)*26+(i%3)*7,size:2.5+(i%3),colour:'#d8e8da99'}))};
}
