// Creates gesture-started synthesized effects; call update(dt, view) for ambience.
export function createAudio(options={}) {
  let context;
  let master;
  let muted=false;
  let shotMode=!!options.shotMode;
  let reelTimer=0;
  let ambientTimer=0;
  const active=new Set();
  function start() {
    if(shotMode) return;
    const AudioContext=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!AudioContext) return;
    if(!context) {
      context=new AudioContext();
      master=context.createGain();
      master.gain.value=muted?0:.22;
      master.connect(context.destination);
    }
    context.resume();
  }
  function tone(frequency,duration,volume=.2,type='sine',endFrequency=frequency,delay=0) {
    if(!context||muted||shotMode) return;
    const now=context.currentTime+delay;
    const oscillator=context.createOscillator();
    const envelope=context.createGain();
    oscillator.type=type;
    oscillator.frequency.setValueAtTime(frequency,now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1,endFrequency),now+duration);
    envelope.gain.setValueAtTime(.001,now);
    envelope.gain.exponentialRampToValueAtTime(Math.max(.002,volume),now+.01);
    envelope.gain.exponentialRampToValueAtTime(.001,now+duration);
    oscillator.connect(envelope);
    envelope.connect(master);
    oscillator.start(now);
    oscillator.stop(now+duration+.02);
    active.add(oscillator);
    oscillator.onended=()=>{
      active.delete(oscillator);
      oscillator.disconnect();
      envelope.disconnect();
    };
  }
  function noise(duration,frequency,volume) {
    if(!context||muted||shotMode) return;
    const buffer=context.createBuffer(1,Math.ceil(context.sampleRate*duration),context.sampleRate);
    const samples=buffer.getChannelData(0);
    for(let index=0;index<samples.length;index++) samples[index]=Math.random()*2-1;
    const source=context.createBufferSource();
    const filter=context.createBiquadFilter();
    const envelope=context.createGain();
    source.buffer=buffer;
    filter.type='lowpass';
    filter.frequency.value=frequency;
    envelope.gain.setValueAtTime(volume,context.currentTime);
    envelope.gain.exponentialRampToValueAtTime(.001,context.currentTime+duration);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(master);
    source.start();
    source.onended=()=>{
      source.disconnect();
      filter.disconnect();
      envelope.disconnect();
    };
  }
  function play(name,value=0) {
    if(name==='cast') noise(.45,1800,.3);
    if(name==='splash') noise(.65,850,.55);
    if(name==='bite') tone(620,.15,.4,'sine',1400);
    if(name==='reel') tone(130+value*140,.035,.12,'square');
    if(name==='creak') tone(65,.35,.18,'sawtooth',45);
    if(name==='catch') [392,494,587,784].forEach((frequency,index)=>tone(frequency,.4,.25,'triangle',frequency,index*.12));
    if(name==='coin') [1600,2400].forEach((frequency,index)=>tone(frequency,.22,.17,'sine',frequency,index*.07));
    if(name==='shop') [660,990,1320].forEach((frequency,index)=>tone(frequency,.7,.16,'sine',frequency,index*.08));
    if(name==='storm') noise(2.5,130,.65);
    if(name==='rain') noise(.8,3400,.12);
    if(name==='gull') {
      tone(1300,.4,.08,'sine',700);
      tone(1100,.3,.06,'sine',850,.3);
    }
    if(name==='harbour') [98,147,196,247].forEach(frequency=>tone(frequency,4,.04,'sine'));
    if(name==='click') tone(700,.055,.14,'triangle',500);
  }
  function setMuted(value) {
    muted=!!value;
    if(master) master.gain.setTargetAtTime(muted||shotMode?0:.22,context.currentTime,.025);
    return muted;
  }
  function gesture() {
    start();
  }
  function key(event) {
    if(event.code==='KeyM'&&!event.repeat) setMuted(!muted);
  }
  globalThis.addEventListener?.('pointerdown',gesture);
  globalThis.addEventListener?.('keydown',gesture);
  globalThis.addEventListener?.('keydown',key);
  return {
    start,play,setMuted,
    get muted() { return muted; },
    toggleMute() { return setMuted(!muted); },
    setShotMode(value) {
      shotMode=!!value;
      setMuted(muted);
    },
    update(dt,view={}) {
      if(view.shotMode!==undefined&&shotMode!==!!view.shotMode) {
        shotMode=!!view.shotMode;
        setMuted(muted);
      }
      reelTimer-=dt;
      ambientTimer-=dt;
      const fight=view.fight;
      const tension=fight?fight.tension/fight.rod.tensionCap:0;
      if(view.reel&&reelTimer<=0) {
        play('reel',tension);
        if(tension>.8) play('creak');
        reelTimer=.18-tension*.11;
      }
      if(ambientTimer<=0) {
        play('harbour');
        if(view.sea?.phase==='storm') play('storm');
        else play('gull');
        ambientTimer=4;
      }
      if(view.sea?.phase==='storm'&&reelTimer<=0) {
        play('rain');
        reelTimer=.6;
      }
    },
    destroy() {
      globalThis.removeEventListener?.('pointerdown',gesture);
      globalThis.removeEventListener?.('keydown',gesture);
      globalThis.removeEventListener?.('keydown',key);
      active.forEach(oscillator=>oscillator.stop());
      context?.close();
    }
  };
}
