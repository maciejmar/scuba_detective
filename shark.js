"use strict";
const shark = (() => {
  let x,y,dir,phase,elapsed,clock,sting,fall;
  let hurt=0, beat=0, tilt=0;
  function reset(){
    dir=state.x<W/2?-1:1;
    x=dir<0?930:215;
    y=state.y;
    phase="hunt";
    clock=elapsed=sting=fall=hurt=beat=tilt=0;
  }
  function change(next){ phase=next; elapsed=0; }
  function active(){ return state.room==="wreck" && state.sharkHP>0 && state.hp>0; }
  function update(dt){
    if(state.room!=="wreck") return;
    if(!state.sharkHP){fall=Math.max(0,fall-dt);return;}
    if(!active()) return;
    hurt=Math.max(0,hurt-dt);
    clock+=dt;
    beat+=dt*(phase==="bite"?12:phase==="warn"?3:5.2);
    tilt+=(Math.atan2(state.y-y,Math.abs(state.x-x)+80)*.55-tilt)*(1-Math.exp(-5*dt));
    elapsed+=dt;
    sting=Math.max(0,sting-dt);
    const dx=state.x-x, dy=state.y-y;
    if(phase==="hunt"){
      dir=dx>=0?1:-1;
      x+=dir*Math.min(170*dt,Math.max(0,Math.abs(dx)-190));
      y+=Math.sign(dy)*Math.min(135*dt,Math.abs(dy));
      if(Math.abs(dx)<209 && Math.abs(dy)<58) change("warn");
    } else if(phase==="warn"){
      if(elapsed>.65) change("bite");
    } else if(phase==="bite"){
      x+=dir*Math.min(410*dt,Math.max(0,dir*dx-120));
      if(elapsed>.25){
        change("retreat");
        if(Math.hypot(state.x-x-dir*99,state.y-y-8)<69){
          state.hp--;
          hurt=.42;
          updateUI();
          save();
          if(!state.hp) {
            held.clear();
            harpoon.reset();
            $("message").classList.remove("visible");
          } else showMessage("Ugryzienie! Pozostało "+state.hp+" / 3",1);
        }
      }
    } else {
      x-=dir*dt*150;
      if(elapsed>.9) change("hunt");
    }
  }
  function hit(px,py,kind,angle=0){
    if(!active()) return false;
    const localX=(px-x)*dir, localY=py-y;
    const extra=kind==="shot"?0:12;
    if(((localX-12)/(105+extra))**2+(localY/(35+extra))**2>1) return false;
    if(kind==="shot"){
      state.spears.push({x:localX*.78,y:localY*.7+(state.spears.length-1)*6,
        angle:Math.atan2(Math.sin(angle),dir*Math.cos(angle))+(state.spears.length-1)*.41});
    }
    state.sharkHP=Math.max(0,state.sharkHP-(kind==="punch"?1:2));
    sting=.23;
    if(!state.sharkHP){
      fall=1.6;
      showMessage("Rekin pokonany. Wrak jest bezpieczny.",3);
    } else if(phase!=="hunt" || kind!=="shot") change("retreat");
    updateUI();
    save();
    return true;
  }
  // Pivot points in the original 852 × 488 artwork.
  const sections={};
  function section(path,x,y,angle) {
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.translate(-x,-y);
    ctx.clip(sections[path] ??= new Path2D(path));
    ctx.drawImage(images.shark,0,0);
    ctx.restore();
  }
  function swim(jaw) {
    if(!images.shark.naturalWidth) return;
    ctx.save();
    ctx.scale(.39,.39);
    ctx.translate(-493,-277);
    // Two spine joints transmit the stroke to the caudal fin.
    ctx.save();
    ctx.translate(316,263);
    ctx.rotate(.106*Math.sin(beat));
    ctx.translate(-316,-263);
    section("M0 0 H142 V488 H0Z",135,248,.26*Math.sin(beat-.86));
    section("M128 0 H331 V488 H128Z",0,0,0);
    ctx.restore();
    section("M314 0 H820 V323 L712 320 L609 326 L610 378 L490 375 L493 332 L415 351 L314 341Z",0,0,0);
    section("M349 388 L415 347 L482 321 L501 334 L386 449 H348Z",
      462,340,.13*Math.sin(beat*.68)-jaw*.17);
    section("M486 342 L559 352 L572 449 H489Z",530,355,-.09*Math.sin(beat*.68));
    // The inside of the mouth stays behind both rows of painted teeth.
    if(jaw>0){
      ctx.fillStyle="#401c22";
      ctx.beginPath();
      ctx.moveTo(607,326);
      ctx.lineTo(667,318);
      ctx.lineTo(647,334+38*jaw);
      ctx.closePath();
      ctx.fill();
    }
    section("M581 331 L616 325 L649 326 L694 332 L719 359 L609 392 L578 356Z",
      602,330,.52*jaw);
    ctx.restore();
  }
  function draw(){
    if(state.room!=="wreck" || (!state.sharkHP&&!fall)) return;
    const sinking=state.sharkHP?0:1-fall/1.6;
    const open=phase==="warn"?Math.min(1,elapsed/.52):
      phase==="bite"?Math.min(1,Math.max(0,(.245-elapsed)/.115)):0;
    const jaw=open*open*(3-2*open);
    ctx.save();
    ctx.translate(x,y+155*sinking*sinking+3*Math.sin(beat));
    ctx.scale(dir,1);
    ctx.rotate(tilt+.026*Math.sin(beat-.7)+.48*sinking-.065*jaw);
    ctx.globalAlpha=Math.min(1,fall?fall*2:1);
    swim(jaw);
    for(const spear of state.spears){
      ctx.save();
      ctx.translate(spear.x,spear.y);
      ctx.rotate(spear.angle);
      ctx.lineCap="round";
      for(const [start,width,color] of [[0,5,"#071d2c"],[0,2,"#dffbff"],[-57,5,"#ff8b29"]]){
        ctx.beginPath();
        ctx.moveTo(start,0);
        ctx.lineTo(-67,0);
        ctx.strokeStyle=color;
        ctx.lineWidth=width;
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
    if(hurt>0){
      ctx.save();
      ctx.strokeStyle="rgba(255,87,68,"+hurt*1.7+")";
      ctx.lineWidth=20;
      ctx.strokeRect(0,0,W,H);
      ctx.restore();
    }
    if(sting>0 && state.sharkHP) drawLabel("Rekin "+state.sharkHP+" / 6",x,y-81);
    else if(phase==="warn" && state.sharkHP) drawLabel("!  Atak",x,y-101,true);
  }
  return {reset,hit,update,draw,get recoil(){
    return dir*16*Math.sin(Math.PI*hurt/.42);
  }};
})();
