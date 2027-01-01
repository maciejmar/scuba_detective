"use strict";
const shark = (() => {
  let x,y,dir,phase,elapsed,clock,sting,fall;
  let hurt=0, beat=0, tilt=0;
  const impacts=[];
  function splash(px,py,kind){
    const power=kind==="kick"?1.25:kind==="shot"?1.1:1;
    const drops=[];
    for(let i=0;i<24;i++){
      const a=i*2.39996;
      const speed=(70+Math.random()*180)*power;
      drops.push({vx:Math.cos(a)*speed,vy:Math.sin(a)*speed-38,
        size:.8+Math.random()*2,life:.22+Math.random()*.32});
    }
    impacts.push({px,py,age:0,power,drops});
  }
  function drawImpacts(){
    for(const {px,py,age,power,drops} of impacts){
      ctx.save();
      ctx.translate(px,py);
      ctx.lineCap="round";
      // Foam at contact, followed by a pressure ring and drifting spray.
      if(age<.24){
        const u=age/.24;
        const radius=(8+32*(1-(1-u)**2))*power;
        const glow=ctx.createRadialGradient(0,0,0,0,0,radius);
        glow.addColorStop(0,"#ffffff");
        glow.addColorStop(.4,"#9cffffbb");
        glow.addColorStop(1,"#59efff00");
        ctx.globalAlpha=1-u;
        ctx.fillStyle=glow;
        ctx.fillRect(-radius,-radius,2*radius,2*radius);
        ctx.strokeStyle="#dcffff";
        ctx.lineWidth=3*(1-u);
        ctx.beginPath();
        ctx.ellipse(0,0,radius*.73,radius,-.35,0,Math.PI*2);
        ctx.stroke();
      }
      for(const d of drops){
        if(age>=d.life) continue;
        const u=age/d.life;
        const distance=(1-Math.exp(-4*age))*.25;
        const dx=d.vx*distance,dy=d.vy*distance-60*age*age;
        ctx.globalAlpha=1-u*u;
        ctx.strokeStyle="#bdffff";
        ctx.lineWidth=d.size*(1-u);
        ctx.beginPath();
        ctx.moveTo(dx,dy);
        ctx.lineTo(dx-d.vx*.052*(1-u),dy-d.vy*.052*(1-u));
        ctx.stroke();
        ctx.fillStyle="#f1ffff";
        ctx.beginPath();
        ctx.arc(dx,dy,d.size*(1-u*.65),0,Math.PI*2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  function reset(){
    impacts.length=0;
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
    for(let i=impacts.length-1;i>=0;i--){
      if((impacts[i].age+=dt)>.55) impacts.splice(i,1);
    }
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
    // Clamp the effect to the body when the fist or fin overlaps the hitbox edge.
    const scale=Math.max(1,Math.hypot((localX-12)/105,localY/35));
    splash(x+dir*(12+(localX-12)/scale),y+localY/scale,kind);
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
  // Pivot points in the original 380 × 206 artwork.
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
    ctx.scale(.87,.87);
    ctx.translate(-220,-95);
    // Exclude the atlas border and keep adjacent sections overlapping.
    ctx.save();
    ctx.translate(140,94);
    ctx.rotate(.10*Math.sin(beat));
    ctx.translate(-140,-94);
    section("M2 17 L24 24 L61 80 L72 90 L69 104 L46 145 L24 145 L40 101 L35 84Z",
      61,96,.27*Math.sin(beat-.86));
    section("M57 89 L85 83 L89 69 L102 73 L148 59 L148 137 L110 134 L110 118 L80 117 L73 101 L58 100Z",0,0,0);
    ctx.restore();
    section("M137 69 L179 55 L189 51 L187 1 Q211 4 234 51 L280 58 L331 73 L364 91 L364 102 L300 112 L293 133 L256 134 L225 154 L228 127 L207 123 L143 137 L137 113Z",0,0,0);
    section("M168 151 L210 112 L229 106 L242 114 L226 122 L199 142Z",
      225,115,.14*Math.sin(beat*.68)-jaw*.17);
    // Hinge the lower jaw along the painted mouth line.
    ctx.translate(300,111);
    if(jaw>0){
      ctx.save();
      ctx.scale(1,jaw);
      ctx.fillStyle="#411929";
      ctx.fill(new Path2D("M-4 -1 L51 -9 L34 25 L-4 13Z"));
      ctx.fillStyle="#f5eee0";
      for(let i=8;i<45;i+=6){
        ctx.save();
        ctx.translate(i,-i*.16);
        ctx.fill(new Path2D("M0 0 L3 7 L6 -1Z"));
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.rotate(.67*jaw);
    ctx.translate(-300,-111);
    section("M281 112 L304 111 L341 105 L360 99 L337 118 L305 135 L279 132Z",0,0,0);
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
  return {reset,hit,update,draw,drawImpacts,get recoil(){
    return dir*16*Math.sin(Math.PI*hurt/.42);
  }};
})();
