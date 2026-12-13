import {CONFIG,GROUNDS,getGround} from './config.js';
import {SPECIES,getSpecies} from './species.js';
import {BAITS,RODS,UPGRADES,CONTRACTS,FEATS,upgradeCost} from './tackle.js';
import {clockText} from './sea.js';
import {contractChecklist,dayWorth} from './ledger.js';
import {drawFish} from './render.js';
const paper='#eadbb7';
const brass='#c79855';
function text(ctx,value,x,y,size=18,colour=paper) {
  ctx.fillStyle=colour;
  ctx.font=size+'px Georgia';
  ctx.fillText(String(value),x,y);
}
function panel(ctx,x,y,width,height) {
  ctx.fillStyle='#0b202cef';
  ctx.fillRect(x,y,width,height);
  ctx.strokeStyle=brass;
  ctx.lineWidth=1;
  ctx.strokeRect(x+.5,y+.5,width-1,height-1);
}
function button(ctx,ui,id,label,x,y,width=180,disabled=false) {
  ctx.globalAlpha=disabled?.4:1;
  panel(ctx,x,y,width,38);
  text(ctx,label,x+12,y+25,17,brass);
  ctx.globalAlpha=1;
  ui?.register?.(id,x,y,width,38,undefined,disabled);
}
function meter(ctx,label,value,x,y,width,colour=brass) {
  text(ctx,label,x,y,16);
  ctx.fillStyle='#091922';
  ctx.fillRect(x,y+9,width,17);
  ctx.fillStyle=colour;
  ctx.fillRect(x,y+9,width*Math.max(0,Math.min(1,value)),17);
}
function checklist(ctx,state,ground,x,y) {
  text(ctx,'GROUND '+ground+' • CONTRACT ORDERS',x,y,18,brass);
  const contracts=CONTRACTS.slice((ground-1)*2,ground*2);
  let row=0;
  for(const contract of contracts) {
    text(ctx,contract.title+'  +'+contract.rewardCoins+' c',x,y+30+row++*26,17);
    for(const goal of contractChecklist(state,contract)) {
      const target=goal.type==='rarity'?goal.count:goal.target;
      text(ctx,(goal.complete?'✓ ':'○ ')+goal.type+' '+goal.progress.toFixed(0)+' / '+target,x+8,y+30+row++*26,16);
    }
  }
  const entries=state.dayLog.filter(entry=>entry.ground===ground);
  const found=new Set(entries.map(entry=>entry.speciesId)).size;
  text(ctx,(found>=3?'✓ ':'○ ')+'Discover 3 local species  '+found+'/3',x,y+30+row++*26,16);
  text(ctx,'☆ BONUS • Log a new personal record',x,y+30+row*26,15,brass);
}
// Draws all canvas screens; ui.register receives stable action IDs and hit rectangles.
export function drawScreen(ctx,state,view={},ui) {
  const screen=view.screen||'fishing';
  const sea=view.sea||{};
  const ground=getGround(view.selectedGround||state.ground||1);
  ctx.save();
  panel(ctx,16,12,1248,72);
  text(ctx,'SALTLEDGER',32,42,27,brass);
  text(ctx,'Ground '+ground.id+'/6 • '+ground.name,255,41,20);
  text(ctx,'DAY '+state.day+'  '+clockText(sea.minute||360),720,40,20);
  text(ctx,state.coins+' c   DEBT '+state.debt+' c',1000,40,22,brass);
  text(ctx,'FRONT '+Math.ceil(sea.stormCountdown||0)+' min',32,68,16);
  text(ctx,'HOLD '+state.hold.length+'/'+(CONFIG.holdCapacity+(state.upgrades.hold||0)*10),255,68,18);
  text(ctx,['hull','mast','lantern'].map(part=>part.toUpperCase()+' '+(100-state.damage[part])+'%').join('   '),480,68,16);
  text(ctx,'SEED '+state.seed,1090,68,16);
  if(screen==='fishing'||(screen==='storm'&&view.shotMode)) {
    panel(ctx,948,100,316,444);
    checklist(ctx,state,ground.id,965,128);
    text(ctx,'BAIT STORES • 1—4',965,354,18,brass);
    BAITS.forEach((bait,index)=>button(ctx,ui,'bait:'+bait.id,(index+1)+'. '+bait.name+' ×'+state.bait[bait.id],960,368+index*35,292));
    text(ctx,(RODS.find(rod=>rod.id===state.rodId)||RODS[0]).name,965,531,18);
    panel(ctx,16,104,132,440);
    text(ctx,'DEPTH',32,132,19,brass);
    const maxDepth=ground.depth[1];
    for(let index=0;index<=6;index++) text(ctx,Math.round(index*maxDepth/6)+'m',30,169+index*53,16);
    ctx.strokeStyle=brass;
    ctx.beginPath();
    ctx.moveTo(93,158);
    ctx.lineTo(93,490);
    ctx.stroke();
    SPECIES.filter(species=>species.grounds.includes(ground.id)).forEach((species,index)=>{
      text(ctx,'•',104,158+species.depth[0]/maxDepth*320,20,species.shape.colours[0]);
    });
    text(ctx,'◆',80,158+(view.cast?.depth||0)/maxDepth*320,24,'#ef8973');
    text(ctx,(view.cast?.depth||0).toFixed(1)+'m',35,526,22);
    panel(ctx,166,558,1098,94);
    const fight=view.fight;
    if(fight) {
      text(ctx,'TENSION '+Math.round(fight.tension)+' / '+fight.rod.tensionCap,185,583,22);
      ['#63b59b','#dab564','#dd6558'].forEach((colour,index)=>{
        ctx.fillStyle=colour;
        ctx.fillRect(185+index*155,597,155,20);
      });
      text(ctx,'▼',185+Math.min(1,fight.tension/fight.rod.tensionCap)*465,597,20);
      text(ctx,'SLACK       HOLD STEADY       EASE OFF',185,641,14);
      meter(ctx,'DISTANCE '+fight.distance.toFixed(1)+'m',fight.distance/110,695,584,240);
      meter(ctx,'STAMINA',fight.stamina/fight.maxStamina,980,584,260,'#63b59b');
    } else {
      meter(ctx,'CAST POWER • Hold SPACE / click, release to cast',view.cast?.power||0,185,584,620);
      text(ctx,'A / D steer • Watch for a bite • SPACE to hook',185,642,17);
      text(ctx,'G Chart   L Ledger   J Journal',845,612,18,brass);
    }
  }
  if(['ledger','shop'].includes(screen)) {
    panel(ctx,16,100,1248,550);
    text(ctx,"TODAY’S CATCH LOG",34,130,24,brass);
    text(ctx,'SPECIES                           KG       COINS       DISPOSITION',34,158,16);
    state.dayLog.slice(-8).forEach((entry,index)=>{
      text(ctx,entry.species,34,188+index*25,16);
      text(ctx,entry.kg.toFixed(2),285,188+index*25,18);
      text(ctx,entry.coins+' c',375,188+index*25,18);
      text(ctx,entry.kept?'KEPT':'RELEASED',470,188+index*25,16);
    });
    text(ctx,'DAY WORTH',34,442,20);
    text(ctx,dayWorth(state)+' c',34,482,40,brass);
    button(ctx,ui,'sell-all','SELL ALL HOLD',34,508,240,state.hold.length===0);
    button(ctx,ui,'pay-debt','PAY DEBT',300,508,240,state.coins===0);
    UPGRADES.forEach((upgrade,index)=>{
      const x=615+index%3*210;
      const y=120+Math.floor(index/3)*70;
      const level=state.upgrades[upgrade.id]||0;
      const cost=upgradeCost(upgrade,level);
      button(ctx,ui,'upgrade:'+upgrade.id,upgrade.name,x,y,198,level>=3||state.coins<cost);
      text(ctx,'●'.repeat(level)+'○'.repeat(3-level)+'  '+cost+' c',x+8,y+57,15,brass);
    });
    CONTRACTS.forEach((contract,index)=>{
      const x=34+index%6*202;
      const y=581+Math.floor(index/6)*28;
      const complete=contractChecklist(state,contract).every(goal=>goal.complete);
      text(ctx,(complete?'✓ ':'○ ')+contract.title,x,y,14,complete?brass:paper);
      ui?.register?.('contract:'+contract.id,x,y-20,195,26);
    });
  }
  if(screen==='grounds') {
    panel(ctx,16,100,1248,550);
    text(ctx,'PORT SABLE • HARBOUR CHART',36,135,26,brass);
    ctx.strokeStyle='#70aaa1';
    for(let contour=0;contour<7;contour++) {
      ctx.beginPath();
      ctx.ellipse(350,430,140+contour*52,50+contour*30,-.3,0,Math.PI*2);
      ctx.stroke();
      text(ctx,(contour*15)+'m',540+contour*28,435+contour*19,14);
    }
    // Coastline with the Port Sable harbour notch, lighthouse and compass rose.
    ctx.fillStyle='#746b50';
    ctx.beginPath();
    ctx.moveTo(30,175);
    ctx.bezierCurveTo(180,165,215,225,190,285);
    ctx.bezierCurveTo(172,330,205,350,185,395);
    ctx.bezierCurveTo(160,455,120,520,30,615);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle='#c7a153';
    ctx.lineWidth=2;
    ctx.stroke();
    text(ctx,'PORT SABLE',52,255,17,'#241d12');
    text(ctx,'⚓ harbour',52,280,14,'#241d12');
    text(ctx,'✦ lighthouse',52,430,14,'#241d12');
    ctx.strokeStyle='#c7a15388';
    ctx.beginPath();
    ctx.arc(745,205,34,0,Math.PI*2);
    ctx.stroke();
    text(ctx,'N',738,182,16,brass);
    text(ctx,'✦',736,212,20,brass);
    // Dotted sailing routes between the grounds, minutes on each leg.
    const pins=GROUNDS.map((place,index)=>[255+index*88,255+(index%2)*140]);
    ctx.strokeStyle='#e8d9ae99';
    ctx.setLineDash([5,6]);
    ctx.lineWidth=2;
    ctx.beginPath();
    pins.forEach(([x,y],index)=>index?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.stroke();
    ctx.setLineDash([]);
    GROUNDS.forEach((place,index)=>{
      const [x,y]=pins[index];
      if(index) text(ctx,place.travelMinutes+' min',(x+pins[index-1][0])/2-18,(y+pins[index-1][1])/2-8,13,brass);
      button(ctx,ui,'ground:'+place.id,(state.unlockedGrounds.includes(place.id)?'● ':'🔒 ')+place.number,x-45,y-20,90);
      text(ctx,place.name,x-52,y+42,14);
    });
    panel(ctx,36,545,430,88);
    text(ctx,'● ground open   🔒 contract needed   ┄ route + minutes',52,575,14);
    text(ctx,'Depth rings in metres. Deeper grounds, rarer fish,',52,600,14);
    text(ctx,'worse weather. Journal species found shown right.',52,622,14);
    checklist(ctx,state,ground.id,850,180);
    text(ctx,'SPECIES FOUND '+Object.keys(state.journal).length+'/28',850,440,20,brass);
    const best=state.dayLog.filter(entry=>entry.ground===ground.id).sort((a,b)=>b.kg-a.kg)[0];
    text(ctx,'BEST '+(best?best.kg+' kg '+best.species:'No catch logged'),850,475,16);
    button(ctx,ui,'travel:'+ground.id,'TRAVEL • '+ground.travelMinutes+' MIN',850,515,350,!state.unlockedGrounds.includes(ground.id));
  }
  if(screen==='journal') {
    panel(ctx,16,100,1248,550);
    SPECIES.forEach((species,index)=>{
      const x=28+index%7*176;
      const y=115+Math.floor(index/7)*113;
      const record=state.journal[species.id];
      drawFish(ctx,species,x+80,y+32,40,!record);
      text(ctx,record?species.name:'Uncharted species',x,y+66,14,record?brass:paper);
      text(ctx,record?record.recordWeight.toFixed(2)+' kg • ×'+record.count:species.depth.join('–')+'m depth',x,y+89,16);
    });
    FEATS.forEach((feat,index)=>{
      text(ctx,(state.medals.includes(feat.id)?'★ ':'☆ ')+feat.name,28+index*137,610,14,brass);
    });
  }
  if(screen==='title') {
    panel(ctx,180,140,920,450);
    text(ctx,'PORT SABLE • A HARBOUR CAMPAIGN',270,200,22,brass);
    text(ctx,'SALTLEDGER',265,290,88);
    text(ctx,'The sea keeps its promises. The ledger keeps the rest.',280,335,24);
    text(ctx,'6 grounds · 28 species · 18 upgrades · 12 contracts · 9 feats',265,389,22,brass);
    button(ctx,ui,'begin','BEGIN',330,438,280);
    button(ctx,ui,'how-to-play','HOW TO PLAY',640,438,280);
    text(ctx,'Captain Wren • Debt 4,200 c • Seed '+state.seed,335,542,21);
  }
  if(['how-to-play','pause','victory','defeat','catch','storm'].includes(screen)) {
    ctx.fillStyle=screen==='storm'?'#07131d66':'#07131dbb';
    ctx.fillRect(0,88,1280,568);
    panel(ctx,220,135,840,470);
    const title={pause:'AT ANCHOR',victory:'THE DEBT IS PAID',defeat:'THE SEA HAS ITS DUE',catch:'A FISH IN HAND',storm:'STORM FRONT', 'how-to-play':'THE HARBOUR HANDBOOK'}[screen];
    text(ctx,title,260,190,38,brass);
    if(screen==='catch') {
      const caught=view.catch||view.catchData;
      const species=getSpecies(caught?.speciesId);
      drawFish(ctx,species,640,300,130);
      text(ctx,(species?.name||'Unknown catch')+' • '+(caught?.kg||0)+' kg',300,400,28);
      text(ctx,'Both choices: journal count +1 and record update.',300,443,19);
      button(ctx,ui,'keep','KEEP • +'+(caught?.coins||0)+' c on sale • 1 hold slot',260,490,370);
      button(ctx,ui,'release','RELEASE • 0 coins • 0 hold slots',650,490,370);
    } else if(screen==='storm') {
      text(ctx,'Dark water is crossing the outer marks.',260,250,26);
      text(ctx,'HEAD IN — bank the day worth '+dayWorth(state)+' c, lose this fish,',260,300,19,brass);
      text(ctx,ground.travelMinutes+' min to port, no further damage.',260,328,19);
      text(ctx,'PRESS ON — deep fish pay ×1.5 and you keep the hooked fish,',260,366,19,brass);
      text(ctx,'but hull, mast and lantern take storm damage.',260,394,19);
      text(ctx,'Repairs cost 2 c per point. Hull '+(100-state.damage.hull)+'% • Mast '+(100-state.damage.mast)+'% • Lantern '+(100-state.damage.lantern)+'%.',260,432,17);
      if(view.shotMode&&view.fight) {
        text(ctx,'HOOKED • '+view.fight.species.name+' • 8.4 kg',260,455,19,'#ef927b');
        text(ctx,'TENSION '+Math.round(view.fight.tension)+' / '+view.fight.rod.tensionCap+'  •  DISTANCE '+view.fight.distance.toFixed(1)+'m',260,480,17);
      }
      button(ctx,ui,'head-in','HEAD IN',300,520,300);
      button(ctx,ui,'press-on','PRESS ON',660,520,300);
    } else if(screen==='how-to-play') {
      const instructions=['Hold SPACE or mouse to charge; release to cast.','A / D guide the lure. Choose bait with 1–4.','Strike with SPACE when a fish bites; hold to reel.','Green tension drains stamina. Ease off before red snaps the line.','Keep catches for coins; release to save hold space. Both fill the journal.','G / Tab chart • L shop & ledger • J journal • M sound • Esc back.','Complete contracts, open six grounds, repay 4,200 c before ruin.'];
      instructions.forEach((instruction,index)=>text(ctx,instruction,255,245+index*38,19));
      button(ctx,ui,'back','BACK',840,548,180);
    } else {
      text(ctx,'DAY '+state.day+' • '+state.dayLog.length+' catches • '+Object.keys(state.journal).length+'/28 species',270,275,26);
      text(ctx,'DAY WORTH '+dayWorth(state)+' c',270,330,34,brass);
      text(ctx,'COINS '+state.coins+' c • DEBT REMAINING '+state.debt+' c',270,380,25);
      text(ctx,'CONTRACTS '+Object.values(state.contracts).filter(contract=>contract.claimed).length+'/12 • FEATS '+state.medals.length+'/9',270,429,22);
      button(ctx,ui,screen==='pause'?'resume':'restart',screen==='pause'?'RESUME VOYAGE':'NEW VOYAGE',300,500,300);
      button(ctx,ui,'journal','OPEN JOURNAL',660,500,300);
    }
  }
  if(view.banner) {
    panel(ctx,300,105,620,60);
    text(ctx,typeof view.banner==='string'?view.banner:view.banner.text,330,145,30,'#ef927b');
  }
  panel(ctx,16,666,1248,42);
  text(ctx,'MARA — PORT SABLE RADIO',30,693,17,brass);
  text(ctx,view.radioLine||'Mind the line, Wren. Every tide leaves something worth keeping.',340,693,18);
  ctx.restore();
}
