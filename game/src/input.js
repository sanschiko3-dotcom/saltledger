// Creates canvas-space pointer input, key edges and per-frame action hit regions.
export function createInput(canvas) {
  const keys=new Set();
  const pressed=new Set();
  const released=new Set();
  const regions=[];
  const actions=[];
  const listeners=[];
  const pointer={x:0,y:0,down:false,pressed:false,released:false};
  const bindings={Space:'action',KeyA:'left',KeyD:'right',Digit1:'bait:worm',Digit2:'bait:shrimp',Digit3:'bait:squid',Digit4:'bait:pearl',Tab:'grounds',KeyG:'grounds',KeyL:'ledger',KeyJ:'journal',Escape:'back',KeyM:'mute',Enter:'confirm'};
  function listen(target,type,handler) {
    target.addEventListener(type,handler);
    listeners.push(()=>target.removeEventListener(type,handler));
  }
  function position(event) {
    const bounds=canvas.getBoundingClientRect();
    pointer.x=(event.clientX-bounds.left)*1280/bounds.width;
    pointer.y=(event.clientY-bounds.top)*720/bounds.height;
  }
  function hitTest(rect,x=pointer.x,y=pointer.y) {
    return x>=rect.x&&x<=rect.x+rect.width&&y>=rect.y&&y<=rect.y+rect.height;
  }
  listen(window,'keydown',event=>{
    if(!bindings[event.code]) return;
    event.preventDefault();
    if(!keys.has(event.code)) {
      pressed.add(event.code);
      actions.push(bindings[event.code]);
    }
    keys.add(event.code);
  });
  listen(window,'keyup',event=>{
    keys.delete(event.code);
    released.add(event.code);
  });
  listen(canvas,'pointerdown',event=>{
    position(event);
    pointer.down=true;
    pointer.pressed=true;
    canvas.setPointerCapture?.(event.pointerId);
    const region=[...regions].reverse().find(rect=>!rect.disabled&&hitTest(rect));
    if(region) {
      actions.push(region.id);
      region.onClick?.(region.id);
    } else actions.push('action');
  });
  listen(canvas,'pointermove',position);
  listen(window,'pointerup',()=>{
    pointer.down=false;
    pointer.released=true;
  });
  listen(window,'blur',()=>{
    keys.clear();
    pointer.down=false;
  });
  return {
    keys,pressed,released,pointer,actions,hitTest,
    get reel() { return pointer.down||keys.has('Space'); },
    get steer() { return Number(keys.has('KeyD'))-Number(keys.has('KeyA')); },
    register(id,x,y,width,height,onClick,disabled=false) {
      regions.push({id,x,y,width,height,onClick,disabled});
    },
    beginFrame() { regions.length=0; },
    consumeActions() { return actions.splice(0); },
    endFrame() {
      pressed.clear();
      released.clear();
      pointer.pressed=false;
      pointer.released=false;
    },
    destroy() { listeners.forEach(remove=>remove()); }
  };
}
