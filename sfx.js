"use strict";

const sfx = (() => {
  let audio, noise;
  function unlock(){
    const Context=window.AudioContext || window.webkitAudioContext;
    if(!Context) return;
    if(!audio) audio=new Context();
    if(audio.state==="suspended") audio.resume().catch(()=>{});
  }

  function voice(source, frequency, start, duration, level, bandpass){
    let output=source;
    if(bandpass){
      const filter=audio.createBiquadFilter();
      filter.type="bandpass";
      filter.frequency.value=frequency;
      filter.Q.value=bandpass;
      source.connect(filter);
      output=filter;
    }
    const gain=audio.createGain();
    gain.gain.setValueAtTime(.0001,start);
    gain.gain.exponentialRampToValueAtTime(level,start+.009);
    gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
    output.connect(gain);
    gain.connect(audio.destination);
    source.start(start);
    source.stop(start+duration);
  }

  function breath(frequency,start,duration,level,q){
    if(!noise){
      noise=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
      const samples=noise.getChannelData(0);
      for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
    }
    const source=audio.createBufferSource();
    source.buffer=noise;
    voice(source,frequency,start,duration,level,q);
  }

  function sweep(type,from,to,start,duration,level,formant=0){
    const source=audio.createOscillator();
    source.type=type;
    source.frequency.setValueAtTime(from,start);
    source.frequency.exponentialRampToValueAtTime(to,start+duration);
    voice(source,formant,start,duration,level,formant?1.8:0);
  }

  function play(kind){
    if(audio?.state!=="running") return;
    const start=audio.currentTime;
    if(kind==="launch"){
      breath(2050,start,.07,.19,.85);
      sweep("triangle",380,72,start,.17,.24);
      breath(720,start+.025,.22,.12,.65);
    } else if(kind==="bubble"){
      const pitch=360+Math.random()*180;
      sweep("sine",pitch,pitch*1.65,start,.1,.047);
      breath(850,start+.008,.075,.026,1.3);
    } else if(kind==="hurt"){
      // A low falling, breathy grunt filtered through the diver's regulator.
      sweep("sawtooth",158,91,start,.38,.28,420);
      sweep("triangle",152,88,start+.034,.31,.16);
      breath(570,start+.016,.32,.13,1.3);
    } else {
      sweep("sine",kind==="kick"?132:174,48,start,.22,.29);
      breath(kind==="shot"?1380:790,start,.14,.23,.84);
      breath(500,start+.04,.25,.09,.75);
    }
  }
  window.addEventListener("keydown",unlock,{once:true});
  window.addEventListener("pointerdown",unlock,{once:true});
  return {play};
})();
