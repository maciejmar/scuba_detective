"use strict";
const shark = (() => {
  let x,y,dir,phase,elapsed,clock,sting,fall;
  let hurt=0;
  function reset(){
    dir=state.x<W/2?-1:1;
    x=dir<0?930:215;
    y=state.y;
    phase="hunt";
    clock=elapsed=sting=fall=hurt=0;
  }
  function change(next){ phase=next; elapsed=0; }
  function active(){ return state.room==="wreck" && state.sharkHP>0 && state.hp>0; }
  function update(dt){
    if(state.room!=="wreck") return;
    if(!state.sharkHP){fall=Math.max(0,fall-dt);return;}
    if(!active()) return;
    hurt=Math.max(0,hurt-dt);
    clock+=dt;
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
  function shape(d,fill,line="#082333",width=1.6){
    const p=new Path2D(d);
    if(fill){ctx.fillStyle=fill;ctx.fill(p);}
    if(line){ctx.strokeStyle=line;ctx.lineWidth=width;ctx.stroke(p);}
  }
  function draw(){
    if(state.room!=="wreck" || (!state.sharkHP&&!fall)) return;
    const sinking=state.sharkHP?0:1-fall/1.6;
    const jaw=phase==="warn"?Math.min(1,elapsed*2):
      phase==="bite"?Math.min(1,Math.max(0,(.25-elapsed)*12)):0;
    ctx.save();
    ctx.translate(x,y+155*sinking*sinking);
    ctx.scale(dir,1);
    ctx.rotate(.025*Math.sin(clock*4)+.48*sinking);
    ctx.globalAlpha=Math.min(1,fall?fall*2:1);
    ctx.lineJoin="round";
    const steel=ctx.createLinearGradient(0,-37,0,31);
    ["#a6dfea","#508ba4","#2c5974","#123851"].forEach((c,i)=>steel.addColorStop(i/3,c));
    ctx.save();
    ctx.translate(-96,1);
    ctx.rotate(.27*Math.sin(clock*6));
    shape("M9 -6 Q-21 -15 -45 -61 Q-50 -26 -28 0 L-45 38 Q-22 35 9 6Z",steel);
    ctx.restore();
    shape("M-33 -23 Q-21 -46 -31 -72 Q-2 -65 20 -29Z",steel);
    shape("M-110 -4 Q-73 -9 -41 -24 Q24 -51 87 -20 Q111 -11 116 0 L106 7 L66 8 L79 24 Q22 44 -39 24 Q-78 7 -110 6Z",steel);
    shape("M-79 9 Q-32 19 14 11 L47 15 L65 5 L106 6 L67 9 L80 23 Q24 44 -39 23Z","#c2e0db",null);
    shape("M-61 -14 Q11 -50 84 -19",null,"#bde6eb",1.3);
    shape("M68 6 L108 6 L101 "+(11+jaw*30)+" L65 19Z","#511d30");
    ctx.save();
    ctx.translate(68,12);
    ctx.rotate(jaw*.72);
    shape("M-10 6 L38 -3 Q40 12 4 15 L-14 16Z","#b6d2d5");
    for(let i=7;i<=32;i+=6) shape("M"+i+" 3 l3 -7 l3 6Z","#fff7da",null);
    ctx.restore();
    for(let i=75;i<106;i+=6) shape("M"+i+" 6 l3 8 l3 -8Z","#fffaf0",null);
    shape("M69 -10 Q73 -1 82 -8 L83 -11Z","#fbb64c");
    shape("M75 -9 l3 0 l-1 4Z","#061923",null);
    shape("M63 -16 L85 -11 M101 -4 l4 1",null,"#082333",2.5);
    for(let i=0;i<4;i++) shape("M"+(35+i*6)+" -10 q6 12 1 23",null,"#0e3347",2.6);
    ctx.save();
    ctx.translate(23,14);
    ctx.rotate(.09*Math.sin(clock*4));
    shape("M5 0 Q-8 35 -58 47 Q-34 25 -28 0",steel);
    ctx.restore();
    for(const spear of state.spears){
      ctx.save();
      ctx.translate(spear.x,spear.y);
      ctx.rotate(spear.angle);
      shape("M0 0 H-66",null,"#071d2c",5);
      shape("M0 0 H-66",null,"#dffbff",2);
      shape("M-57 0 H-68",null,"#ff8b29",5);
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
    else if(phase==="warn" && state.sharkHP) drawLabel("!  Atak",x,y-80,true);
  }
  return {reset,hit,update,draw,get recoil(){
    return dir*16*Math.sin(Math.PI*hurt/.42);
  }};
})();
