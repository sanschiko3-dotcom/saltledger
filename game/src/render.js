import {getGround} from './config.js';
import {getSpecies} from './species.js';
function oval(ctx,x,y,rx,ry,colour) {
  ctx.fillStyle=colour;
  ctx.beginPath();
  ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  ctx.fill();
}
function line(ctx,points,colour,width=1,fill=false) {
  ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.strokeStyle=colour;
  ctx.fillStyle=colour;
  ctx.lineWidth=width;
  if(fill) ctx.closePath();
  if(fill) ctx.fill();
  else ctx.stroke();
}
// Draws a species using its catalogue shape and colour parameters.
export function drawFish(ctx,species,x,y,size=40,shadow=false,direction=1) {
  if(!species) return;
  const shape=species.shape;
  const height=size/shape.bodyRatio;
  const colour=shadow?'#123641':shape.colours[0];
  const accent=shadow?'#16414a':shape.colours[1];
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(direction,1);
  line(ctx,[[-size*.6,0],[-size,-height],[-size*(shape.tailStyle==='crescent'?.8:1.1),0],[-size,height]],accent,1,true);
  oval(ctx,0,0,size*.75,height,colour);
  line(ctx,[[-size*.3,-height*.6],[0,-height*(shape.finStyle==='sail'?2:1.4)],[size*.4,-height*.5]],accent,1,true);
  line(ctx,[[0,0],[-size*.2,height*1.6],[size*.3,height*.6]],accent,1,true);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0,0,size*.7,height,0,0,Math.PI*2);
  ctx.clip();
  for(let index=0;index<6;index++) {
    const px=-size*.5+index*size*.18;
    if(shape.pattern==='spots') oval(ctx,px,Math.sin(index*3)*height*.5,3,3,accent);
    if(['stripes','banded'].includes(shape.pattern)) line(ctx,[[px,-height],[px+5,height]],accent,3);
  }
  ctx.restore();
  if(!shadow) {
    oval(ctx,size*.5,-height*.25,4,4,'#eadbb7');
    oval(ctx,size*.52,-height*.25,2,2,'#0b1520');
  }
  ctx.restore();
}
// Draws the harbour at 1280×720; view accepts sea, time, cast, fight and particles.
export function drawScene(ctx,state,view={}) {
  const sea=view.sea||{};
  const ground=getGround(sea.ground||state.ground||1);
  const time=view.time||0;
  const storm=sea.phase==='storm';
  const dusk=(sea.minute||360)>900;
  const sky=ctx.createLinearGradient(0,0,0,290);
  sky.addColorStop(0,storm?'#242c44':dusk?'#5b5268':ground.palette.sky);
  sky.addColorStop(1,dusk?'#dfaa72':'#d4d6b9');
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,1280,720);
  oval(ctx,880,115,46,46,'#efcf90');
  for(let index=0;index<22;index++) {
    const x=index*65;
    const height=25+Math.sin(index*7)*18;
    line(ctx,[[x,267],[x,267-height],[x+22,230-height],[x+52,267-height],[x+60,267]],'#29434c',1,true);
    line(ctx,[[x+22,251],[x+22,170-index%4*14],[x+55,200],[x+8,200]],'#29434c',2);
  }
  line(ctx,[[100,265],[111,140],[137,140],[150,265]],'#183844',1,true);
  oval(ctx,124,139,21,8,'#162d39');
  line(ctx,[[124,150],[630,70+Math.sin(time*.2)*50],[630,185]],'#f5d99a25',1,true);
  oval(ctx,124,150,9,7,'#f4d494');
  const water=ctx.createLinearGradient(0,270,0,720);
  water.addColorStop(0,ground.palette.water);
  water.addColorStop(.3,'#205461');
  water.addColorStop(1,'#081e30');
  ctx.fillStyle=water;
  ctx.fillRect(0,270,1280,450);
  for(let index=0;index<8;index++) line(ctx,[[180+index*155,275],[100+index*130,720],[290+index*140,720]],'#d9eac309',1,true);
  for(let band=0;band<13;band++) {
    const points=[];
    for(let x=0;x<=1280;x+=16) points.push([x,277+band*11+Math.sin(x*.019+time*1.7+band)*(storm?18:3)]);
    line(ctx,points,band===0?'#acd5c4':'#81b8b22b',band===0?4:1);
  }
  for(let index=0;index<26;index++) {
    const x=index*53;
    oval(ctx,x,713,44,19+index%4*5,'#102c38');
    if(ground.id===3) line(ctx,[[x,720],[x-15,654],[x+3,626]],'#685749',5);
    for(let leaf=0;leaf<3;leaf++) line(ctx,[[x,720],[x+Math.sin(time+index)*13,675-leaf*20],[x+Math.sin(time+index+1)*25,642-leaf*18]],'#235b53',5);
    oval(ctx,x+Math.sin(time+index)*15,700-(time*18+index*23)%360,2,3,'#83b9b83a');
  }
  for(const fish of sea.shadows||[]) drawFish(ctx,getSpecies(fish.speciesId),230+fish.x*7,345+fish.depth/ground.depth[1]*300,20+fish.id%4*5,true,fish.direction);
  ctx.save();
  ctx.translate(330,275);
  ctx.rotate(storm?Math.sin(time*1.3)*.045:Math.sin(time*1.7)*.008);
  ctx.translate(-330,-275+Math.sin(time*1.7)*(storm?8:2));
  line(ctx,[[240,260],[420,260],[398,293],[274,293]],'#9b6746',1,true);
  line(ctx,[[246,260],[413,260]],'#e0bd7d',3);
  line(ctx,[[262,268],[392,268]],'#7c4f33',3);
  // Wren in oilskins: coat, sou'wester hat, arms braced on the rod.
  line(ctx,[[312,256],[316,214],[330,206],[346,214],[352,256]],'#c98a2e',1,true);
  line(ctx,[[318,256],[322,222],[344,222],[348,256]],'#a96f22',1,true);
  oval(ctx,331,200,11,13,'#d0ac83');
  oval(ctx,330,189,24,6,'#8a5a1d');
  oval(ctx,330,184,14,9,'#a96f22');
  line(ctx,[[338,222],[356,232]],'#c98a2e',7);
  line(ctx,[[336,234],[352,242]],'#b57a28',7);
  oval(ctx,357,232,5,5,'#d0ac83');
  const tension=view.fight?view.fight.tension/view.fight.rod.tensionCap:0;
  ctx.strokeStyle='#d9bd87';
  ctx.lineWidth=3;
  ctx.beginPath();
  ctx.moveTo(342,229);
  ctx.quadraticCurveTo(396,145,455,171+tension*65);
  ctx.stroke();
  const lure=view.fight||view.cast;
  if(lure) {
    const x=230+lure.distance*7;
    const y=340+(lure.depth||8)/ground.depth[1]*300-(lure.height||0)*4;
    ctx.lineWidth=view.fight?3:1.5;
    ctx.strokeStyle=view.fight?'#f7ecc8':'#e0dfbcaa';
    ctx.beginPath();
    ctx.moveTo(455,171+tension*65);
    ctx.quadraticCurveTo((455+x)/2,tension>.2?(171+y)/2:y+65,x,y);
    ctx.stroke();
    if(view.fight) {
      // The hooked fish, big and thrashing at the surface beside the boat.
      drawFish(ctx,view.fight.species,x,y,98,false,-1);
      for(let splash=0;splash<14;splash++) {
        const angle=-.4-splash*.16;
        const reach=34+(splash%5)*13;
        oval(ctx,x+Math.cos(angle)*reach,y-6+Math.sin(angle)*reach*.55,3.4,4.6,'#eef7ee');
      }
      ctx.strokeStyle='#dcefe2';
      ctx.lineWidth=3;
      ctx.beginPath();
      ctx.ellipse(x,y+16,86,13,0,0,Math.PI*2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x,y+18,118,18,0,0,Math.PI*2);
      ctx.strokeStyle='#dcefe266';
      ctx.stroke();
    }
    else oval(ctx,x,y,4,7,'#eb8265');
  }
  ctx.restore();
  for(let index=0;index<5;index++) {
    const x=(index*273+time*12)%1280;
    const y=70+index*24;
    line(ctx,[[x-9,y],[x,y+4],[x+9,y]],'#29404c');
  }
  if(storm||sea.phase==='front') {
    for(let index=0;index<(storm?170:45);index++) {
      const x=(index*137+time*190)%1280;
      const y=(index*79+time*470)%720;
      line(ctx,[[x,y],[x-9,y+22]],'#bfd4db55');
    }
  }
  for(const particle of view.particles||[]) oval(ctx,particle.x,particle.y,particle.size||3,particle.size||3,particle.colour||'#c5e2dc');
}
